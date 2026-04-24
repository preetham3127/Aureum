"export default function ScoreRing({ score = 0, size = 148, label = \"AI SCORE\" }) {
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const r = (size - 16) / 2;
  const c = 2 * Math.PI * r;
  const dash = (s / 100) * c;

  return (
    <div className=\"inline-flex flex-col items-center\" data-testid=\"score-ring\">
      <svg width={size} height={size} className=\"-rotate-90\">
        <circle cx={size / 2} cy={size / 2} r={r} fill=\"none\" stroke=\"hsl(var(--hairline))\" strokeWidth=\"6\" />
        <defs>
          <linearGradient id=\"goldGrad\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"1\">
            <stop offset=\"0%\" stopColor=\"hsl(var(--gold-2))\" />
            <stop offset=\"100%\" stopColor=\"hsl(var(--gold-deep))\" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill=\"none\"
          stroke=\"url(#goldGrad)\"
          strokeWidth=\"6\"
          strokeLinecap=\"round\"
          strokeDasharray={`${dash} ${c}`}
          style={{ transition: \"stroke-dasharray 900ms cubic-bezier(.2,.7,.2,1)\" }}
        />
      </svg>
      <div className=\"-mt-[94px] text-center\">
        <div className=\"font-display text-5xl tracking-tight\" data-testid=\"score-value\">{s}</div>
        <div className=\"text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))] mt-1\">{label}</div>
      </div>
      <div className=\"mt-20\" />
    </div>
  );
}
"