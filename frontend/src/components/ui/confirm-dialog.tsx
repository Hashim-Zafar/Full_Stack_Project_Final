import { useState } from "react";
import { Modal } from "./modal";
import { ActionFeedback } from "./feedback";
import { Field } from "./field";

/**
 * Confirmation with an optional reason box. onConfirm returns true on success
 * so the dialog closes; otherwise the error stays visible inside it.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Confirm",
  danger,
  reason,
  busy,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  reason?: { label: string; required?: boolean; minLength?: number; maxLength?: number; placeholder?: string };
  busy?: boolean;
  error?: string;
  onConfirm: (reason: string) => Promise<boolean | undefined> | void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [touched, setTouched] = useState(false);
  const min = reason?.required ? (reason.minLength ?? 1) : 0;
  const tooShort = !!reason && text.trim().length < min;
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <form
        className="stack"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          setTouched(true);
          if (tooShort) return;
          const ok = await onConfirm(text.trim());
          if (ok) onClose();
        }}
      >
        {reason && (
          <Field label={reason.label} error={touched && tooShort ? `Enter at least ${min} characters.` : undefined} hint={min > 1 ? `At least ${min} characters.` : undefined}>
            <textarea
              value={text}
              required={reason.required}
              minLength={min || undefined}
              maxLength={reason.maxLength ?? 500}
              placeholder={reason.placeholder}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
        )}
        <ActionFeedback error={error} />
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Back
          </button>
          <button className={danger ? "btn danger-solid" : "btn primary"} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
