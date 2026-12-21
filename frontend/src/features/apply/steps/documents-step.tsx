import { FileCheck2, FileUp, X } from "lucide-react";
import { Alert } from "../../../components/ui";
import { DOCUMENT_ACCEPT, DOCUMENT_TYPES } from "../../../constants/documents";
import { err, type StepProps } from "./step-props";

export function DocumentsStep({ draft, set, errors }: StepProps) {
  return (
    <div className="stack">
      <Alert kind="warn">Upload fictional documents only. Never upload a real ID card or certificate. PDF, JPEG or PNG, up to 5 MB each.</Alert>
      {DOCUMENT_TYPES.map((t) => {
        const file = draft.documents[t.value];
        return (
          <div key={t.value} className="stack-sm">
            <div className={"file-drop" + (file ? " filled" : "") + (err(errors, t.value) ? " invalid invalid-group" : "")}>
              <span className="choice-icon" style={{ width: 38, height: 38, borderRadius: 12, display: "grid", placeItems: "center", background: file ? "var(--lime)" : "var(--paper)" }}>
                {file ? <FileCheck2 size={18} /> : <FileUp size={18} />}
              </span>
              <div className="grow">
                <strong className="small">{t.label}</strong>
                <div className="muted tiny truncate">{file ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB` : t.hint}</div>
              </div>
              {file ? (
                <button type="button" className="btn ghost sm" onClick={() => set({ documents: { ...draft.documents, [t.value]: undefined } })}>
                  <X size={14} /> Remove
                </button>
              ) : (
                <label className="btn ghost sm">
                  Choose file
                  <input
                    type="file"
                    className="sr-only"
                    accept={DOCUMENT_ACCEPT}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) set({ documents: { ...draft.documents, [t.value]: f } });
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
            {err(errors, t.value) && <span className="field-error">{errors[t.value]}</span>}
          </div>
        );
      })}
      <label className={"check" + (err(errors, "fictional") ? " invalid-group" : "")}>
        <input type="checkbox" aria-invalid={!!err(errors, "fictional")} checked={draft.fictionalConfirmed} onChange={(e) => set({ fictionalConfirmed: e.target.checked })} />
        <span>I confirm these are fictional demonstration documents and contain no real personal data.</span>
      </label>
      {err(errors, "fictional") && <span className="field-error">{errors.fictional}</span>}
    </div>
  );
}
