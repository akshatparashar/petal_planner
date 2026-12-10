"use client";

import { useId } from "react";

/* One petal, drawn pointing up from just outside the centre (0, -9) to its tip (0, -54). */
const PETAL = "M0 -9 C-12 -15 -17 -33 0 -54 C17 -33 12 -15 0 -9 Z";
/* Fill offset: 47 shows nothing, 2 fills to the tip. */
const fillShift = (f: number) => 47 - 45 * f;

export interface BloomPetal {
  key: string;
  fraction: number; // 0..1, or -1 for "nothing planned"
  color: string;
  label?: string;
}

function clamp(n: number) {
  return Math.max(0, Math.min(1, n));
}

/**
 * The day's flower: one petal per group, each filling from the centre out.
 * When every planned petal is full the centre turns to the accent and the flower blooms.
 */
export function Bloom({
  petals,
  size,
  className,
  title,
  showCentre = true,
}: {
  petals: BloomPetal[];
  size?: number;
  className?: string;
  title?: string;
  showCentre?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const n = petals.length;
  const planned = petals.filter((p) => p.fraction >= 0);
  const full = planned.length > 0 && planned.every((p) => p.fraction >= 1);

  return (
    <svg
      viewBox="-62 -62 124 124"
      width={size}
      height={size}
      className={`bloom-svg${full ? " is-full" : ""}${className ? ` ${className}` : ""}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`petal-${id}`}>
          <path d={PETAL} />
        </clipPath>
      </defs>
      <g className="bloom-petals">
        {petals.map((p, i) => {
          const angle = (360 / n) * i;
          const rest = p.fraction < 0;
          const f = rest ? 0 : clamp(p.fraction);
          return (
            <g key={p.key} transform={`rotate(${angle})`}>
              <g className="petal" style={{ ["--i" as string]: i }}>
                <path d={PETAL} fill="var(--petal-empty)" opacity={rest ? 0.45 : 1} />
                <g clipPath={`url(#petal-${id})`}>
                  <rect
                    className="petal-fill"
                    x="-26"
                    y="-56"
                    width="52"
                    height="56"
                    fill={p.color}
                    style={{ transform: `translateY(${fillShift(f)}px)` }}
                  />
                </g>
                <path d={PETAL} fill="none" stroke="var(--petal-edge)" strokeWidth="1.2" opacity={rest ? 0.5 : 1} />
              </g>
            </g>
          );
        })}
      </g>
      {showCentre ? (
        <>
          <circle r="7" fill="var(--ground)" />
          <circle r="5" className="bloom-centre" fill={full ? "var(--accent)" : "var(--petal-edge)"} />
        </>
      ) : null}
    </svg>
  );
}

/** A single petal used as a small progress mark beside a heading. */
export function PetalMark({
  fraction,
  color,
  size = 30,
  title,
}: {
  fraction: number;
  color: string;
  size?: number;
  title?: string;
}) {
  const id = useId().replace(/:/g, "");
  const f = clamp(fraction);
  return (
    <svg
      viewBox="-24 -58 48 52"
      width={size}
      height={size}
      className="petal-mark"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <clipPath id={`pm-${id}`}>
          <path d={PETAL} />
        </clipPath>
      </defs>
      <g transform="rotate(18 0 -32)">
        <path d={PETAL} fill="var(--petal-empty)" />
        <g clipPath={`url(#pm-${id})`}>
          <rect
            className="petal-fill"
            x="-26"
            y="-56"
            width="52"
            height="56"
            fill={color}
            style={{ transform: `translateY(${fillShift(f)}px)` }}
          />
        </g>
        <path d={PETAL} fill="none" stroke="var(--petal-edge)" strokeWidth="1.4" />
      </g>
    </svg>
  );
}
