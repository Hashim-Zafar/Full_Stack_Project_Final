import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ActionFeedback, Card, CardHead, Field, MoneyInput } from "../../components/ui";
import { money } from "../../utils/format";

type Line = { description: string; quantity: number; unitPrice: number | null };
const blank = (): Line => ({ description: "", quantity: 1, unitPrice: null });

/** Provider quotation form. Amounts are entered in rupees and sent as minor units. */
export function QuotationEditor({ revision, busy, error, submit }: { revision: boolean; busy: boolean; error: string; submit: (body: unknown) => Promise<boolean> }) {
  const [lines, setLines] = useState<Line[]>([blank()]);
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const total = lines.reduce((s, l) => s + l.quantity * (l.unitPrice ?? 0), 0);
  const patch = (i: number, p: Partial<Line>) => setLines(lines.map((l, n) => (n === i ? { ...l, ...p } : l)));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const bad = lines.find((l) => l.description.trim().length < 2 || l.quantity < 1 || l.unitPrice === null);
    if (bad) return setLocalError("Each item needs a description (2+ characters), a quantity and a price.");
    if (total > 2147483647) return setLocalError("The total is too large.");
    setLocalError("");
    const ok = await submit({ items: lines.map((l) => ({ description: l.description.trim(), quantity: l.quantity, unitPrice: l.unitPrice })), note: note.trim() || undefined });
    if (ok) {
      setLines([blank()]);
      setNote("");
    }
  }

  return (
    <Card>
      <CardHead title={revision ? "Send a revised quotation" : "Send a quotation"} description="The customer must approve it before work continues." />
      <form className="stack" onSubmit={onSubmit} noValidate>
        {lines.map((l, i) => (
          <div className="quote-line" key={i}>
            <Field label="Item">
              <input maxLength={200} value={l.description} placeholder="e.g. Replace tap cartridge" onChange={(e) => patch(i, { description: e.target.value })} />
            </Field>
            <Field label="Qty">
              <input type="number" min={1} max={1000} value={l.quantity} onChange={(e) => patch(i, { quantity: Math.max(1, e.target.valueAsNumber || 1) })} />
            </Field>
            <Field label="Unit price">
              <MoneyInput value={l.unitPrice} onChange={(v) => patch(i, { unitPrice: v })} />
            </Field>
            <button type="button" className="icon-btn" aria-label="Remove item" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, n) => n !== i))}>
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button type="button" className="btn ghost sm" style={{ alignSelf: "flex-start" }} disabled={lines.length >= 50} onClick={() => setLines([...lines, blank()])}>
          <Plus size={14} /> Add item
        </button>
        <Field label="Note for the customer (optional)">
          <textarea maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="row spread quote-total">
          <span>Total</span>
          <strong className="num">{money(total)}</strong>
        </div>
        <ActionFeedback error={localError || error} />
        <button className="btn primary" disabled={busy}>
          {busy ? "Sending…" : "Send quotation"}
        </button>
      </form>
    </Card>
  );
}
