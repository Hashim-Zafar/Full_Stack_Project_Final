import { useState } from "react";
import { Download, ImagePlus } from "lucide-react";
import { errorText } from "../../api/client";
import { downloadFile } from "../../api/download";
import { useResource } from "../../hooks/use-resource";
import type { Attachment } from "../../types";
import { AsyncBlock, Card, CardHead, ErrorAlert } from "../../components/ui";
import { PHOTO_ACCEPT } from "../../constants/documents";
import { dateTime, label } from "../../utils/format";
import { uploadAttachment } from "./attachments-api";

const KINDS = [
  { value: "BEFORE", label: "Before work" },
  { value: "AFTER", label: "After work" },
  { value: "PROBLEM", label: "Problem" },
] as const;

/** Problem photos (customer) and before/after evidence (provider). Files download through the API. */
export function AttachmentsPanel({ requestId, canUpload, provider }: { requestId: string; canUpload: boolean; provider: boolean }) {
  const path = `/requests/${requestId}/attachments`;
  const list = useResource<Attachment[]>(path);
  const [kind, setKind] = useState<"BEFORE" | "AFTER" | "PROBLEM">(provider ? "BEFORE" : "PROBLEM");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      await uploadAttachment(requestId, file, kind);
      list.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHead
        title="Photos"
        description={provider ? "Upload before and after evidence." : "Problem photos you shared."}
        action={
          canUpload && (
            <div className="row">
              {provider && (
                <select className="input" style={{ minHeight: 34, padding: "4px 10px" }} aria-label="Photo type" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
                  {KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              )}
              <label className={"btn ghost sm" + (busy ? " disabled" : "")}>
                <ImagePlus size={15} /> {busy ? "Uploading…" : "Upload"}
                <input
                  type="file"
                  className="sr-only"
                  accept={PHOTO_ACCEPT}
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void upload(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          )
        }
      />
      <ErrorAlert message={error} />
      <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={!!list.data?.length} rows={1} empty={<p className="muted small">No photos yet.</p>}>
        <div className="stack-sm">
          {list.data?.map((a) => (
            <div className="line" key={a.id}>
              <span>
                <b>{label(a.attachmentType)}</b> <span className="muted small">· {dateTime(a.createdAt)}</span>
              </span>
              <button
                className="btn quiet sm"
                onClick={() => downloadFile(`${path}/${a.id}/file`, `${a.attachmentType.toLowerCase()}-${a.id.slice(0, 8)}`).catch((e) => setError(errorText(e)))}
              >
                <Download size={14} /> Download
              </button>
            </div>
          ))}
        </div>
      </AsyncBlock>
    </Card>
  );
}
