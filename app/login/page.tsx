"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageShell } from "../components/PageShell";
import { HeroQuote } from "../components/HeroQuote";
import { SectionDivider } from "../components/SectionDivider";
import { setSession } from "@/lib/session";

const inputClass =
  "w-full border-b border-line bg-transparent px-1 py-2 font-sans text-paper placeholder:text-paper/30 focus:border-marigold focus:outline-none";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      setSession(data.username);
      router.push("/");
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <HeroQuote eyebrow="Indi — Kundli" devanagari="स्वागत है" align="center">
        Your chart
        <br />
        remembers
        <br />
        you.
      </HeroQuote>

      <SectionDivider />

      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-5">
        <input
          className={inputClass}
          placeholder="username"
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
          autoComplete="off"
          required
        />
        <input
          className={inputClass}
          placeholder="4-digit PIN"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          autoComplete="off"
          required
        />

        {error ? <p className="text-sm text-error">{error}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-full border border-marigold/60 px-6 py-3 font-mono text-xs uppercase tracking-[0.3em] text-marigold transition hover:bg-marigold hover:text-ink disabled:opacity-40"
        >
          {loading ? "Reading…" : "Log in"}
        </button>
      </form>

      <p className="mt-8 text-center text-xs uppercase tracking-[0.2em] text-paper/40">
        New here?{" "}
        <Link href="/signup" className="text-marigold underline underline-offset-4">
          Create a profile
        </Link>
      </p>
    </PageShell>
  );
}
