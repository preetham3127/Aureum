import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles, Clock, TrendingUp, Search as SearchIcon, Zap } from "lucide-react";
import { toast } from "sonner";
import { analyzeStock, getRecent } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";

const EXAMPLES = [
  "Reliance Industries",
  "HDFC Bank",
  "Tata Motors",
  "Infosys",
  "NVIDIA",
  "Apple",
];

export default function Search() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState([]);
  const inputRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    inputRef.current?.focus();
    getRecent().then(setRecent).catch(() => {});
  }, []);

  async function submit(q) {
    const text = (q ?? query).trim();
    if (!text) { toast.error("Please enter a company name or ticker"); return; }
    setLoading(true);
    try {
      const res = await analyzeStock(text);
      nav(`/analysis/${res.id}`);
    } catch (e) {
      let errorMsg = "Analysis failed.";
      let description = "Please try again.";
      if (e.message.includes("Authentication failed")) { errorMsg = "Configuration Error"; description = "API key issue."; }
      else if (e.message.includes("Rate limit")) { errorMsg = "Too Many Requests"; description = "Please wait a moment."; }
      else if (e.message.includes("timeout")) { errorMsg = "Request Timeout"; description = "The request took too long."; }
      else if (e.message.includes("Network Error")) { errorMsg = "Network Error"; description = "Make sure the backend server is running on port 8001."; }
      else if (e.message) { description = e.message; }
      toast.error(errorMsg, { description });
    } finally { setLoading(false); }
  }

  return (
    <div className="relative">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative pt-6 pb-16 lg:pt-10 lg:pb-20" data-testid="search-hero">

        {/* Ambient grid background */}
        <div className="absolute inset-0 -z-10 dotted-grid opacity-50 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_40%,black,transparent)]" />

        {/* Floating gold orbs for depth */}
        <div className="absolute -z-10 top-0 right-0 w-[500px] h-[400px] rounded-full opacity-30"
          style={{ background: "radial-gradient(circle, hsl(var(--gold-wash)) 0%, transparent 70%)", filter: "blur(40px)" }}
        />
        <div className="absolute -z-10 bottom-0 left-0 w-[350px] h-[300px] rounded-full opacity-20"
          style={{ background: "radial-gradient(circle, hsl(var(--gold-wash)) 0%, transparent 70%)", filter: "blur(50px)" }}
        />

        <div className="max-w-3xl relative">

          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <div className="chip gold mb-7 text-[11px]" data-testid="hero-chip">
              <Sparkles size={12} strokeWidth={1.8} />
              AI-Powered Research Terminal
            </div>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.2, 0.7, 0.2, 1] }}
            className="font-display text-[2.6rem] sm:text-5xl lg:text-[4.2rem] leading-[1.0] tracking-[-0.035em]"
            data-testid="hero-title"
          >
            Decision-grade<br />
            <span className="hero-gradient-text italic">equity research</span>
            <span className="text-[hsl(var(--ink))]">, in one breath.</span>
          </motion.h1>

          {/* Sub text */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18, ease: [0.2, 0.7, 0.2, 1] }}
            className="mt-5 text-[15px] sm:text-[16px] text-[hsl(var(--ink-3))] max-w-xl leading-relaxed"
          >
            Type any company. Get a sharp bull&nbsp;/&nbsp;bear case, key ratios,
            red flags and a single AI score — grounded in live financial data.
          </motion.p>

          {/* ── Search bar ───────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.26, ease: [0.2, 0.7, 0.2, 1] }}
            className="mt-10"
          >
            <form
              onSubmit={(e) => { e.preventDefault(); submit(); }}
              className="search-bar flex items-center gap-3 pl-5 pr-2 py-2.5"
              data-testid="search-form"
            >
              <SearchIcon size={19} className="text-[hsl(var(--ink-3))] shrink-0" strokeWidth={1.8} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any company — Reliance, HDFC Bank, NVIDIA, TSLA…"
                className="flex-1 bg-transparent outline-none text-[16px] py-2.5 placeholder:text-[hsl(var(--ink-3)/0.7)] text-[hsl(var(--ink))]"
                data-testid="search-input"
                disabled={loading}
              />
              <kbd className="kbd hidden sm:inline-block opacity-60">↵</kbd>
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="btn-gold rounded-[10px] px-5 py-2.5 text-[14px] inline-flex items-center gap-2 shrink-0"
                data-testid="search-submit"
              >
                {loading ? (
                  <><Spinner /> Analysing…</>
                ) : (
                  <><Zap size={14} strokeWidth={2} /> Analyse</>
                )}
              </button>
            </form>
          </motion.div>

          {/* ── Example chips ─────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.38 }}
            className="mt-4 flex flex-wrap gap-2"
            data-testid="examples"
          >
            <span className="text-[11px] font-mono-ui tracking-[0.1em] text-[hsl(var(--ink-3))] uppercase self-center mr-1">
              Try:
            </span>
            {EXAMPLES.map((e, i) => (
              <motion.button
                key={e}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => submit(e)}
                disabled={loading}
                className="chip hover:border-[hsl(var(--gold)/0.55)] hover:text-[hsl(var(--gold-deep))] hover:bg-[hsl(var(--gold-wash))] transition-all duration-150"
                data-testid={`example-${e.replace(/\s+/g, "-").toLowerCase()}`}
                whileHover={{ scale: 1.06, y: -1 }}
                whileTap={{ scale: 0.95 }}
                transition={{ delay: 0.4 + i * 0.05, duration: 0.25, type: "spring", stiffness: 380, damping: 20 }}
              >
                {e}
              </motion.button>
            ))}
          </motion.div>

          {/* ── Stats row ─────────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.4 }}
            className="mt-10 flex items-center gap-6 flex-wrap"
          >
            {[
              { val: "7", label: "Live ratios per stock" },
              { val: "~15s", label: "Avg analysis time" },
              { val: "Free", label: "No API limits" },
            ].map(({ val, label }) => (
              <div key={label} className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl gold-text">{val}</span>
                <span className="text-[12px] text-[hsl(var(--ink-3))]">{label}</span>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Glow divider */}
      <div className="glow-line my-2" />

      {/* ── Recent analyses ───────────────────────────────────────────────── */}
      <section className="pt-10" data-testid="recent-section">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
          className="flex items-end justify-between mb-6"
        >
          <div>
            <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))] mb-0.5">SIGNALS / 01</div>
            <h2 className="font-display text-[1.6rem] tracking-tight">Recent analyses</h2>
          </div>
          <div className="text-xs text-[hsl(var(--ink-3))] hidden sm:flex items-center gap-2">
            <Clock size={12} /> auto-saved to your desk
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          {recent.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="card-paper p-12 text-center text-sm text-[hsl(var(--ink-3))]"
              data-testid="recent-empty"
            >
              <div className="text-3xl mb-3">🔍</div>
              <div>No analyses yet. Type a company above to begin.</div>
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              data-testid="recent-grid"
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.07 } } }}
            >
              {recent.map((r) => (
                <RecentCard key={r.id} r={r} nav={nav} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

/* ── Recent card ──────────────────────────────────────────────────────────── */
function RecentCard({ r, nav }) {
  return (
    <motion.button
      variants={{
        hidden: { opacity: 0, y: 14 },
        show: { opacity: 1, y: 0, transition: { duration: 0.38, ease: [0.2, 0.7, 0.2, 1] } },
      }}
      onClick={() => nav(`/analysis/${r.id}`)}
      className="card-paper text-left p-5 group w-full relative overflow-hidden"
      data-testid={`recent-${r.id}`}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
    >
      {/* Top accent bar */}
      <div className="absolute top-0 left-0 right-0 h-[2px]"
        style={{ background: "linear-gradient(90deg, hsl(var(--gold-2)/0.6), hsl(var(--gold)/0.3), transparent)" }}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-display text-lg leading-tight truncate">{r.name || r.query}</div>
          <div className="font-mono-ui text-[11px] tracking-[0.14em] text-[hsl(var(--ink-3))] mt-1">
            {r.ticker || "—"}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-display text-2xl gold-text leading-none">{r.ai_score ?? "—"}</div>
          <div className="text-[9px] font-mono-ui tracking-[0.2em] text-[hsl(var(--ink-3))] mt-1">SCORE</div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between text-xs">
        <span className={`chip text-[10px] ${verdictColor(r.verdict)}`}>
          <TrendingUp size={10} /> {r.verdict || "HOLD"}
        </span>
        <span className="text-[hsl(var(--ink-3))] text-[11px]">{relTime(r.created_at)}</span>
      </div>
    </motion.button>
  );
}

function verdictColor(v) {
  if (!v) return "";
  const u = v.toUpperCase();
  if (u === "BUY" || u === "ACCUMULATE" || u === "INCREASE") return "green";
  if (u === "AVOID" || u === "TRIM") return "red";
  return "gold";
}

function relTime(iso) {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z" />
    </svg>
  );
}
