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

const labelClass = "flex flex-col gap-1 text-xs uppercase tracking-[0.2em] text-paper/40";

type FormState = {
  username: string;
  pin: string;
  dob: string;
  time: string;
  birthplace: string;
  gender: string;
};

const initialState: FormState = {
  username: "",
  pin: "",
  dob: "",
  time: "",
  birthplace: "",
  gender: "",
};

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialState);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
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
      <HeroQuote eyebrow="Indi — Kundli" devanagari="नई शुरुआत" align="center">
        Tell us
        <br />
        when and
        <br />
        where.
      </HeroQuote>

      <SectionDivider />

      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-sm flex-col gap-5">
        <input
          className={inputClass}
          placeholder="username"
          value={form.username}
          onChange={(e) => update("username", e.target.value.toLowerCase())}
          minLength={3}
          maxLength={20}
          pattern="[a-z0-9_]+"
          autoComplete="off"
          required
        />
        <input
          className={inputClass}
          placeholder="4-digit PIN"
          value={form.pin}
          onChange={(e) => update("pin", e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          autoComplete="off"
          required
        />
        <label className={labelClass}>
          Date of birth
          <input
            type="date"
            className={inputClass}
            value={form.dob}
            onChange={(e) => update("dob", e.target.value)}
            required
          />
        </label>
        <label className={labelClass}>
          Time of birth
          <input
            type="time"
            className={inputClass}
            value={form.time}
            onChange={(e) => update("time", e.target.value)}
            required
          />
        </label>
        <input
          className={inputClass}
          placeholder="birthplace"
          value={form.birthplace}
          onChange={(e) => update("birthplace", e.target.value)}
          autoComplete="off"
          required
        />
        <select
          className={inputClass}
          value={form.gender}
          onChange={(e) => update("gender", e.target.value)}
          required
        >
          <option value="" disabled>
            gender
          </option>
          <option value="female">female</option>
          <option value="male">male</option>
          <option value="other">other</option>
          <option value="prefer_not_to_say">prefer not to say</option>
        </select>

        {error ? <p className="text-sm text-error">{error}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-full border border-marigold/60 px-6 py-3 font-mono text-xs uppercase tracking-[0.3em] text-marigold transition hover:bg-marigold hover:text-ink disabled:opacity-40"
        >
          {loading ? "Casting…" : "Create profile"}
        </button>
      </form>

      <p className="mt-8 text-center text-xs uppercase tracking-[0.2em] text-paper/40">
        Already have a chart?{" "}
        <Link href="/login" className="text-marigold underline underline-offset-4">
          Log in
        </Link>
      </p>
    </PageShell>
  );
}
