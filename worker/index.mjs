// Local background worker. Runs on the laptop (`node worker/index.mjs`),
// never deployed. Bridges the hosted app (via Upstash Redis) to a local
// Ollama instance:
//
//   laptop:heartbeat            SET every 30s, EX 90  — "worker is alive"
//   chat:session:active         set by the website    — chat on/off switch
//   chat:queue                  list of { id, username, message }
//   chat:response:<id>          { reply, at } | { error }, short expiry
//   chat:history:<username>     list of { role, content }, last turns
//   quote:<username>:<date>     { quote, date, at }, one per IST day
//
// All inference is strictly serial — the laptop can't handle concurrent
// generations, so one main loop owns every Ollama call.

import { fileURLToPath } from "node:url";
import { Redis } from "@upstash/redis";

// Load .env.local from the repo root so a bare `node worker/index.mjs`
// works. Shell-provided env vars win over the file.
if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
  try {
    process.loadEnvFile(fileURLToPath(new URL("../.env.local", import.meta.url)));
  } catch {
    // no .env.local — rely on shell env
  }
}

const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "qwen3:8b";
const OLLAMA_TIMEOUT_MS = 180_000;

const HEARTBEAT_KEY = "laptop:heartbeat";
const HEARTBEAT_INTERVAL_MS = 30_000;
const HEARTBEAT_TTL_S = 90;

const CHAT_FLAG_KEY = "chat:session:active";
const CHAT_QUEUE_KEY = "chat:queue";
const RESPONSE_TTL_S = 300;
const HISTORY_TURNS = 6;
const HISTORY_MAX_ENTRIES = 40;
const HISTORY_TTL_S = 7 * 24 * 3600;

const QUOTE_TTL_S = 48 * 3600;
const QUOTE_SWEEP_MS = 5 * 60_000;

const POLL_MS = 2000;

const log = (...args) => console.log(new Date().toISOString(), ...args);
const warn = (...args) => console.warn(new Date().toISOString(), "[warn]", ...args);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
  console.error(
    "Missing UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN. " +
      "Fill them in .env.local (repo root) or export them before running.",
  );
  process.exit(1);
}

const redis = Redis.fromEnv();

// --------------------------------------------------------------------------
// Persona
// --------------------------------------------------------------------------

function personaPrompt(username, chart) {
  const moonSign = chart?.moonSign ?? "not yet cast";
  const nakshatra = chart?.nakshatra
    ? `${chart.nakshatra.name} (pada ${chart.nakshatra.pada}, lord ${chart.nakshatra.lord})`
    : "not yet cast";
  const currentDasha = chart?.currentMahadasha?.planet ?? "not yet cast";
  const ascendant = chart?.ascendant?.sign ?? "not yet cast";

  return (
    `You are the voice of this app, blending Vedic astrology with the poetic, ` +
    `intimate tone of Co-Star. You're speaking to ${username}, whose chart shows: ` +
    `Moon sign (Rashi): ${moonSign}. Nakshatra: ${nakshatra}. Current Mahadasha: ` +
    `${currentDasha}. Ascendant (Lagna): ${ascendant}.\n\n` +
    `Rules: Keep replies to 1-3 sentences unless asked to elaborate. Write like ` +
    `an intimate, slightly mysterious friend — never a fortune-teller cliché ` +
    `('the stars say...', 'you will soon meet...'). Ground every reply in the ` +
    `chart data above — reference the Moon sign or dasha naturally, don't give ` +
    `generic astrology. Plain, evocative language. No emoji, no exclamation ` +
    `points. If asked something with no clear astrological angle, answer ` +
    `briefly and warmly without forcing a chart reference.`
  );
}

// --------------------------------------------------------------------------
// Ollama
// --------------------------------------------------------------------------

async function ollamaChat(messages) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages,
      stream: false,
      think: false,
    }),
    signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`Ollama returned HTTP ${res.status}`);
  }

  const data = await res.json();
  // qwen3 may emit a <think> block even with think: false on older Ollama.
  const reply = String(data?.message?.content ?? "")
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .trim();

  if (!reply) {
    throw new Error("Ollama returned an empty reply");
  }
  return reply;
}

// --------------------------------------------------------------------------
// Chat queue
// --------------------------------------------------------------------------

function parseQueueItem(raw) {
  const item = typeof raw === "string" ? JSON.parse(raw) : raw;
  const { id, username, message } = item ?? {};
  if (typeof id !== "string" || typeof username !== "string" || typeof message !== "string") {
    throw new Error(`malformed queue item: ${JSON.stringify(item).slice(0, 200)}`);
  }
  return { id, username, message };
}

