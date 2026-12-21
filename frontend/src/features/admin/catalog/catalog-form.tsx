import { useState } from "react";
import type { Category } from "../../../types";
import { ActionFeedback, Field, Modal } from "../../../components/ui";
import { focusFirstInvalid, required } from "../../../validation/common";

type Values = { name: string; description: string; categoryId?: string };

/** Create or rename a category or a service. */
export function CatalogForm({ kind, initial, categories, busy, error, onSubmit, onClose }: { kind: "category" | "service"; initial?: Values; categories: Category[]; busy: boolean; error: string; onSubmit: (v: Values) => Promise<boolean>; onClose: () => void }) {
  const [v, setV] = useState<Values>(initial ?? { name: "", description: "", categoryId: categories[0]?.id });
  const [local, setLocal] = useState("");
  const [touched, setTouched] = useState(false);
  const nameError = required(v.name, "Name", 2, 100);
  const categoryError = kind === "service" && !v.categoryId ? "Choose a category." : null;
  return (
    <Modal title={`${initial ? "Edit" : "New"} ${kind}`} onClose={onClose}>
      <form
        className="stack"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setTouched(true);
          const problem = nameError || categoryError;
          if (problem) { setLocal(problem); return focusFirstInvalid(e.currentTarget as HTMLFormElement); }
          setLocal("");
          if (await onSubmit({ ...v, name: v.name.trim(), description: v.description.trim() })) onClose();
        }}
      >
        <Field label="Name" error={touched ? nameError ?? undefined : undefined}>
          <input maxLength={100} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </Field>
        {kind === "service" && (
          <Field label="Category" error={touched ? categoryError ?? undefined : undefined}>
            <select value={v.categoryId} onChange={(e) => setV({ ...v, categoryId: e.target.value })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.isActive ? "" : " (disabled)"}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Description (optional)">
          <textarea maxLength={1000} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </Field>
        <ActionFeedback error={local || error} />
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
