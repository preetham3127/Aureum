"import { useEffect, useState } from \"react\";
import { Plus, Trash2, Sparkles, Briefcase } from \"lucide-react\";
import { toast } from \"sonner\";
import { listHoldings, addHolding, deleteHolding, evaluatePortfolio } from \"@/lib/api\";

export default function Portfolio() {
  const [holdings, setHoldings] = useState([]);
  const [form, setForm] = useState({ ticker: \"\", name: \"\", quantity: \"\", avg_price: \"\" });
  const [query, setQuery] = useState(\"\");
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState(null);

  async function refresh() {
    try { setHoldings(await listHoldings()); } catch { /* noop */ }
  }
  useEffect(() => { refresh(); }, []);

  const total = holdings.reduce((a, h) => a + h.quantity * h.avg_price, 0);

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.ticker || !form.name || !form.quantity || !form.avg_price) return;
    try {
      await addHolding({
        ticker: form.ticker.toUpperCase(),
        name: form.name,
        quantity: parseFloat(form.quantity),
        avg_price: parseFloat(form.avg_price),
      });
      setForm({ ticker: \"\", name: \"\", quantity: \"\", avg_price: \"\" });
      toast.success(\"Holding added\");
      refresh();
    } catch (e) { toast.error(\"Failed to add\"); }
  }

  async function handleDelete(id) {
    await deleteHolding(id);
    refresh();
  }

  async function handleEvaluate(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setEvaluating(true);
    setEvalResult(null);
    try {
      const res = await evaluatePortfolio(query);
      setEvalResult(res);
    } catch (err) {
      toast.error(\"Evaluation failed\");
    } finally { setEvaluating(false); }
  }

  return (
    <div data-testid=\"portfolio-page\">
      <div>
        <div className=\"text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]\">YOUR DESK / 03</div>
        <h1 className=\"font-display text-4xl lg:text-5xl tracking-[-0.03em] mt-1\">Portfolio context</h1>
        <p className=\"text-[15px] text-[hsl(var(--ink-2))] max-w-2xl mt-3\">Add your current holdings — then ask the desk whether any stock belongs in your book.</p>
      </div>

      <div className=\"gold-rule my-8\" />

      <div className=\"grid grid-cols-1 lg:grid-cols-5 gap-6\">
        {/* Holdings column */}
        <div className=\"lg:col-span-3 space-y-6\">
          <div className=\"card-paper p-6\" data-testid=\"holdings-card\">
            <div className=\"flex items-center justify-between mb-4\">
              <div className=\"flex items-center gap-2\">
                <Briefcase size={16} className=\"text-[hsl(var(--gold-deep))]\" />
                <h2 className=\"font-display text-xl\">Current holdings</h2>
              </div>
              <div className=\"font-mono-ui text-xs tracking-[0.14em] text-[hsl(var(--ink-3))]\" data-testid=\"holdings-total\">
                INVESTED · {total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>

            {holdings.length === 0 ? (
              <div className=\"hairline rounded-md p-8 text-center text-sm text-[hsl(var(--ink-3))]\" data-testid=\"holdings-empty\">No holdings added yet.</div>
            ) : (
              <div className=\"overflow-hidden hairline rounded-md\">
                <table className=\"w-full text-sm\" data-testid=\"holdings-table\">
                  <thead className=\"bg-[hsl(var(--paper-2))] text-[10px] font-mono-ui tracking-[0.14em] text-[hsl(var(--ink-3))] uppercase\">
                    <tr>
                      <th className=\"text-left px-4 py-2.5\">Ticker</th>
                      <th className=\"text-left px-4 py-2.5\">Name</th>
                      <th className=\"text-right px-4 py-2.5\">Qty</th>
                      <th className=\"text-right px-4 py-2.5\">Avg</th>
                      <th className=\"text-right px-4 py-2.5\">Value</th>
                      <th className=\"px-4 py-2.5\" />
                    </tr>
                  </thead>
                  <tbody>
                    {holdings.map((h) => (
                      <tr key={h.id} className=\"hairline-t hover:bg-[hsl(var(--gold-wash)/0.45)] transition-colors\" data-testid={`holding-${h.id}`}>
                        <td className=\"px-4 py-3 font-mono-ui text-xs tracking-[0.08em]\">{h.ticker}</td>
                        <td className=\"px-4 py-3\">{h.name}</td>
                        <td className=\"px-4 py-3 text-right tabular-nums\">{h.quantity}</td>
                        <td className=\"px-4 py-3 text-right tabular-nums\">{h.avg_price}</td>
                        <td className=\"px-4 py-3 text-right tabular-nums font-medium\">{(h.quantity * h.avg_price).toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                        <td className=\"px-4 py-3 text-right\">
                          <button onClick={() => handleDelete(h.id)} className=\"text-[hsl(var(--ink-3))] hover:text-[hsl(var(--red))]\" data-testid={`delete-holding-${h.id}`}>
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Add form */}
          <form onSubmit={handleAdd} className=\"card-paper p-6\" data-testid=\"add-holding-form\">
            <div className=\"flex items-center gap-2 mb-4\">
              <Plus size={16} className=\"text-[hsl(var(--gold-deep))]\" />
              <h3 className=\"font-display text-lg\">Add holding</h3>
            </div>
            <div className=\"grid grid-cols-2 lg:grid-cols-4 gap-3\">
              <Input placeholder=\"Ticker (e.g. RELIANCE)\" value={form.ticker} onChange={(v) => setForm({ ...form, ticker: v })} testid=\"input-ticker\" />
              <Input placeholder=\"Company name\" value={form.name} onChange={(v) => setForm({ ...form, name: v })} testid=\"input-name\" />
              <Input placeholder=\"Quantity\" type=\"number\" value={form.quantity} onChange={(v) => setForm({ ...form, quantity: v })} testid=\"input-qty\" />
              <Input placeholder=\"Avg price\" type=\"number\" value={form.avg_price} onChange={(v) => setForm({ ...form, avg_price: v })} testid=\"input-avg\" />
            </div>
            <div className=\"mt-4 flex justify-end\">
              <button type=\"submit\" className=\"btn-gold rounded-md px-4 py-2 text-sm inline-flex items-center gap-2\" data-testid=\"submit-holding\">
                <Plus size={14} /> Add to desk
              </button>
            </div>
          </form>
        </div>

        {/* Evaluate column */}
        <div className=\"lg:col-span-2 space-y-6\">
          <form onSubmit={handleEvaluate} className=\"card-paper p-6\" data-testid=\"evaluate-form\">
            <div className=\"flex items-center gap-2 mb-2\">
              <Sparkles size={16} className=\"text-[hsl(var(--gold-deep))]\" />
              <h3 className=\"font-display text-lg\">Should I hold this?</h3>
            </div>
            <p className=\"text-xs text-[hsl(var(--ink-3))] mb-4\">Evaluate any stock against your current book.</p>
            <Input placeholder=\"e.g. ICICI Bank, TCS, MSFT\" value={query} onChange={setQuery} testid=\"evaluate-input\" />
            <button disabled={evaluating || !query.trim()} className=\"btn-gold w-full rounded-md px-4 py-2.5 text-sm mt-3\" data-testid=\"evaluate-submit\">
              {evaluating ? \"Evaluating…\" : \"Evaluate against portfolio\"}
            </button>
          </form>

          {evalResult && <EvaluationCard data={evalResult.evaluation} />}
        </div>
      </div>
    </div>
  );
}

function Input({ value, onChange, placeholder, type = \"text\", testid }) {
  return (
    <input
      value={value}
      type={type}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      data-testid={testid}
      className=\"w-full bg-white hairline rounded-md px-3 py-2.5 text-sm outline-none focus:border-[hsl(var(--gold))] focus:ring-2 focus:ring-[hsl(var(--gold)/0.25)] transition\"
    />
  );
}

function EvaluationCard({ data }) {
  if (!data) return null;
  const rec = (data.recommendation || \"HOLD\").toUpperCase();
  const tone = rec === \"ADD\" || rec === \"INCREASE\" ? \"green\" : rec === \"AVOID\" || rec === \"TRIM\" ? \"red\" : \"gold\";
  return (
    <div className=\"card-paper p-6 rise-in\" data-testid=\"evaluation-card\">
      <div className=\"flex items-center justify-between mb-3\">
        <span className={`chip ${tone}`} data-testid=\"eval-recommendation\">{rec}</span>
        {data.is_held !== undefined && (
          <span className=\"chip\" data-testid=\"eval-held\">{data.is_held ? \"Already held\" : \"Not held\"}</span>
        )}
      </div>
      <h4 className=\"font-display text-xl leading-tight mb-3\" data-testid=\"eval-headline\">{data.headline}</h4>
      <ul className=\"space-y-2 mb-4\">
        {(data.impact || []).map((t, i) => (
          <li key={i} className=\"flex gap-3 text-sm text-[hsl(var(--ink-2))]\">
            <span className=\"mt-[7px] inline-block h-[5px] w-[5px] rounded-full shrink-0\" style={{ background: \"hsl(var(--gold))\" }} />
            <span>{t}</span>
          </li>
        ))}
      </ul>
      <div className=\"hairline-t pt-3 mt-3\">
        <div className=\"text-[10px] font-mono-ui tracking-[0.22em] text-[hsl(var(--ink-3))]\">SIZING</div>
        <div className=\"font-display text-lg\" data-testid=\"eval-sizing\">{data.position_sizing_pct || \"—\"}</div>
      </div>
      <p className=\"text-sm text-[hsl(var(--ink-2))] mt-3 leading-relaxed\" data-testid=\"eval-reasoning\">{data.reasoning}</p>
    </div>
  );
}
"