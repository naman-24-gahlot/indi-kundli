"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { PageShell } from "./PageShell";
import { HeroQuote } from "./HeroQuote";
import { SectionDivider } from "./SectionDivider";
import { SessionStatus } from "./SessionStatus";

type Status = { laptopOnline: boolean; chatActive: boolean };
type ChatMessage = { role: "user" | "assistant"; content: string; failed?: boolean };

const KEEPALIVE_MS = 45_000;
const STATUS_POLL_MS = 10_000;
const RESPONSE_POLL_MS = 2_000;
const RESPONSE_POLL_ATTEMPTS = 45; // ~90s before giving up

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function ReadingScreen({ username }: { username: string }) {
  const [status, setStatus] = useState<Status>({ laptopOnline: false, chatActive: false });
  const [quote, setQuote] = useState<string | null>(null);
  const [toggleBusy, setToggleBusy] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const chatActiveRef = useRef(false);
  chatActiveRef.current = status.chatActive;

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/status");
      if (res.ok) setStatus(await res.json());
    } catch {
      // network blip — keep last known state, next poll will correct it
    }
  }, []);

  // Status poll keeps the button honest even when a session expires on its own.
  useEffect(() => {
    refreshStatus();
    const timer = setInterval(refreshStatus, STATUS_POLL_MS);
    return () => clearInterval(timer);
  }, [refreshStatus]);

  // Today's quote: live (worker-written) with preset fallback, server-side.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/quote?username=${encodeURIComponent(username)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelled) setQuote(data.quote ?? null);
      })
      .catch(() => {
        if (!cancelled) setQuote("The sky is quiet today. Come back in a moment.");
      });
    return () => {
      cancelled = true;
    };
  }, [username]);

  // Keepalive while chat is on and the tab is visible.
  useEffect(() => {
    if (!status.chatActive) return;

    let timer: ReturnType<typeof setInterval> | null = null;
    const beat = async () => {
      try {
        const res = await fetch("/api/chat/keepalive", { method: "POST" });
        if (!res.ok) setStatus((s) => ({ ...s, chatActive: false }));
      } catch {
        // transient failure — the 120s server expiry is the backstop
      }
    };
    const start = () => {
      if (!timer) timer = setInterval(beat, KEEPALIVE_MS);
    };
    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        stop();
      } else {
        beat(); // refresh immediately — the session may be close to expiry
        start();
      }
    };

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [status.chatActive]);

  // Best-effort toggle-off when the tab closes, so a normal close doesn't
  // wait out the full 120s expiry (which remains the crash fallback).
  useEffect(() => {
    const onBeforeUnload = () => {
      if (chatActiveRef.current) {
        navigator.sendBeacon(
          "/api/chat/toggle",
          new Blob([JSON.stringify({ on: false })], { type: "application/json" }),
        );
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  async function handleToggle() {
    if (toggleBusy || !status.laptopOnline) return;
    setToggleBusy(true);
    setToggleError(null);
    const turningOn = !status.chatActive;
    try {
      const res = await fetch("/api/chat/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ on: turningOn }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus((s) => ({ ...s, chatActive: turningOn }));
      } else {
        setToggleError(data.error ?? "Something went wrong.");
        refreshStatus();
      }
    } catch {
      setToggleError("Couldn't reach the server.");
    } finally {
      setToggleBusy(false);
    }
  }

  const toggleLabel = !status.laptopOnline
    ? "Live chat unavailable"
    : status.chatActive
      ? "Live chat: on"
      : "Live chat: off";
  const toggleClass = !status.laptopOnline
    ? "border-line text-paper/30 cursor-not-allowed"
    : status.chatActive
      ? "border-marigold bg-marigold text-ink hover:bg-marigold-soft"
      : "border-marigold/60 text-marigold hover:bg-marigold hover:text-ink";

  return (
    <PageShell>
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={handleToggle}
          disabled={!status.laptopOnline || toggleBusy}
          className={`rounded-full border px-6 py-2 font-mono text-[11px] uppercase tracking-[0.3em] transition disabled:opacity-60 ${toggleClass}`}
        >
          {toggleLabel}
        </button>
        {!status.laptopOnline ? (
          <p className="text-[11px] uppercase tracking-[0.2em] text-paper/30">laptop offline</p>
        ) : null}
        {toggleError ? <p className="text-sm text-error">{toggleError}</p> : null}
      </div>

      <SectionDivider />

      <HeroQuote eyebrow="Today" devanagari="आज का भाव" align="center">
        {quote ?? "…"}
      </HeroQuote>

      <SectionDivider />

      <ChatBox username={username} chatActive={status.chatActive} onStatusStale={refreshStatus} />

      <SectionDivider />

      <SessionStatus />
    </PageShell>
  );
}

function ChatBox({
  username,
  chatActive,
  onStatusStale,
}: {
  username: string;
  chatActive: boolean;
  onStatusStale: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);

  async function pollResponse(id: string) {
    for (let i = 0; i < RESPONSE_POLL_ATTEMPTS; i++) {
      await sleep(RESPONSE_POLL_MS);
      try {
        const res = await fetch(`/api/chat/response?id=${encodeURIComponent(id)}`);
        if (res.ok) {
          const data = await res.json();
          if (!data.pending) return data;
        }
      } catch {
        // transient — keep polling
      }
    }
    return null;
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || pending || !chatActive) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    setPending(true);
    try {
      const res = await fetch("/api/chat/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, message: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: data.error ?? "Something went wrong.", failed: true },
        ]);
        onStatusStale();
        return;
      }
      const result = await pollResponse(data.id);
      if (result?.reply) {
        setMessages((m) => [...m, { role: "assistant", content: result.reply }]);
      } else {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: "The line went quiet. Try again.", failed: true },
        ]);
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Couldn't reach the server.", failed: true },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className={`mx-auto w-full max-w-lg rounded-lg border border-line p-5 transition ${
        chatActive ? "" : "opacity-40"
      }`}
    >
      <p className="mb-4 text-center text-[11px] uppercase tracking-[0.2em] text-paper/40">
        {chatActive ? "Ask the chart" : "turn on live chat above to talk"}
      </p>

      {messages.length > 0 ? (
        <div className="mb-4 flex max-h-80 flex-col gap-3 overflow-y-auto">
          {messages.map((msg, i) => (
            <p
              key={i}
              className={`text-sm leading-relaxed ${
                msg.role === "user"
                  ? "text-right text-marigold-soft"
                  : msg.failed
                    ? "text-left text-error"
                    : "text-left font-serif italic text-paper"
              }`}
            >
              {msg.content}
            </p>
          ))}
          {pending ? <p className="text-left font-serif italic text-paper/40">…</p> : null}
        </div>
      ) : null}

      <form onSubmit={handleSend} className="flex gap-3">
        <input
          className="w-full border-b border-line bg-transparent px-1 py-2 font-sans text-sm text-paper placeholder:text-paper/30 focus:border-marigold focus:outline-none disabled:cursor-not-allowed"
          placeholder={chatActive ? "say something" : ""}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={1000}
          disabled={!chatActive || pending}
        />
        <button
          type="submit"
          disabled={!chatActive || pending || input.trim().length === 0}
          className="shrink-0 rounded-full border border-marigold/60 px-4 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-marigold transition hover:bg-marigold hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "…" : "Send"}
        </button>
      </form>
    </div>
  );
}
