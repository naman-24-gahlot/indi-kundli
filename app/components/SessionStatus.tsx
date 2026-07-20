"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { clearSession, getSession } from "@/lib/session";

export function SessionStatus() {
  const [username, setUsername] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setUsername(getSession()?.username ?? null);
  }, []);

  if (username === undefined) return null;

  if (username === null) {
    return (
      <p className="text-center text-xs uppercase tracking-[0.2em] text-paper/40">
        <Link href="/signup" className="text-marigold underline underline-offset-4">
          Sign up
        </Link>{" "}
        or{" "}
        <Link href="/login" className="text-marigold underline underline-offset-4">
          log in
        </Link>
      </p>
    );
  }

  return (
    <p className="text-center text-xs uppercase tracking-[0.2em] text-paper/40">
      Welcome back, {username}.{" "}
      <Link href="/chart" className="text-marigold underline underline-offset-4">
        View chart
      </Link>{" "}
      ·{" "}
      <button
        type="button"
        onClick={() => {
          clearSession();
          // Reload so pages keyed off the session (reading screen) reset too.
          window.location.reload();
        }}
        className="text-marigold underline underline-offset-4"
      >
        Log out
      </button>
    </p>
  );
}
