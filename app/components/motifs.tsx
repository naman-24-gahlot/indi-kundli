// Line-art motifs reskinning Co-Star's textured hero imagery with Indian
// iconography: a rashi (zodiac) wheel echoing the natal-chart reference,
// and a paisley/kairi curl echoing the mehndi-hand reference.

export function RashiWheelMotif({ className = "" }: { className?: string }) {
  const ticks = Array.from({ length: 12 });
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="0.75" />
      <circle
        cx="20"
        cy="20"
        r="12"
        stroke="currentColor"
        strokeWidth="0.5"
        opacity="0.6"
      />
      <circle cx="20" cy="20" r="1.4" fill="currentColor" />
      {ticks.map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x1 = (20 + 18 * Math.sin(angle)).toFixed(2);
        const y1 = (20 - 18 * Math.cos(angle)).toFixed(2);
        const x2 = (20 + 14.5 * Math.sin(angle)).toFixed(2);
        const y2 = (20 - 14.5 * Math.cos(angle)).toFixed(2);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth="0.75"
          />
        );
      })}
    </svg>
  );
}

export function PaisleyMotif({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 140"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M50 10c-24 0-38 20-38 42 0 20 14 34 30 40 10 3.5 16 10 16 20 0 8-6 14-14 16 22 4 40-10 40-30 0-14-9-24-22-30-11-5-18-13-18-24 0-14 12-24 26-24 8 0 14 3 18 8-4-12-18-18-38-18Z"
        stroke="currentColor"
        strokeWidth="1"
      />
      <circle cx="46" cy="96" r="3" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function DiyaMotif({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 60"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M10 34c0 9 9 16 20 16s20-7 20-16c-6 2-13 3-20 3s-14-1-20-3Z"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M30 30c-3-4-4-8-1-12 1 3 3 4 5 4 0-3-1-5-3-7 5 1 8 6 6 11-1 3-4 4-7 4Z"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}
