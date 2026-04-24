import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles, Clock, TrendingUp, Search as SearchIcon } from "lucide-react";
import { toast } from "sonner";
import { analyzeStock, getRecent } from "@/lib/api";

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
    if (!text) {
      toast.error("Please enter a company name or ticker");
      return;
    }
    
    setLoading(true);
    try {
      const res = await analyzeStock(text);
      nav(`/analysis/${res.id}`);
    } catch (e) {
      // Extract error message
      let errorMsg = "Analysis failed.";
      let description = "Please try again.";
      
      // Check for specific error types
      if (e.message.includes("Authentication failed")) {
        errorMsg = "Configuration Error";
        description = "API key issue. Contact support or use demo mode.";
      } else if (e.message.includes("Rate limit")) {
        errorMsg = "Too Many Requests";
        description = "Please wait a moment and try again.";
      } else if (e.message.includes("timeout")) {
        errorMsg = "Request Timeout";
        description = "The request took too long. Please try again.";
      } else if (e.message.includes("Network Error")) {
        errorMsg = "Network Error";
        description = "Make sure the backend server is running on port 8001.";
      } else if (e.message) {
        description = e.message;
      }
      
      toast.error(errorMsg, { description });
      console.error("Analysis error:", e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative">
      {/* Hero */}
      <section className="pt-8 pb-14 lg:pt-14 lg:pb-20 relative" data-testid="search-hero">
        <div className="absolute inset-0 -z-10 dotted-grid opacity-[0.35] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
        <div className="max-w-3xl">
          <div className="chip gold mb-6" data-testid="hero-chip">
            <Sparkles size={12} strokeWidth={1.8} /> AI-Powered Research Terminal
          </div>
          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl leading-[1.02] tracking-[-0.03em]" data-testid="hero-title">
            Decision-grade<br />
            <span className="italic" style={{ color: "hsl(var(--gold-deep))" }}>equity research</span>, in one breath.
          </h1>
          <p className="mt-4 text-[14px] sm:text-[15px] lg:text-base text-[hsl(var(--ink-2))] max-w-2xl leading-relaxed">
            Type any company. Get a sharp bull / bear case, key ratios, red flags, management signal and a single AI score — synthesised from public research sources.
          </p>

          {/* Search bar */}
          <form
            onSubmit={(e) => { e.preventDefault(); submit(); }}
            className="mt-9 card-paper flex items-center gap-3 pl-5 pr-2 py-2 hairline-strong shadow-[0_1px_0_rgba(184,137,46,0.08),0_20px_50px_-30px_rgba(93,66,13,0.35)]"
            data-testid="search-form"
          >
            <SearchIcon size={18} className="text-[hsl(var(--ink-3))] shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Reliance, HDFC Bank, NVIDIA, TSLA…"
              className="flex-1 bg-transparent outline-none text-[17px] py-3 placeholder:text-[hsl(var(--ink-3))]"
              data-testid="search-input"
              disabled={loading}
            />
            <kbd className="kbd hidden sm:inline-block">↵</kbd>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="btn-gold rounded-md px-4 py-2.5 text-sm inline-flex items-center gap-2"
              data-testid="search-submit"
            >
              {loading ? "Analysing…" : "Analyse"}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          {/* Examples */}
          <div className="mt-5 flex flex-wrap gap-2" data-testid="examples">
            {EXAMPLES.map((e) => (
              <button
                key={e}
                onClick={() => submit(e)}
                disabled={loading}
                className="chip hover:border-[hsl(var(--gold)/0.5)] hover:text-[hsl(var(--gold-deep))] transition-colors"
                data-testid={`example-${e.replace(/\s+/g, "-").toLowerCase()}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="gold-rule my-2" />

      {/* Recent */}
      <section className="pt-10" data-testid="recent-section">
        <div className="flex items-end justify-between mb-5">
          <div>
            <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]">SIGNALS / 01</div>
            <h2 className="font-display text-2xl mt-1">Recent analyses</h2>
          </div>
          <div className="text-xs text-[hsl(var(--ink-3))] hidden sm:flex items-center gap-2">
            <Clock size={12} /> auto-saved to your desk
          </div>
        </div>

        {recent.length === 0 ? (
          <div className="card-paper p-10 text-center text-sm text-[hsl(var(--ink-3))]" data-testid="recent-empty">
            No analyses yet. Type a company above to begin.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 stagger" data-testid="recent-grid">
            {recent.map((r) => (
              <button
                key={r.id}
                onClick={() => nav(`/analysis/${r.id}`)}
                className="card-paper text-left p-5 group"
                data-testid={`recent-${r.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-lg leading-tight">{r.name || r.query}</div>
                    <div className="font-mono-ui text-[11px] tracking-[0.14em] text-[hsl(var(--ink-3))] mt-1">{r.ticker || "—"}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl gold-text leading-none">{r.ai_score ?? "—"}</div>
                    <div className="text-[9px] font-mono-ui tracking-[0.2em] text-[hsl(var(--ink-3))] mt-1">SCORE</div>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between text-xs">
                  <span className={`chip ${verdictColor(r.verdict)}`}><TrendingUp size={11} /> {r.verdict || "HOLD"}</span>
                  <span className="text-[hsl(var(--ink-3))]">{relTime(r.created_at)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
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
