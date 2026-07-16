import type { ReactNode } from "react";

export function HeroQuote({
  eyebrow,
  devanagari,
  align = "left",
  children,
}: {
  eyebrow?: string;
  devanagari?: string;
  align?: "left" | "center";
  children: ReactNode;
}) {
  const alignment =
    align === "center" ? "items-center text-center" : "items-start text-left";

  return (
    <div className={`flex flex-col gap-6 ${alignment}`}>
      {eyebrow ? (
        <span className="font-mono text-xs uppercase tracking-[0.4em] text-marigold/80">
          {eyebrow}
        </span>
      ) : null}
      <p className="font-serif text-4xl italic leading-[1.15] text-paper sm:text-5xl md:text-6xl">
        {children}
      </p>
      {devanagari ? (
        <span className="font-devanagari text-lg text-marigold-soft/90">
          {devanagari}
        </span>
      ) : null}
    </div>
  );
}
