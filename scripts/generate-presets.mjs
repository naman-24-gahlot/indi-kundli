import Anthropic from "@anthropic-ai/sdk";
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

// Rashi names matching the values Prokerala returns for chart.moonSign
// (see lib/prokerala.ts), so these presets key directly off real chart data.
const MOON_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

function buildPrompt(sign) {
  return `Generate short, poetic daily mood quotes (1-2 sentences each) for someone with Moon sign in ${sign}. Tone: Co-Star's push notifications — intimate, a little mysterious, never a fortune-teller cliché like 'the stars say' or 'you will soon meet'. Ground each one in Vedic concepts (nakshatra, dasha, doshas) rather than Western astrology. Output only a JSON array of strings, nothing else. Make it JSON and number of quotes to be made sufficient in quantity for deployment, assuming there to be 200 users or something to be scaled further`;
}

function extractJsonArray(text) {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed) || parsed.some((q) => typeof q !== "string")) {
    throw new Error("response was not a JSON array of strings");
  }
  return parsed;
}

async function generateForSign(sign, attempt = 1) {
  const response = await client.messages.create({
    model: "claude-sonnet-5",
    max_tokens: 8192,
    thinking: { type: "disabled" },
    messages: [{ role: "user", content: buildPrompt(sign) }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock) {
    throw new Error("no text content in response");
  }

  try {
    return extractJsonArray(textBlock.text);
  } catch (err) {
    if (attempt < 2) {
      console.warn(`  retrying ${sign}: ${err.message}`);
      return generateForSign(sign, attempt + 1);
    }
    throw err;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const result = {};
  const failed = [];

  for (const sign of MOON_SIGNS) {
    process.stdout.write(`Generating quotes for ${sign}... `);
    try {
      const quotes = await generateForSign(sign);
      result[sign] = quotes;
      console.log(`${quotes.length} quotes`);
    } catch (err) {
      console.log(`FAILED (${err.message})`);
      failed.push(sign);
      result[sign] = [];
    }
    await sleep(500);
  }

  const outPath = path.resolve("data/presetQuotes.json");
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(result, null, 2) + "\n", "utf-8");

  console.log(`\nWrote ${outPath}`);
  if (failed.length > 0) {
    console.warn(`Signs with empty arrays (failed after retry): ${failed.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
