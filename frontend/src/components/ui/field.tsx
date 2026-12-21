import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";

/**
 * Label + control + hint/error. The label is tied to the control by id and the
 * hint/error by aria-describedby, so the accessible name is just the label.
 */
export function Field({ label, hint, error, children, className = "" }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; className?: string }) {
  const generatedId = useId();
  const id = isValidElement(children) ? (children.props as { id?: string }).id ?? generatedId : generatedId;
  const noteId = id + "-note";
  const note = error ? <span id={noteId} className="field-error">{error}</span> : hint ? <span id={noteId} className="hint">{hint}</span> : null;
  // Native controls get the id; composite children (e.g. MoneyInput) receive it as a prop.
  const control = isValidElement(children)
    ? cloneElement(children as ReactElement<Record<string, unknown>>, {
        id: (children.props as { id?: string }).id ?? id,
        "aria-describedby": note ? noteId : undefined,
        "aria-invalid": error ? true : undefined,
      })
    : children;
  return (
    <div className={["field", error && "invalid", className].filter(Boolean).join(" ")}>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {control}
      {note}
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; disabled?: boolean }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" />
      <span>{label}</span>
    </label>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Money input in rupees; the value is held in PKR minor units. */
export function MoneyInput({ value, onChange, required, placeholder, id, ...aria }: { value: number | null; onChange: (minor: number | null) => void; required?: boolean; placeholder?: string; id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) {
  return (
    <div className="input-prefix">
      <span>Rs</span>
      <input
        id={id}
        {...aria}
        type="number"
        min={0}
        max={21474836}
        step="1"
        inputMode="numeric"
        required={required}
        placeholder={placeholder}
        value={value === null ? "" : value / 100}
        onChange={(e) => onChange(e.target.value === "" ? null : Math.round(Number(e.target.value) * 100))}
      />
    </div>
  );
}
