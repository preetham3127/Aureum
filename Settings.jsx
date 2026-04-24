"import { Sparkles, Database, ShieldAlert, Zap } from \"lucide-react\";

export default function Settings() {
  return (
    <div data-testid=\"settings-page\">
      <div>
        <div className=\"text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]\">DESK / 04</div>
        <h1 className=\"font-display text-4xl lg:text-5xl tracking-[-0.03em] mt-1\">Settings</h1>
        <p className=\"text-[15px] text-[hsl(var(--ink-2))] max-w-2xl mt-3\">Configuration of the research desk. Designed to stay out of your way.</p>
      </div>

      <div className=\"gold-rule my-8\" />

      <div className=\"grid grid-cols-1 md:grid-cols-2 gap-5 stagger\">
        <Card icon={<Sparkles size={16} />} kicker=\"MODEL\" title=\"Claude Sonnet 4.5\" body=\"All analyses run through Anthropic's Claude Sonnet 4.5 via the Emergent Universal Key — no configuration required.\" chip=\"Connected\" tone=\"green\" testid=\"setting-model\" />
        <Card icon={<Database size={16} />} kicker=\"STORAGE\" title=\"MongoDB\" body=\"Analyses and portfolio holdings are persisted locally to your desk and survive across sessions.\" chip=\"Live\" tone=\"gold\" testid=\"setting-storage\" />
        <Card icon={<Zap size={16} />} kicker=\"SOURCES\" title=\"Bloomberg · Reuters · ET · Moneycontrol\" body=\"Claude synthesises from its public-knowledge base trained on reputable financial sources. No live market prices.\" chip=\"Synthesis\" tone=\"gold\" testid=\"setting-sources\" />
        <Card icon={<ShieldAlert size={16} />} kicker=\"DISCLAIMER\" title=\"For research only\" body=\"Output is AI-generated and not financial advice. Always verify with primary filings before acting.\" chip=\"Advisory\" tone=\"red\" testid=\"setting-disclaimer\" />
      </div>
    </div>
  );
}

function Card({ icon, kicker, title, body, chip, tone, testid }) {
  return (
    <div className=\"card-paper p-6\" data-testid={testid}>
      <div className=\"flex items-center justify-between\">
        <div className=\"text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))] flex items-center gap-2\">{icon}{kicker}</div>
        <span className={`chip ${tone}`}>{chip}</span>
      </div>
      <h3 className=\"font-display text-xl mt-2 mb-2\">{title}</h3>
      <p className=\"text-sm text-[hsl(var(--ink-2))] leading-relaxed\">{body}</p>
    </div>
  );
}
"