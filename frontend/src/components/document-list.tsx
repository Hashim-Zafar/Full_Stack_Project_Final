import { useState } from "react";
import { request, errorText } from "../api/client";
import { useResource } from "../api/use-resource";
import type { DemoDocument } from "../types/portal";
import { Card, ErrorBox, StatusBadge } from "./ui";
import { ResourceState } from "./portal-ui";
import { date, label } from "../utils/format";
export function DocumentList({
  path,
  revision = 0,
}: {
  path: string;
  revision?: number;
}) {
  const docs = useResource<DemoDocument[]>(path),
    [error, setError] = useState("");
  async function download(id: string) {
    try {
      setError("");
      const res = await request("/provider-documents/" + id + "/download"),
        url = URL.createObjectURL(await res.blob()),
        a = document.createElement("a");
      a.href = url;
      const disposition = res.headers.get("content-disposition");
      a.download =
        disposition?.match(/filename="([^"]+)"/)?.[1] || "demo-verification";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(errorText(e));
    }
  }
  return (
    <Card key={revision}>
      <div className="row spread">
        <h2>Verification documents</h2>
        <button className="btn ghost" onClick={docs.reload}>
          Refresh
        </button>
      </div>
      <ResourceState {...docs} retry={docs.reload} />
      <ErrorBox message={error} />
      {docs.data?.map((d) => (
        <div className="line row spread wrap" key={d.id}>
          <div>
            <b>{label(d.documentType)}</b>
            <p className="muted">{date(d.createdAt)}</p>
          </div>
          <StatusBadge status={d.verificationStatus} />
          <button className="btn ghost" onClick={() => download(d.id)}>
            Download
          </button>
        </div>
      ))}
      {docs.data?.length === 0 && (
        <p className="muted">No demonstration documents submitted.</p>
      )}
    </Card>
  );
}
