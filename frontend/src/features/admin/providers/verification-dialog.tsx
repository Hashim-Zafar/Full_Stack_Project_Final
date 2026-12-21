import { useState } from "react";
import type { ProviderProfile, Verification } from "../../../types";
import { ActionFeedback, Field, Modal } from "../../../components/ui";

const OPTIONS: { value: Verification; label: string; hint: string }[] = [
  { value: "APPROVED", label: "Approved", hint: "Can sign in, go online and be booked." },
  { value: "SUSPENDED", label: "Suspended", hint: "Hidden from customers and cannot go online." },
  { value: "REJECTED", label: "Rejected", hint: "Verification refused." },
  { value: "PENDING", label: "Pending", hint: "Awaiting review." },
];

export function VerificationDialog({ provider, busy, error, onSave, onClose }: { provider: ProviderProfile; busy: boolean; error: string; onSave: (status: Verification, note: string) => Promise<boolean>; onClose: () => void }) {
  const [status, setStatus] = useState<Verification>(provider.verificationStatus);
  const [note, setNote] = useState(provider.verificationNote ?? "");
  const [touched, setTouched] = useState(false);
  const reasonRequired = status === "REJECTED" || status === "SUSPENDED";
  const noteError = reasonRequired && !note.trim() ? "Enter a reason for rejection or suspension." : undefined;
  return (
    <Modal title="Change verification status" description={provider.businessName ?? provider.user?.name} onClose={onClose}>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          setTouched(true);
          if (noteError) return;
          if (await onSave(status, note.trim())) onClose();
        }}
      >
        <div className="pick-list">
          {OPTIONS.map((o) => (
            <label key={o.value} className={"pick" + (status === o.value ? " on" : "")}>
              <input type="radio" name="status" checked={status === o.value} onChange={() => setStatus(o.value)} />
              <div className="grow">
                <strong className="small">{o.label}</strong>
                <div className="muted tiny">{o.hint}</div>
              </div>
            </label>
          ))}
        </div>
        <Field label={reasonRequired ? "Reason (required)" : "Note to the provider (optional)"} error={touched ? noteError : undefined}>
          <textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <ActionFeedback error={error} />
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy || status === provider.verificationStatus}>
            {busy ? "Saving…" : "Save status"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
