"use client";

import { useEffect, useState } from "react";
import { HeroQuote } from "./components/HeroQuote";
import { PageShell } from "./components/PageShell";
import { SectionDivider } from "./components/SectionDivider";
import { SessionStatus } from "./components/SessionStatus";
import { ReadingScreen } from "./components/ReadingScreen";
import {
  CobraArt,
  HennaPalmArt,
  MoonOrbArt,
  PeacockFeatherArt,
} from "./components/artifacts";
import { getSession } from "@/lib/session";

const artifacts = [
  { Art: MoonOrbArt, label: "Chandra", note: "the moon, read first" },
  { Art: CobraArt, label: "Kundalini", note: "the coil in every kundli" },
  { Art: HennaPalmArt, label: "Hast Rekha", note: "the lines already drawn" },
  { Art: PeacockFeatherArt, label: "Mayura", note: "the eye that watches back" },
];

export default function Home() {
  const [username, setUsername] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    setUsername(getSession()?.username ?? null);
  }, []);

  if (username === undefined) {
    return <PageShell>{null}</PageShell>; // brief blank shell while the session hydrates
  }

  if (username !== null) {
    return <ReadingScreen username={username} />;
  }

  return (
    <PageShell>
      <div className="mx-auto mb-4 h-40 w-40 sm:h-48 sm:w-48">
        <CobraArt className="h-full w-full" />
      </div>

      <HeroQuote eyebrow="Indi — Kundli" devanagari="शीघ्र आगमन" align="center">
        Your chart
        <br />
        is already
        <br />
        written.
      </HeroQuote>

      <SectionDivider />

      <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
        {artifacts.map(({ Art, label, note }) => (
          <div key={label} className="flex flex-col items-center gap-3 text-center">
            <Art className="h-20 w-20 text-marigold sm:h-24 sm:w-24" />
            <div>
              <p className="font-serif text-sm italic text-paper">{label}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-paper/40">
                {note}
              </p>
            </div>
          </div>
        ))}
      </div>

      <SectionDivider />

      <SessionStatus />

      <p className="mt-4 text-center font-mono text-xs uppercase tracking-[0.3em] text-paper/50">
        Coming soon
      </p>
    </PageShell>
  );
}
