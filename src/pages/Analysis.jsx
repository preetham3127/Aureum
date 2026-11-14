import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, TrendingUp, TrendingDown, AlertTriangle,
  Users, MessageSquareQuote, BarChart3, CheckCircle2
} from "lucide-react";
import { getAnalysis, getRecent } from "@/lib/api";
import ScoreRing from "@/components/ScoreRing";
import { toast } from "sonner";
import { motion } from "framer-motion";

const section = {
  hidden: { opacity: 0, y: 14 },
  show: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.44, ease: [0.2, 0.7, 0.2, 1], delay: i * 0.08 },
  }),
};

export default function Analysis() {
  const { id } = useParams();
  const nav = useNavigate();
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        if (id === "latest") {
          const list = await getRecent();
          if (!list.length) { nav("/"); return; }
          setDoc(await getAnalysis(list[0].id));
        } else {
          setDoc(await getAnalysis(id));
        }
      } catch (e) {
        let errorMsg = "Unable to load analysis";
        let description = "Please go back and try again.";

        if (e.message.includes("not found")) {
          errorMsg = "Analysis Not Found";
          description = "This analysis doesn't exist. Please search again.";
        } else if (e.message.includes("Network") || e.message.includes("timeout")) {
          errorMsg = "Connection Error";
          description = "Backend server may be offline. Start it on port 8001.";
        } else if (e.message) {
          description = e.message;
        }

        toast.error(errorMsg, { description });
        console.error("Load analysis error:", e);
        nav("/");
      } finally { setLoading(false); }
    }
    load();
  }, [id, nav]);

  if (loading) return <LoadingSkeleton />;
  if (!doc) return null;

  const d = doc.data || {};
  const ratios = d.ratios || {};
  const vc = (v) => {
    if (!v) return "gold";
    const u = v.toUpperCase();
    if (["BUY", "ACCUMULATE", "INCREASE"].includes(u)) return "green";
    if (["AVOID", "TRIM"].includes(u)) return "red";
    return "gold";
  };

  return (
    <div className="pb-10" data-testid="analysis-page">

      {/* ── Back ────────────────────────────────────────────────────────── */}
      <motion.button
        onClick={() => nav("/")}
        className="inline-flex items-center gap-2 text-sm text-[hsl(var(--ink-3))] hover:text-[hsl(var(--ink))] mb-6 transition-colors group"
        data-testid="back-button"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
      >
        <ArrowLeft size={14} className="transition-transform group-hover:-translate-x-0.5" />
        Back to search
      </motion.button>

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <motion.div
        className="flex flex-col lg:flex-row gap-8 lg:items-end lg:justify-between"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.1 } } }}
      >
        <motion.div variants={section} custom={0}>
          <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]">RESEARCH NOTE</div>
          <h1
            className="font-display text-4xl lg:text-5xl tracking-[-0.03em] mt-1"
            data-testid="company-name"
          >
            {d.name || doc.query}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="chip gold font-mono-ui" data-testid="ticker-chip">{d.ticker || "—"}</span>
            {d.sector && <span className="chip" data-testid="sector-chip">{d.sector}</span>}
            {d.market && <span className="chip" data-testid="market-chip">{d.market}</span>}
            {d.confidence && <span className="chip" data-testid="confidence-chip">Confidence · {d.confidence}</span>}
          </div>
          <p
            className="mt-4 text-[15px] text-[hsl(var(--ink-2))] max-w-2xl leading-relaxed"
            data-testid="one-liner"
          >
            {d.one_liner}
          </p>
        </motion.div>

        <motion.div className="flex items-center gap-6" variants={section} custom={1}>
          <ScoreRing score={d.ai_score} />
          <div className="max-w-[220px]">
            <div className={`chip ${vc(d.verdict)} mb-3`} data-testid="verdict-chip">
              {d.verdict || "HOLD"}
            </div>
            <div className="text-[11px] font-mono-ui tracking-[0.18em] text-[hsl(var(--ink-3))] uppercase mb-1">
              Reasoning
            </div>
            <div
              className="text-sm leading-relaxed text-[hsl(var(--ink-2))]"
              data-testid="score-reasoning"
            >
              {d.score_reasoning}
            </div>
          </div>
        </motion.div>
      </motion.div>

      <div className="gold-rule my-10" />

      {/* ── Bull & Bear ─────────────────────────────────────────────────── */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-5"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } } }}
      >
        {[
          { tone: "bull", icon: <TrendingUp size={16} />, title: "Bull case", label: "GROWTH DRIVERS", bullets: d.bull_case || [], testid: "bull-case" },
          { tone: "bear", icon: <TrendingDown size={16} />, title: "Bear case", label: "RISKS & HEADWINDS", bullets: d.bear_case || [], testid: "bear-case" },
        ].map(({ tone, icon, title, label, bullets, testid }) => {
          const isBull = tone === "bull";
          const dot = isBull ? "hsl(var(--green))" : "hsl(var(--red))";
          return (
            <motion.div
              key={tone}
              className="card-paper p-6 relative overflow-hidden"
              data-testid={testid}
              variants={section}
            >
              <div className="absolute top-0 left-0 h-[3px] w-24 rounded-br-full" style={{ background: dot }} />
              <span className={`chip ${isBull ? "green" : "red"}`}>{icon} {label}</span>
              <h3 className="font-display text-2xl mt-2 mb-4">{title}</h3>
              <ul className="space-y-2.5">
                {bullets.map((t, i) => (
                  <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-[hsl(var(--ink-2))]">
                    <span className="mt-[9px] inline-block h-[5px] w-[5px] rounded-full shrink-0" style={{ background: dot }} />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </motion.div>

      {/* ── Key Financials ──────────────────────────────────────────────── */}
      <motion.div
        className="mt-10 mb-4"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      >
        <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]">SECTION / 02</div>
        <div className="flex items-center gap-3 mt-1">
          <h2 className="font-display text-2xl flex items-center gap-2">
            <BarChart3 size={14} /> Key financials
          </h2>
          {d._data_source && d._data_source.includes("Yahoo Finance") && (
            <span className="chip green text-[10px] tracking-[0.12em] font-mono-ui" title={d._data_source}>
              ● LIVE
            </span>
          )}
          {d._data_source && !d._data_source.includes("Yahoo Finance") && (
            <span className="chip text-[10px] tracking-[0.12em] font-mono-ui" title={d._data_source}>
              AI ESTIMATE
            </span>
          )}
        </div>
      </motion.div>

      <motion.div
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3"
        data-testid="ratios-grid"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.35 } } }}
      >
        {[
          ["P/E", ratios.pe],
          ["ROE", ratios.roe],
          ["ROCE", ratios.roce],
          ["D/E", ratios.debt_to_equity],
          ["Rev YoY", ratios.revenue_growth_yoy],
          ["Margin", ratios.profit_margin],
          ["Div Yld", ratios.dividend_yield],
        ].map(([lbl, val]) => (
          <motion.div
            key={lbl}
            className="card-metric p-4"
            variants={{
              hidden: { opacity: 0, y: 10, scale: 0.97 },
              show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.36, ease: [0.2, 0.7, 0.2, 1] } },
            }}
          >
            <div className="text-[10px] font-mono-ui tracking-[0.2em] text-[hsl(var(--ink-3))]">{lbl}</div>
            <div className="font-display text-xl mt-1 tabular-nums">{val || "—"}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Quarterly + Management ──────────────────────────────────────── */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-10"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.1, delayChildren: 0.5 } } }}
      >
        <motion.div className="card-paper p-6" data-testid="quarterly-card" variants={section}>
          <MiniHead icon={<BarChart3 size={14} />} kicker="Q-RESULTS" title="Latest quarter signal" />
          <p className="text-[15px] leading-relaxed text-[hsl(var(--ink-2))]">
            {d.quarterly_summary || "—"}
          </p>
        </motion.div>
        <motion.div className="card-paper p-6" data-testid="management-card" variants={section}>
          <MiniHead icon={<MessageSquareQuote size={14} />} kicker="MGMT COMMENTARY" title="Earnings call highlights" />
          <BulletList items={d.management_commentary || []} />
        </motion.div>
      </motion.div>

      {/* ── Shareholding + Red Flags ─────────────────────────────────────── */}
      <motion.div
        className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.1, delayChildren: 0.65 } } }}
      >
        <motion.div className="card-paper p-6" data-testid="shareholding-card" variants={section}>
          <MiniHead icon={<Users size={14} />} kicker="OWNERSHIP" title="Shareholding changes" />
          <BulletList items={d.shareholding_changes || []} />
        </motion.div>
        <motion.div
          className="card-paper p-6"
          data-testid="redflags-card"
          style={{ borderColor: "hsl(var(--red)/0.22)" }}
          variants={section}
        >
          <MiniHead icon={<AlertTriangle size={14} />} kicker="RED FLAGS" title="Watch-outs" accent="red" />
          {(d.red_flags || []).length === 0
            ? (
              <div className="flex items-center gap-2 text-sm text-[hsl(var(--green))]">
                <CheckCircle2 size={14} /> No major red flags identified.
              </div>
            )
            : <BulletList items={d.red_flags} tone="red" />}
        </motion.div>
      </motion.div>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <motion.div
        className="mt-14 text-[11px] font-mono-ui tracking-[0.14em] text-[hsl(var(--ink-3))] uppercase text-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
      >
        {d._data_source
          ? <>Data · {d._data_source} · Narrative synthesised from public research</>
          : <>Sources synthesised: Bloomberg · Reuters · Economic Times · Moneycontrol · Public filings</>}
      </motion.div>
    </div>
  );
}

