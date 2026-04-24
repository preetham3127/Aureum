"import { useEffect, useState } from \"react\";
import { useParams, useNavigate } from \"react-router-dom\";
import { ArrowLeft, TrendingUp, TrendingDown, AlertTriangle, Users, MessageSquareQuote, BarChart3, CheckCircle2 } from \"lucide-react\";
import { getAnalysis, getRecent } from \"@/lib/api\";
import ScoreRing from \"@/components/ScoreRing\";
import { toast } from \"sonner\";

export default function Analysis() {
  const { id } = useParams();
  const nav = useNavigate();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        if (id === \"latest\") {
          const list = await getRecent();
          if (!list.length) { nav(\"/\"); return; }
          const full = await getAnalysis(list[0].id);
          setDoc(full);
        } else {
          const full = await getAnalysis(id);
          setDoc(full);
        }
      } catch (e) {
        toast.error(\"Unable to load analysis\");
        nav(\"/\");
      } finally { setLoading(false); }
    }
    load();
  }, [id, nav]);

  if (loading) return <LoadingState />;
  if (!doc) return null;

  const d = doc.data || {};
  const ratios = d.ratios || {};

  return (
    <div className=\"pb-10\" data-testid=\"analysis-page\">
      <button onClick={() => nav(\"/\")} className=\"inline-flex items-center gap-2 text-sm text-[hsl(var(--ink-3))] hover:text-[hsl(var(--ink))] mb-6\" data-testid=\"back-button\">
        <ArrowLeft size={14} /> Back to search
      </button>

      {/* Header */}
      <div className=\"flex flex-col lg:flex-row gap-8 lg:items-end lg:justify-between rise-in\">
        <div>
          <div className=\"text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]\">RESEARCH NOTE</div>
          <h1 className=\"font-display text-4xl lg:text-5xl tracking-[-0.03em] mt-1\" data-testid=\"company-name\">{d.name || doc.query}</h1>
          <div className=\"mt-3 flex flex-wrap items-center gap-2\">
            <span className=\"chip gold font-mono-ui\" data-testid=\"ticker-chip\">{d.ticker || \"—\"}</span>
            {d.sector && <span className=\"chip\" data-testid=\"sector-chip\">{d.sector}</span>}
            {d.market && <span className=\"chip\" data-testid=\"market-chip\">{d.market}</span>}
            {d.confidence && <span className=\"chip\" data-testid=\"confidence-chip\">Confidence · {d.confidence}</span>}
          </div>
          <p className=\"mt-4 text-[15px] text-[hsl(var(--ink-2))] max-w-2xl leading-relaxed\" data-testid=\"one-liner\">{d.one_liner}</p>
        </div>

        <div className=\"flex items-center gap-6\">
          <ScoreRing score={d.ai_score} />
          <div className=\"max-w-[220px]\">
            <div className={`chip ${verdictColor(d.verdict)} mb-3`} data-testid=\"verdict-chip\">
              {d.verdict || \"HOLD\"}
            </div>
            <div className=\"text-[11px] font-mono-ui tracking-[0.18em] text-[hsl(var(--ink-3))] uppercase mb-1\">Reasoning</div>
            <div className=\"text-sm leading-relaxed text-[hsl(var(--ink-2))]\" data-testid=\"score-reasoning\">{d.score_reasoning}</div>
          </div>
        </div>
      </div>

      <div className=\"gold-rule my-10\" />

      {/* Bull & Bear */}
      <div className=\"grid grid-cols-1 lg:grid-cols-2 gap-5\">
        <CaseCard
          tone=\"bull\"
          icon={<TrendingUp size={16} />}
          title=\"Bull case\"
          label=\"GROWTH DRIVERS\"
          bullets={d.bull_case || []}
          testid=\"bull-case\"
        />
        <CaseCard
          tone=\"bear\"
          icon={<TrendingDown size={16} />}
          title=\"Bear case\"
          label=\"RISKS & HEADWINDS\"
          bullets={d.bear_case || []}
          testid=\"bear-case\"
        />
      </div>

      {/* Ratios */}
      <SectionTitle no=\"02\" title=\"Key financials\" icon={<BarChart3 size={14} />} />
      <div className=\"grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3\" data-testid=\"ratios-grid\">
        <Ratio label=\"P/E\" value={ratios.pe} />
        <Ratio label=\"ROE\" value={ratios.roe} />
        <Ratio label=\"ROCE\" value={ratios.roce} />
        <Ratio label=\"D/E\" value={ratios.debt_to_equity} />
        <Ratio label=\"Rev YoY\" value={ratios.revenue_growth_yoy} />
        <Ratio label=\"Margin\" value={ratios.profit_margin} />
        <Ratio label=\"Div Yld\" value={ratios.dividend_yield} />
      </div>

      {/* Quarterly + Management */}
      <div className=\"grid grid-cols-1 lg:grid-cols-2 gap-5 mt-10\">
        <div className=\"card-paper p-6\" data-testid=\"quarterly-card\">
          <MiniHead icon={<BarChart3 size={14} />} kicker=\"Q-RESULTS\" title=\"Latest quarter signal\" />
          <p className=\"text-[15px] leading-relaxed text-[hsl(var(--ink-2))]\">{d.quarterly_summary || \"—\"}</p>
        </div>
        <div className=\"card-paper p-6\" data-testid=\"management-card\">
          <MiniHead icon={<MessageSquareQuote size={14} />} kicker=\"MGMT COMMENTARY\" title=\"Earnings call highlights\" />
          <BulletList items={d.management_commentary || []} />
        </div>
      </div>

      {/* Shareholding + Red flags */}
      <div className=\"grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5\">
        <div className=\"card-paper p-6\" data-testid=\"shareholding-card\">
          <MiniHead icon={<Users size={14} />} kicker=\"OWNERSHIP\" title=\"Shareholding changes\" />
          <BulletList items={d.shareholding_changes || []} />
        </div>
        <div className=\"card-paper p-6\" data-testid=\"redflags-card\" style={{ borderColor: \"hsl(var(--red)/0.25)\" }}>
          <MiniHead icon={<AlertTriangle size={14} />} kicker=\"RED FLAGS\" title=\"Watch-outs\" accent=\"red\" />
          {(d.red_flags || []).length === 0 ? (
            <div className=\"flex items-center gap-2 text-sm text-[hsl(var(--green))]\">
              <CheckCircle2 size={14} /> No major red flags identified.
            </div>
          ) : <BulletList items={d.red_flags} tone=\"red\" />}
        </div>
      </div>

      <div className=\"mt-14 text-[11px] font-mono-ui tracking-[0.14em] text-[hsl(var(--ink-3))] uppercase text-center\">
        Sources synthesised: Bloomberg · Reuters · Economic Times · Moneycontrol · Public filings
      </div>
    </div>
  );
}

function SectionTitle({ no, title, icon }) {
  return (
    <div className=\"mt-10 mb-4 flex items-end justify-between\">
      <div>
        <div className=\"text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]\">SECTION / {no}</div>
        <h2 className=\"font-display text-2xl mt-1 flex items-center gap-2\">{icon}{title}</h2>
      </div>
    </div>
  );
}

function MiniHead({ icon, kicker, title, accent }) {
  return (
    <div className=\"mb-4\">
      <div className={`text-[10px] font-mono-ui tracking-[0.22em] ${accent === \"red\" ? \"text-[hsl(var(--red))]\" : \"text-[hsl(var(--ink-3))]\"}`}>{kicker}</div>
      <div className=\"font-display text-lg flex items-center gap-2 mt-0.5\">{icon}{title}</div>
    </div>
  );
}

function CaseCard({ tone, icon, title, label, bullets, testid }) {
  const isBull = tone === \"bull\";
  return (
    <div className=\"card-paper p-6 relative overflow-hidden\" data-testid={testid}>
      <div className=\"absolute top-0 left-0 h-[3px] w-20\" style={{ background: isBull ? \"hsl(var(--green))\" : \"hsl(var(--red))\" }} />
      <div className=\"flex items-center gap-2 mb-1\">
        <span className={`chip ${isBull ? \"green\" : \"red\"}`}>{icon} {label}</span>
      </div>
      <h3 className=\"font-display text-2xl mt-2 mb-4\">{title}</h3>
      <BulletList items={bullets} tone={isBull ? \"green\" : \"red\"} />
    </div>
  );
}

function BulletList({ items = [], tone }) {
  if (!items.length) return <div className=\"text-sm text-[hsl(var(--ink-3))]\">—</div>;
  const dot = tone === \"green\" ? \"hsl(var(--green))\" : tone === \"red\" ? \"hsl(var(--red))\" : \"hsl(var(--gold))\";
  return (
    <ul className=\"space-y-2.5\">
      {items.map((t, i) => (
        <li key={i} className=\"flex gap-3 text-[14.5px] leading-relaxed text-[hsl(var(--ink-2))]\">
          <span className=\"mt-[9px] inline-block h-[5px] w-[5px] rounded-full shrink-0\" style={{ background: dot }} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

function Ratio({ label, value }) {
  return (
    <div className=\"card-paper p-4\" data-testid={`ratio-${label.toLowerCase().replace(/[^a-z]/g, \"\")}`}>
      <div className=\"text-[10px] font-mono-ui tracking-[0.2em] text-[hsl(var(--ink-3))]\">{label}</div>
      <div className=\"font-display text-xl mt-1 tabular-nums\">{value || \"—\"}</div>
    </div>
  );
}

function verdictColor(v) {
  if (!v) return \"gold\";
  const u = v.toUpperCase();
  if (u === \"BUY\" || u === \"ACCUMULATE\" || u === \"INCREASE\") return \"green\";
  if (u === \"AVOID\" || u === \"TRIM\") return \"red\";
  return \"gold\";
}

function LoadingState() {
  return (
    <div className=\"py-20 text-center\" data-testid=\"analysis-loading\">
      <div className=\"inline-flex items-center gap-3 chip gold\">
        <span className=\"h-2 w-2 rounded-full bg-[hsl(var(--gold))] animate-pulse\" /> Loading research note
      </div>
    </div>
  );
}
"