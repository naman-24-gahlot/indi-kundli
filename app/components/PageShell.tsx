import type { ReactNode } from "react";
import { PaisleyMotif } from "./motifs";

export function PageShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative flex min-h-screen flex-col overflow-hidden bg-ink ${className}`}
    >
      <PaisleyMotif className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 text-marigold/10 sm:h-80 sm:w-80" />
      <PaisleyMotif className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rotate-180 text-maroon/25 sm:h-80 sm:w-80" />
      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-24 sm:px-10">
        {children}
      </main>
    </div>
  );
}