/* ── Sub-components ──────────────────────────────────────────────────────── */

function MiniHead({ icon, kicker, title, accent }) {
  return (
    <div className="mb-4">
      <div className={`text-[10px] font-mono-ui tracking-[0.22em] ${accent === "red" ? "text-[hsl(var(--red))]" : "text-[hsl(var(--ink-3))]"}`}>
        {kicker}
      </div>
      <div className="font-display text-lg flex items-center gap-2 mt-0.5">{icon}{title}</div>
    </div>
  );
}

function BulletList({ items = [], tone }) {
  if (!items.length) return <div className="text-sm text-[hsl(var(--ink-3))]">—</div>;
  const dot = tone === "green" ? "hsl(var(--green))" : tone === "red" ? "hsl(var(--red))" : "hsl(var(--gold))";
  return (
    <ul className="space-y-2.5">
      {items.map((t, i) => (
        <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-[hsl(var(--ink-2))]">
          <span className="mt-[9px] inline-block h-[5px] w-[5px] rounded-full shrink-0" style={{ background: dot }} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

/* ── Skeleton loading ────────────────────────────────────────────────────── */
function LoadingSkeleton() {
  return (
    <div className="pb-10 space-y-6 animate-pulse" data-testid="analysis-loading">
      {/* Header skeleton */}
      <div className="flex flex-col lg:flex-row gap-8 lg:items-end lg:justify-between">
        <div className="space-y-3 flex-1">
          <div className="skeleton h-3 w-28" />
          <div className="skeleton h-12 w-72" />
          <div className="flex gap-2">
            <div className="skeleton h-6 w-20 rounded-full" />
            <div className="skeleton h-6 w-14 rounded-full" />
          </div>
          <div className="skeleton h-4 w-full max-w-md" />
          <div className="skeleton h-4 w-3/4 max-w-sm" />
        </div>
        <div className="skeleton h-36 w-36 rounded-full" />
      </div>

      <div className="gold-rule my-8" />

      {/* Bull/Bear skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[0, 1].map((i) => (
          <div key={i} className="card-paper p-6 space-y-3">
            <div className="skeleton h-6 w-32 rounded-full" />
            <div className="skeleton h-8 w-24" />
            {[0, 1, 2].map((j) => <div key={j} className="skeleton h-4 w-full" />)}
          </div>
        ))}
      </div>

      {/* Ratios skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mt-8">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="card-paper p-4 space-y-2">
            <div className="skeleton h-3 w-8" />
            <div className="skeleton h-7 w-14" />
          </div>
        ))}
      </div>

      {/* Loading pill */}
      <div className="flex justify-center mt-8">
        <div className="chip gold">
          <span className="h-2 w-2 rounded-full bg-[hsl(var(--gold))] animate-pulse" />
          Loading research note…
        </div>
      </div>
    </div>
  );
}
