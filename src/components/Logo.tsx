const PETAL = "M0 -9 C-12 -15 -17 -33 0 -54 C17 -33 12 -15 0 -9 Z";

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-58 -58 116 116" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((r, i) => (
        <path
          key={r}
          d={PETAL}
          transform={`rotate(${r})`}
          fill="var(--accent)"
          opacity={i % 2 ? 0.55 : 0.9}
        />
      ))}
      <circle r="5.5" fill="var(--accent)" />
    </svg>
  );
}
