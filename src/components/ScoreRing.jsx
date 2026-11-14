import { useEffect, useState } from "react";

export default function ScoreRing({ score = 0, size = 148, label = "AI SCORE" }) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;

  // Animate from 0 → s on mount
  const [displayed, setDisplayed] = useState(0);
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setTimeout(() => setDisplayed(s), 60);
    });
    return () => cancelAnimationFrame(raf);
  }, [s]);

  const dash = (displayed / 100) * c;

  // Score-based color
  const color =
    s >= 75 ? "hsl(var(--green))" :
    s >= 50 ? "hsl(var(--gold-2))" :
    "hsl(var(--red))";

  return (
    <div className="inline-flex flex-col items-center" data-testid="score-ring">
      <div className="relative score-glow">
        <svg
          width={size}
          height={size}
          className="-rotate-90"
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="goldGrad" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--gold-2))" />
              <stop offset="100%" stopColor="hsl(var(--gold-deep))" />
            </linearGradient>
            <filter id="scoreGlow">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="hsl(var(--hairline))"
            strokeWidth="7"
          />

          {/* Progress arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="url(#goldGrad)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${c}`}
            filter="url(#scoreGlow)"
            style={{
              transition: "stroke-dasharray 1000ms cubic-bezier(.2,.7,.2,1)",
            }}
          />
        </svg>

        {/* Centre content */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{ marginTop: 0 }}
        >
          <div
            className="font-display tabular-nums"
            style={{ fontSize: size * 0.32, lineHeight: 1, color }}
            data-testid="score-value"
          >
            {displayed}
          </div>
          <div className="text-[9px] font-mono-ui tracking-[0.24em] text-[hsl(var(--ink-3))] mt-1 uppercase">
            {label}
          </div>
        </div>
      </div>
    </div>
  );
}
