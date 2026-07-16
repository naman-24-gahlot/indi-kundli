"use client";

import { useId } from "react";

// Larger, illustrative hero art — reskinning the moodboard's grainy/etched
// photographic pieces (moth, skull, stone/moon, mehndi hand) as textured,
// scalable Indian-motif line art. Built from plain shapes + SVG noise
// filters rather than traced images, since no raster image generation is
// available in this toolset.

function useTexture() {
  const uid = useId();
  return { hatchId: `hatch-${uid}`, grainId: `grain-${uid}` };
}

function TextureDefs({ hatchId, grainId }: { hatchId: string; grainId: string }) {
  return (
    <defs>
      <pattern
        id={hatchId}
        width="4"
        height="4"
        patternTransform="rotate(45)"
        patternUnits="userSpaceOnUse"
      >
        <line x1="0" y1="0" x2="0" y2="4" stroke="var(--paper)" strokeWidth="0.6" />
      </pattern>
      <filter id={grainId} x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.9"
          numOctaves="2"
          seed="7"
          stitchTiles="stitch"
          result="noise"
        />
        <feColorMatrix
          in="noise"
          type="matrix"
          values="0 0 0 0 0.89  0 0 0 0 0.65  0 0 0 0 0.23  0 0 0 0.5 0"
          result="tintedNoise"
        />
        <feComposite in="tintedNoise" in2="SourceGraphic" operator="in" />
      </filter>
    </defs>
  );
}

/** A textured silhouette: solid fill + clipped grain + hatch overlay + rim stroke. */
function TexturedPath({
  d,
  hatchId,
  grainId,
  fill = "var(--maroon-deep)",
}: {
  d: string;
  hatchId: string;
  grainId: string;
  fill?: string;
}) {
  return (
    <g>
      <path d={d} fill={fill} />
      <path d={d} fill="#000" filter={`url(#${grainId})`} opacity={0.5} />
      <path d={d} fill={`url(#${hatchId})`} opacity={0.3} />
      <path d={d} fill="none" stroke="var(--marigold)" strokeWidth="1" opacity={0.75} />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Chandra — moon orb (reskins the grainy sphere photo). The astrological
// moon phase / rashi is one of the first things a kundli reading names.
// ---------------------------------------------------------------------------

export function MoonOrbArt({ className = "" }: { className?: string }) {
  const { hatchId, grainId } = useTexture();
  const clip = useId();

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <TextureDefs hatchId={hatchId} grainId={grainId} />
      <defs>
        <clipPath id={clip}>
          <circle cx="100" cy="100" r="80" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <circle cx="100" cy="100" r="80" fill="var(--paper)" />
        <circle cx="100" cy="100" r="80" fill="#000" filter={`url(#${grainId})`} opacity={0.45} />
        <circle cx="100" cy="100" r="80" fill={`url(#${hatchId})`} opacity={0.15} />
        <circle cx="134" cy="86" r="78" fill="var(--ink)" />
      </g>
      <circle cx="100" cy="100" r="80" fill="none" stroke="var(--marigold)" strokeWidth="1.25" opacity={0.85} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Kundalini — coiled serpent (reskins the skull/memento-mori engraving).
// A direct pun with "kundli": kundalini is the coiled energy at the base
// of the spine in Indian yogic tradition.
// ---------------------------------------------------------------------------

function spiralPoints(turns: number, steps: number, rStart: number, rEnd: number, cx: number, cy: number) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * 2 * Math.PI;
    const r = rStart + (rEnd - rStart) * t;
    pts.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) * 0.92 });
  }
  return pts;
}

