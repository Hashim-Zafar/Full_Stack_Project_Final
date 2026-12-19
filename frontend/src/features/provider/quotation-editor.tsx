import { useState } from "react";
import { Card } from "../../components/ui";
import { money } from "../../utils/format";
import { Plus, Trash2 } from "lucide-react";
export function QuotationEditor({
  submit,
  busy,
  revision,
}: {
  submit: (body: unknown) => Promise<boolean>;
  busy: boolean;
  revision: boolean;
}) {
  const [items, setItems] = useState([
      { description: "", quantity: 1, price: "" },
    ]),
    [note, setNote] = useState("");
  const total = items.reduce(
    (s, i) => s + i.quantity * Math.round(Number(i.price) * 100),
    0,
  );
  return (
    <Card>
      <h2>{revision ? "Create revised quotation" : "Create quotation"}</h2>
      <p className="muted">
        Prices in PKR. The customer must approve before work proceeds.
      </p>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await submit({
              items: items.map((i) => ({
                description: i.description.trim(),
                quantity: i.quantity,
                unitPrice: Math.round(Number(i.price) * 100),
              })),
              note: note.trim() || undefined,
            })
          ) {
            setItems([{ description: "", quantity: 1, price: "" }]);
            setNote("");
          }
        }}
      >
        {items.map((i, index) => (
          <div className="quote-line" key={index}>
            <label>
              Item description
              <input
                required
                minLength={2}
                maxLength={200}
                value={i.description}
                onChange={(e) =>
                  setItems(
                    items.map((x, n) =>
                      n === index ? { ...x, description: e.target.value } : x,
                    ),
                  )
                }
              />
            </label>
            <label>
              Quantity
              <input
                type="number"
                min={1}
                max={1000}
                required
                value={i.quantity}
                onChange={(e) =>
                  setItems(
                    items.map((x, n) =>
                      n === index
                        ? { ...x, quantity: Number(e.target.value) }
                        : x,
                    ),
                  )
                }
              />
            </label>
            <label>
              Unit price (PKR)
              <input
                type="number"
                min={0}
                max={1000000}
                step=".01"
                required
                value={i.price}
                onChange={(e) =>
                  setItems(
                    items.map((x, n) =>
                      n === index ? { ...x, price: e.target.value } : x,
                    ),
                  )
                }
              />
            </label>
            <button
              type="button"
              className="btn danger"
              disabled={items.length === 1}
              aria-label="Remove item"
              onClick={() => setItems(items.filter((_, n) => n !== index))}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn ghost"
          disabled={items.length >= 50}
          onClick={() =>
            setItems([...items, { description: "", quantity: 1, price: "" }])
          }
        >
          <Plus size={16} /> Add item
        </button>
        <label>
          Notes (optional)
          <textarea
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <div className="soft row spread">
          <b>Quotation total</b>
          <strong>{money(total)}</strong>
        </div>
        <button className="btn lime" disabled={busy || total > 2147483647}>
          Submit quotation
        </button>
      </form>
    </Card>
  );
}
