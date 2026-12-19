import { useState } from "react";
import { request, errorText } from "../../api/client";
import { useResource } from "../../api/use-resource";
import { Card, ErrorBox, Loading } from "../../components/ui";
import type { Attachment } from "../../types/api";
import { uploadAttachment } from "./upload";
import { date, label } from "../../utils/format";
export function Attachments({
  id,
  closed,
  provider = false,
}: {
  id: string;
  closed: boolean;
  provider?: boolean;
}) {
  const path = "/requests/" + id + "/attachments",
    items = useResource<Attachment[]>(path);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [type, setType] = useState("BEFORE");
  async function download(a: Attachment) {
    setError("");
    try {
      const res = await request(path + "/" + a.id + "/file");
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = a.attachmentType.toLowerCase() + "-" + a.id;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(errorText(e));
    }
  }
  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      await uploadAttachment(id, file, provider ? type : "PROBLEM");
      items.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <h2>Problem and work photographs</h2>
      <ErrorBox
        message={error || items.error}
        retry={items.error ? items.reload : undefined}
      />
      {items.loading ? (
        <Loading />
      ) : items.data?.length ? (
        items.data.map((a) => (
          <div className="line row spread wrap" key={a.id}>
            <span>
              {label(a.attachmentType)} · {date(a.createdAt)}
            </span>
            <button className="btn ghost" onClick={() => download(a)}>
              Download
            </button>
          </div>
        ))
      ) : (
        <p className="muted">No attachments yet.</p>
      )}
      {!closed && provider && (
        <label>
          Photograph type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="BEFORE">Before work</option>
            <option value="AFTER">After work</option>
            <option value="PROBLEM">Problem</option>
          </select>
        </label>
      )}
      {!closed && (
        <label>
          {busy
            ? "Uploading…"
            : provider
              ? "Add work photograph"
              : "Add problem photograph"}
          <input
            type="file"
            disabled={busy}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </label>
      )}
    </Card>
  );
}
