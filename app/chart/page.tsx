"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageShell } from "../components/PageShell";
import { HeroQuote } from "../components/HeroQuote";
import { SectionDivider } from "../components/SectionDivider";
import { getSession } from "@/lib/session";
import type { Chart } from "@/lib/redis";

const dateFormatter = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short" });

function formatPeriod(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : dateFormatter.format(d);
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line py-3">
      <span className="text-[11px] uppercase tracking-[0.2em] text-paper/40">{label}</span>
      <span className="font-serif text-lg italic text-paper">{value}</span>
    </div>
  );
}

export default function ChartPage() {
  const router = useRouter();
  const [chart, setChart] = useState<Chart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = getSession();
    if (!session) {
      router.push("/login");
      return;
    }

    fetch("/api/chart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: session.username }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Something went wrong.");
          return;
        }
        setChart(data.chart);
      })
      .catch(() => setError("Couldn't reach the server. Try again."))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <PageShell>
        <HeroQuote eyebrow="Indi — Kundli" align="center">
          Casting
          <br />
          your chart…
        </HeroQuote>
      </PageShell>
    );
  }

  if (error) {
    return (
      <PageShell>
        <HeroQuote eyebrow="Indi — Kundli" align="center">
          The stars
          <br />
          didn&apos;t
          <br />
          answer.
        </HeroQuote>
        <p className="mt-6 text-center text-sm text-error">{error}</p>
      </PageShell>
    );
  }

  if (!chart) return null;

  return (
    <PageShell>
      <HeroQuote eyebrow="Indi — Kundli" devanagari="जन्म कुंडली" align="center">
        {chart.moonSign}
        <br />
        rising in
        <br />
        {chart.ascendant?.sign ?? "your chart"}.
      </HeroQuote>

      <SectionDivider />

      <div className="grid grid-cols-2 gap-x-8 sm:grid-cols-3">
        <Stat label="Ascendant" value={chart.ascendant ? `${chart.ascendant.sign}` : "—"} />
        <Stat label="Moon sign (Rashi)" value={chart.moonSign} />
        <Stat label="Sun sign" value={chart.sunSign} />
        <Stat
          label="Nakshatra"
          value={`${chart.nakshatra.name} · pada ${chart.nakshatra.pada}`}
        />
        <Stat label="Nakshatra lord" value={chart.nakshatra.lord} />
        <Stat
          label="Current mahadasha"
          value={chart.currentMahadasha ? chart.currentMahadasha.planet : "—"}
        />
      </div>

      <SectionDivider />

      <div className="flex flex-col gap-3">
        <p className="text-center text-[11px] uppercase tracking-[0.2em] text-paper/40">
          Planet positions
        </p>
        {chart.planets.map((planet) => (
          <div
            key={planet.name}
            className="flex items-center justify-between border-b border-line py-2 text-sm"
          >
            <span className="font-serif italic text-paper">{planet.name}</span>
            <span className="text-paper/60">
              {planet.sign} · {planet.degree.toFixed(2)}°
              {planet.isRetrograde ? " · retrograde" : ""}
            </span>
          </div>
        ))}
      </div>

      <SectionDivider />

      <div className="flex flex-col gap-3">
        <p className="text-center text-[11px] uppercase tracking-[0.2em] text-paper/40">
          Mahadasha sequence
        </p>
        {chart.mahadashaSequence.map((period, i) => {
          const isCurrent = chart.currentMahadasha?.start === period.start;
          return (
            <div
              key={i}
              className={`flex items-center justify-between py-2 text-sm ${
                isCurrent ? "text-marigold" : "text-paper/50"
              }`}
            >
              <span className="font-serif italic">{period.planet}</span>
              <span>
                {formatPeriod(period.start)} – {formatPeriod(period.end)}
              </span>
            </div>
          );
        })}
      </div>
    </PageShell>
  );
}