async function handleChatItem(raw) {
  let item;
  try {
    item = parseQueueItem(raw);
  } catch (err) {
    warn("dropping unparseable queue item:", err.message);
    return;
  }

  const { id, username, message } = item;
  const responseKey = `chat:response:${id}`;
  log(`chat: processing message ${id} from ${username}`);

  try {
    const profile = await redis.get(`profile:${username}`);
    if (!profile) {
      await redis.set(responseKey, { error: "profile_not_found" }, { ex: RESPONSE_TTL_S });
      warn(`chat: no profile for ${username}, message ${id} dropped`);
      return;
    }

    const historyKey = `chat:history:${username}`;
    const rawHistory = await redis.lrange(historyKey, -HISTORY_TURNS, -1);
    const history = rawHistory
      .map((entry) => {
        try {
          const e = typeof entry === "string" ? JSON.parse(entry) : entry;
          return e && typeof e.role === "string" && typeof e.content === "string" ? e : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    const reply = await ollamaChat([
      { role: "system", content: personaPrompt(username, profile.chart) },
      ...history,
      { role: "user", content: message },
    ]);

    await redis.set(responseKey, { reply, at: new Date().toISOString() }, { ex: RESPONSE_TTL_S });
    await redis.rpush(
      historyKey,
      JSON.stringify({ role: "user", content: message }),
      JSON.stringify({ role: "assistant", content: reply }),
    );
    await redis.ltrim(historyKey, -HISTORY_MAX_ENTRIES, -1);
    await redis.expire(historyKey, HISTORY_TTL_S);

    log(`chat: replied to ${id} (${reply.length} chars)`);
  } catch (err) {
    warn(`chat: message ${id} failed:`, err?.message ?? err);
    // Leave a marker so the website isn't left polling forever.
    try {
      await redis.set(responseKey, { error: "generation_failed" }, { ex: RESPONSE_TTL_S });
    } catch {
      // Redis itself is down; nothing more to do for this item.
    }
  }
}

// --------------------------------------------------------------------------
// Daily quotes
// --------------------------------------------------------------------------

function istDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function sweepQuotes() {
  const date = istDate();
  const usernames = [];
  let cursor = "0";
  do {
    const [next, keys] = await redis.scan(cursor, { match: "profile:*", count: 100 });
    cursor = String(next);
    for (const key of keys) {
      usernames.push(String(key).slice("profile:".length));
    }
  } while (cursor !== "0");

  const pending = [];
  for (const username of usernames) {
    const done = await redis.exists(`quote:${username}:${date}`);
    if (!done) pending.push(username);
  }
  if (pending.length > 0) {
    log(`quotes: ${pending.length} profile(s) need today's (${date}) quote`);
  }
  return pending;
}

async function generateDailyQuote(username) {
  const date = istDate();
  const key = `quote:${username}:${date}`;
  const profile = await redis.get(`profile:${username}`);
  if (!profile) return;

  const quote = await ollamaChat([
    { role: "system", content: personaPrompt(username, profile.chart) },
    {
      role: "user",
      content:
        "Write today's daily mood quote for me. One or two sentences, grounded " +
        "in my chart. Output only the quote itself — no preamble, no quotation marks.",
    },
  ]);

  await redis.set(key, { quote, date, at: new Date().toISOString() }, { ex: QUOTE_TTL_S });
  log(`quotes: stored daily quote for ${username} (${date})`);
}

// --------------------------------------------------------------------------
// Main loop
// --------------------------------------------------------------------------

let running = true;

async function heartbeat() {
  await redis.set(HEARTBEAT_KEY, new Date().toISOString(), { ex: HEARTBEAT_TTL_S });
}

async function main() {
  log(`worker starting — ollama: ${OLLAMA_URL} (${OLLAMA_MODEL})`);

  try {
    await heartbeat();
    log("heartbeat: first beat written");
  } catch (err) {
    warn("heartbeat failed at startup (will keep retrying):", err?.message ?? err);
  }
  const heartbeatTimer = setInterval(() => {
    heartbeat().catch((err) => warn("heartbeat failed:", err?.message ?? err));
  }, HEARTBEAT_INTERVAL_MS);

  const shutdown = async (signal) => {
    log(`received ${signal}, shutting down`);
    running = false;
    clearInterval(heartbeatTimer);
    try {
      await redis.del(HEARTBEAT_KEY);
    } catch {
      // heartbeat will expire on its own within 90s
    }
    process.exit(0);
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  let pendingQuotes = [];
  let lastQuoteSweep = 0;

  while (running) {
    let didWork = false;
    try {
      // Chat first, and only when the website has switched it on. The
      // flag — not the worker — decides whether the queue gets touched.
      const chatActive = await redis.exists(CHAT_FLAG_KEY);
      if (chatActive) {
        const raw = await redis.lpop(CHAT_QUEUE_KEY);
        if (raw !== null && raw !== undefined) {
          await handleChatItem(raw);
          didWork = true; // loop again immediately to drain the queue
        }
      }

      // Quotes fill the idle gaps; they only need the worker to be alive.
      if (!didWork) {
        if (pendingQuotes.length === 0 && Date.now() - lastQuoteSweep >= QUOTE_SWEEP_MS) {
          pendingQuotes = await sweepQuotes();
          lastQuoteSweep = Date.now();
        }
        const username = pendingQuotes.shift();
        if (username) {
          await generateDailyQuote(username);
          didWork = true;
        }
      }
    } catch (err) {
      warn("loop error:", err?.message ?? err);
    }

    if (!didWork) {
      await sleep(POLL_MS);
    }
  }
}

main().catch((err) => {
  console.error("fatal:", err);
  process.exit(1);
});
