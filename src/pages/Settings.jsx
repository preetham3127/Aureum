import { Zap, Database, ShieldAlert, ExternalLink, Cpu } from "lucide-react";
import { motion } from "framer-motion";

const cards = [
  {
    icon: <Cpu size={16} />,
    kicker: "AI ENGINE",
    title: "Groq — Llama 3.3 70B",
    body: "Analyses are powered by Llama 3.3 70B running on Groq's free LPU inference cloud — ultra-fast, no cost, no usage limits for standard research use.",
    chip: "Free",
    tone: "green",
    link: "https://console.groq.com",
    linkLabel: "Get free key",
    testid: "setting-model",
  },
  {
    icon: <Database size={16} />,
    kicker: "STORAGE",
    title: "MongoDB",
    body: "Analyses and portfolio holdings are persisted to MongoDB and survive across sessions. Use a free Atlas cluster for cloud deployment.",
    chip: "Live",
    tone: "gold",
    link: "https://www.mongodb.com/atlas",
    linkLabel: "Free Atlas",
    testid: "setting-storage",
  },
  {
    icon: <Zap size={16} />,
    kicker: "LIVE DATA",
    title: "Yahoo Finance — yfinance",
    body: "Financial ratios (P/E, ROE, ROCE, D/E, Margin, Revenue Growth, Dividend Yield) are fetched live from Yahoo Finance at search time using the yfinance library. No API key required.",
    chip: "Live",
    tone: "green",
    testid: "setting-sources",
  },
  {
    icon: <ShieldAlert size={16} />,
    kicker: "DISCLAIMER",
    title: "For research only",
    body: "Output is AI-generated and not financial advice. Always verify with primary filings and licensed advisors before acting on any information.",
    chip: "Advisory",
    tone: "red",
    testid: "setting-disclaimer",
  },
];

export default function Settings() {
  return (
    <div data-testid="settings-page">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]">DESK / 04</div>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl tracking-[-0.03em] mt-1">Settings</h1>
        <p className="text-[15px] text-[hsl(var(--ink-2))] max-w-2xl mt-3">
          Configuration of the research desk. Designed to stay out of your way.
        </p>
      </motion.div>

      <div className="gold-rule my-8" />

      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 gap-5"
        initial="hidden"
        animate="show"
        variants={{ show: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } } }}
      >
        {cards.map((c) => (
          <SettingCard key={c.testid} {...c} />
        ))}
      </motion.div>
    </div>
  );
}

function SettingCard({ icon, kicker, title, body, chip, tone, link, linkLabel, testid }) {
  return (
    <motion.div
      className="card-paper p-5 sm:p-6 group"
      data-testid={testid}
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.98 },
        show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.2, 0.7, 0.2, 1] } },
      }}
      whileHover={{ y: -2, transition: { duration: 0.18 } }}
    >
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))] flex items-center gap-2">
          {icon} {kicker}
        </div>
        <span className={`chip ${tone}`}>{chip}</span>
      </div>
      <h3 className="font-display text-lg sm:text-xl mt-3 mb-1.5">{title}</h3>
      <p className="text-sm text-[hsl(var(--ink-2))] leading-relaxed">{body}</p>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 mt-3 text-xs font-mono-ui tracking-[0.08em] text-[hsl(var(--gold-deep))] hover:opacity-70 transition-opacity"
        >
          {linkLabel} <ExternalLink size={11} />
        </a>
      )}
    </motion.div>
  );
}