export function CobraArt({ className = "" }: { className?: string }) {
  const points = spiralPoints(2.3, 90, 68, 8, 100, 158);
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const head = { x: Number(points[0].x.toFixed(2)), y: Number(points[0].y.toFixed(2)) };

  // Scale ticks along the coil, alternating perpendicular offsets.
  const scales = points
    .filter((_, i) => i % 4 === 0 && i > 4)
    .map((p, i) => {
      const prev = points[Math.max(0, points.indexOf(p) - 2)];
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * 5;
      const ny = (dx / len) * 5;
      return {
        x1: (p.x - nx).toFixed(2),
        y1: (p.y - ny).toFixed(2),
        x2: (p.x + nx).toFixed(2),
        y2: (p.y + ny).toFixed(2),
        key: i,
      };
    });

  return (
    <svg viewBox="0 0 200 240" className={className} xmlns="http://www.w3.org/2000/svg">
      <path d={d} fill="none" stroke="var(--maroon-deep)" strokeWidth="13" strokeLinecap="round" />
      <path d={d} fill="none" stroke="var(--marigold)" strokeWidth="14" strokeLinecap="round" opacity={0.18} />
      {scales.map((s) => (
        <line
          key={s.key}
          x1={s.x1}
          y1={s.y1}
          x2={s.x2}
          y2={s.y2}
          stroke="var(--paper)"
          strokeWidth="0.8"
          opacity={0.4}
        />
      ))}
      {/* hood */}
      <path
        d={`M${head.x - 20} ${head.y + 6} C${head.x - 22} ${head.y - 14}, ${head.x + 22} ${head.y - 14}, ${head.x + 20} ${head.y + 6} C${head.x + 12} ${head.y - 2}, ${head.x - 12} ${head.y - 2}, ${head.x - 20} ${head.y + 6}Z`}
        fill="var(--maroon-deep)"
        stroke="var(--marigold)"
        strokeWidth="1"
      />
      <circle cx={head.x - 7} cy={head.y - 6} r="1.6" fill="var(--paper)" />
      <circle cx={head.x + 7} cy={head.y - 6} r="1.6" fill="var(--paper)" />
      <path
        d={`M${head.x} ${head.y - 15} q -3 -6 -7 -9 M${head.x} ${head.y - 15} q 3 -6 7 -9`}
        fill="none"
        stroke="var(--paper)"
        strokeWidth="0.8"
        opacity={0.6}
      />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Hast Rekha — henna-patterned palm (reskins the mehndi/palmistry hand).
// Palmistry (hast rekha shastra) sits alongside the birth chart in Indian
// astrological reading practice.
// ---------------------------------------------------------------------------

export function HennaPalmArt({ className = "" }: { className?: string }) {
  const { hatchId, grainId } = useTexture();
  const fingers = [
    { x: 62, y: 55, w: 20, h: 85 },
    { x: 88, y: 40, w: 20, h: 100 },
    { x: 114, y: 50, w: 20, h: 90 },
    { x: 140, y: 70, w: 17, h: 70 },
  ];

  return (
    <svg viewBox="0 0 200 240" className={className} xmlns="http://www.w3.org/2000/svg">
      <TextureDefs hatchId={hatchId} grainId={grainId} />
      <g>
        <rect x="20" y="150" width="34" height="70" rx="17" transform="rotate(-32 37 150)" fill="var(--paper)" />
        {fingers.map((f, i) => (
          <rect key={i} x={f.x} y={f.y} width={f.w} height={f.h} rx={f.w / 2} fill="var(--paper)" />
        ))}
        <rect x="55" y="130" width="90" height="90" rx="30" fill="var(--paper)" />
        <rect x="20" y="35" width="160" height="195" fill="#000" filter={`url(#${grainId})`} opacity={0.12} />
      </g>
      {/* mehndi linework */}
      <g fill="none" stroke="var(--maroon)" strokeWidth="1.1" opacity={0.85}>
        <path d="M70 160 C90 175, 110 175, 132 158" />
        <path d="M65 185 C90 198, 112 198, 136 183" />
        <path d="M98 145 c0 8 0 16 0 24" />
        {fingers.map((f, i) => (
          <path
            key={i}
            d={`M${f.x + f.w / 2} ${f.y + 10} q 0 ${f.h - 30} 0 ${f.h - 14}`}
            strokeDasharray="2 4"
          />
        ))}
        <circle cx="100" cy="172" r="10" />
        <circle cx="100" cy="172" r="4" />
      </g>
      <g fill="var(--marigold)" opacity={0.9}>
        {Array.from({ length: 10 }).map((_, i) => {
          const angle = (i / 10) * Math.PI * 2;
          return (
            <circle
              key={i}
              cx={(100 + Math.cos(angle) * 18).toFixed(2)}
              cy={(172 + Math.sin(angle) * 18).toFixed(2)}
              r="1.4"
            />
          );
        })}
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Mayura Pankh — peacock feather (reskins the moth engraving). India's
// national bird; the "eye" of the feather doubles nicely as a watching,
// fortune-telling motif.
// ---------------------------------------------------------------------------

function quadPoint(t: number, p0: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number }) {
  const x = (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x;
  const y = (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y;
  return { x, y };
}

export function PeacockFeatherArt({ className = "" }: { className?: string }) {
  const p0 = { x: 80, y: 272 };
  const p1 = { x: 58, y: 150 };
  const p2 = { x: 76, y: 46 };

  const barbs = Array.from({ length: 22 }).flatMap((_, i) => {
    const t = 0.06 + (i / 22) * 0.86;
    const { x, y } = quadPoint(t, p0, p1, p2);
    const taper = Math.sin(t * Math.PI);
    const length = 16 + taper * 40;
    return [-1, 1].map((side) => {
      const angle = (0.55 + t * 0.35) * side;
      const ex = x + Math.sin(angle) * length * side;
      const ey = y - Math.cos(angle) * length * 0.5 - length * 0.35;
      const midX = x + Math.sin(angle) * length * 0.5 * side;
      const midY = y - length * 0.3;
      return { key: `${i}-${side}`, d: `M${x.toFixed(1)} ${y.toFixed(1)} Q${midX.toFixed(1)} ${midY.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}` };
    });
  });

  return (
    <svg viewBox="0 0 160 300" className={className} xmlns="http://www.w3.org/2000/svg">
      <path
        d={`M${p0.x} ${p0.y} Q${p1.x} ${p1.y} ${p2.x} ${p2.y}`}
        fill="none"
        stroke="var(--marigold)"
        strokeWidth="1.5"
      />
      <g fill="none" stroke="var(--paper)" strokeWidth="0.75" opacity={0.55}>
        {barbs.map((b) => (
          <path key={b.key} d={b.d} />
        ))}
      </g>
      <g transform={`translate(${p2.x} ${p2.y - 6})`}>
        <ellipse rx="30" ry="40" fill="var(--maroon-deep)" stroke="var(--marigold)" strokeWidth="1" />
        <ellipse rx="20" ry="27" fill="none" stroke="var(--paper)" strokeWidth="0.75" opacity={0.7} />
        <ellipse rx="10" ry="15" fill="var(--ink)" stroke="var(--marigold)" strokeWidth="1" />
        <circle r="3" fill="var(--marigold)" />
      </g>
    </svg>
  );
}
