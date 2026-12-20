import { useState } from "react";
import { Download, FileUp } from "lucide-react";
import { api, errorText } from "../../../api/client";
import { downloadFile } from "../../../api/download";
import { useResource } from "../../../hooks/use-resource";
import type { DemoDocument } from "../../../types";
import { ActionFeedback, Card, CardHead, Field, ToneBadge } from "../../../components/ui";
import { DOCUMENT_ACCEPT, DOCUMENT_TYPES, documentLabel } from "../../../constants/documents";
import { dateOnly } from "../../../utils/format";
import { fileError } from "../../../validation/application";
import { useProvider } from "../provider-context";

/** Verification status and fictional demo documents. */
export function VerificationTab() {
  const { profile } = useProvider();
  const docs = useResource<DemoDocument[]>("/providers/me/documents");
  const [type, setType] = useState("DEMO_CERTIFICATE");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function upload(file: File) {
    const problem = fileError(file);
    if (problem) return setError(problem);
    const form = new FormData();
    form.set("file", file);
    form.set("documentType", type);
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api("/providers/me/documents", "POST", form);
      setSuccess("Document uploaded for review.");
      docs.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHead title="Verification" description="Fictional documents only — never upload real IDs." action={<ToneBadge value={profile.verificationStatus} />} />
      <div className="stack">
        {profile.verificationNote && <p className="small soft-box">Manager note: {profile.verificationNote}</p>}
        {(docs.data ?? []).map((d) => (
          <div className="line" key={d.id}>
            <span>
              <b className="small">{documentLabel(d.documentType)}</b> <span className="muted tiny">· {dateOnly(d.createdAt)}</span>
            </span>
            <span className="row">
              <ToneBadge value={d.verificationStatus} />
              <button className="icon-btn" aria-label="Download document" onClick={() => downloadFile(`/provider-documents/${d.id}/download`, documentLabel(d.documentType)).catch((e) => setError(errorText(e)))}>
                <Download size={15} />
              </button>
            </span>
          </div>
        ))}
        {docs.data?.length === 0 && <p className="muted small">Documents from your application are kept with the application record.</p>}
        <div className="row wrap" style={{ alignItems: "flex-end" }}>
          <Field label="Add a document">
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {DOCUMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <label className="btn ghost">
            <FileUp size={16} /> {busy ? "Uploading…" : "Choose file"}
            <input
              type="file"
              className="sr-only"
              accept={DOCUMENT_ACCEPT}
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <ActionFeedback error={error || docs.error} success={success} />
      </div>
    </Card>
  );
}
