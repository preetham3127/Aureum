import { NavLink, Link, useLocation } from "react-router-dom";
import { Search as SearchIcon, LineChart, Briefcase, Settings as SettingsIcon, Menu, X } from "lucide-react";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import DemoBanner from "@/components/DemoBanner";

const nav = [
  { to: "/", label: "Search", icon: SearchIcon, end: true, testid: "nav-search" },
  { to: "/analysis/latest", label: "Analysis", icon: LineChart, testid: "nav-analysis" },
  { to: "/portfolio", label: "Portfolio", icon: Briefcase, testid: "nav-portfolio" },
  { to: "/settings", label: "Settings", icon: SettingsIcon, testid: "nav-settings" },
];

export default function Layout({ children }) {
  const loc = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col" data-testid="app-shell">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 header-glass">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-10 h-[60px] flex items-center justify-between">

          {/* Brand */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group" data-testid="brand-link">
            <LogoMark />
            <div className="leading-tight">
              <div className="font-display text-[18px] tracking-tight group-hover:text-[hsl(var(--gold-deep))] transition-colors duration-200">
                Aureum
              </div>
              <div className="text-[9px] font-mono-ui tracking-[0.22em] uppercase text-[hsl(var(--ink-3))] -mt-0.5 hidden sm:block">
                Research Desk
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8" data-testid="primary-nav">
            {nav.map((n) => {
              const isActive = n.end
                ? loc.pathname === "/"
                : loc.pathname.startsWith("/" + n.to.split("/")[1]);
              const Icon = n.icon;
              return (
                <NavLink
                  key={n.to}
                  to={n.to.replace("/latest", "")}
                  end={n.end}
                  className={`nav-link flex items-center gap-1.5 ${isActive ? "active" : ""}`}
                  data-testid={n.testid}
                >
                  <Icon size={13} strokeWidth={1.6} />
                  <span>{n.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: status + mobile toggle */}
          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border border-[hsl(var(--hairline-strong))] bg-[hsl(0_0%_100%/0.7)]"
              data-testid="status-chip"
            >
              <PulseDot />
              <span className="text-[11px] font-mono-ui tracking-[0.1em] uppercase text-[hsl(var(--ink-2))]">
                Live
              </span>
            </div>
            <button
              className="md:hidden p-2 rounded-lg text-[hsl(var(--ink-3))] hover:text-[hsl(var(--ink))] hover:bg-[hsl(var(--paper-2))] transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={mobileOpen ? "x" : "menu"}
                  initial={{ opacity: 0, rotate: -15 }}
                  animate={{ opacity: 1, rotate: 0 }}
                  exit={{ opacity: 0, rotate: 15 }}
                  transition={{ duration: 0.12 }}
                >
                  {mobileOpen ? <X size={20} /> : <Menu size={20} />}
                </motion.div>
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              key="mobile-nav"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              style={{ overflow: "hidden" }}
              className="md:hidden border-t border-[hsl(var(--hairline))] bg-[hsl(0_0%_100%/0.95)] backdrop-blur-md"
            >
              <div className="px-4 py-3 space-y-1">
                {nav.map((n, i) => {
                  const Icon = n.icon;
                  const isActive = n.end
                    ? loc.pathname === "/"
                    : loc.pathname.startsWith("/" + n.to.split("/")[1]);
                  return (
                    <motion.div
                      key={n.to}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.18 }}
                    >
                      <NavLink
                        to={n.to.replace("/latest", "")}
                        end={n.end}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-colors ${
                          isActive
                            ? "bg-[hsl(var(--gold-wash))] text-[hsl(var(--gold-deep))] font-medium"
                            : "text-[hsl(var(--ink-2))] hover:bg-[hsl(var(--paper-2))]"
                        }`}
                      >
                        <Icon size={15} strokeWidth={1.6} />
                        {n.label}
                      </NavLink>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Demo banner */}
      <DemoBanner />

      {/* Main */}
      <main className="flex-1 w-full relative z-10">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={loc.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[hsl(var(--hairline))]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-10 h-14 flex items-center justify-between">
          <span className="text-[11px] font-mono-ui tracking-[0.12em] uppercase text-[hsl(var(--ink-3))]">
            © Aureum Research · For informational use only
          </span>
          <span className="hidden sm:flex items-center gap-2 text-[11px] font-mono-ui tracking-[0.12em] uppercase text-[hsl(var(--ink-3))]">
            <PulseDot /> Live Data · Yahoo Finance
          </span>
        </div>
      </footer>
    </div>
  );
}

function LogoMark() {
  return (
    <div className="relative shrink-0">
      <span
        className="relative inline-flex items-center justify-center h-9 w-9 rounded-[10px] overflow-hidden"
        style={{
          background: "linear-gradient(140deg, hsl(42 70% 62%), hsl(var(--gold-deep)))",
          boxShadow: "0 2px 8px hsl(var(--gold-deep)/0.35), inset 0 1px 0 hsl(48 80% 85%/0.5)",
        }}
      >
        <span
          className="font-display text-[16px] text-white relative z-10"
          style={{ textShadow: "0 1px 2px rgba(0,0,0,0.2)" }}
        >
          A
        </span>
        {/* Shine */}
        <span className="absolute inset-0" style={{
          background: "linear-gradient(140deg, rgba(255,255,255,0.22) 0%, transparent 55%)"
        }} />
      </span>
    </div>
  );
}

function PulseDot() {
  return (
    <span className="relative inline-flex h-2 w-2 shrink-0">
      <span
        className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-40"
        style={{ background: "hsl(var(--gold))" }}
      />
      <span
        className="relative inline-flex rounded-full h-2 w-2"
        style={{ background: "hsl(var(--gold))" }}
      />
    </span>
  );
}
