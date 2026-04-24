import { Zap, Database, ShieldAlert, ExternalLink, Cpu } from "lucide-react";

export default function Settings() {
  return (
    <div data-testid="settings-page">
      <div>
        <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]">DESK / 04</div>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl tracking-[-0.03em] mt-1">Settings</h1>
        <p className="text-[15px] text-[hsl(var(--ink-2))] max-w-2xl mt-3">
          Configuration of the research desk. Designed to stay out of your way.
        </p>
      </div>

      <div className="gold-rule my-8" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 stagger">
        <Card
          icon={<Cpu size={16} />}
          kicker="AI ENGINE"
          title="Groq — Llama 3.3 70B"
          body="Analyses are powered by Llama 3.3 70B running on Groq's free LPU inference cloud — ultra-fast, no cost, no usage limits for standard research use."
          chip="Free"
          tone="green"
          link="https://console.groq.com"
          linkLabel="Get free key"
          testid="setting-model"
        />
        <Card
          icon={<Database size={16} />}
          kicker="STORAGE"
          title="MongoDB"
          body="Analyses and portfolio holdings are persisted to MongoDB and survive across sessions. Use a free Atlas cluster for cloud deployment."
          chip="Live"
          tone="gold"
          link="https://www.mongodb.com/atlas"
          linkLabel="Free Atlas"
          testid="setting-storage"
        />
        <Card
          icon={<Zap size={16} />}
          kicker="SOURCES"
          title="Bloomberg · Reuters · ET · Moneycontrol"
          body="The AI synthesises from its training knowledge base built on reputable financial sources. No live market prices or real-time data feeds are used."
          chip="Synthesis"
          tone="gold"
          testid="setting-sources"
        />
        <Card
          icon={<ShieldAlert size={16} />}
          kicker="DISCLAIMER"
          title="For research only"
          body="Output is AI-generated and not financial advice. Always verify with primary filings and licensed advisors before acting on any information."
          chip="Advisory"
          tone="red"
          testid="setting-disclaimer"
        />
      </div>
    </div>
  );
}

function Card({ icon, kicker, title, body, chip, tone, link, linkLabel, testid }) {
  return (
    <div className="card-paper p-5 sm:p-6" data-testid={testid}>
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))] flex items-center gap-2">
          {icon}{kicker}
        </div>
        <span className={`chip ${tone}`}>{chip}</span>
      </div>
      <h3 className="font-display text-lg sm:text-xl mt-2 mb-1">{title}</h3>
      <p className="text-sm text-[hsl(var(--ink-2))] leading-relaxed">{body}</p>
      {link && (
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 mt-3 text-xs font-mono-ui tracking-[0.08em] text-[hsl(var(--gold-deep))] hover:opacity-75 transition"
        >
          {linkLabel} <ExternalLink size={11} />
        </a>
      )}
    </div>
  );
}
