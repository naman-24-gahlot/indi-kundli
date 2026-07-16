import { RashiWheelMotif } from "./motifs";

export function SectionDivider({ className = "" }: { className?: string }) {
  return (
    <div className={`my-12 flex items-center gap-4 ${className}`}>
      <span className="h-px flex-1 bg-line" />
      <RashiWheelMotif className="h-6 w-6 shrink-0 text-marigold/70" />
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
