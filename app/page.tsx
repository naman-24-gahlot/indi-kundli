import { HeroQuote } from "./components/HeroQuote";
import { PageShell } from "./components/PageShell";
import { SectionDivider } from "./components/SectionDivider";

export default function Home() {
  return (
    <PageShell>
      <HeroQuote eyebrow="Indi — Kundli" devanagari="शीघ्र आगमन">
        Your chart
        <br />
        is already
        <br />
        written.
      </HeroQuote>
      <SectionDivider />
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-paper/50">
        Coming soon
      </p>
    </PageShell>
  );
}
