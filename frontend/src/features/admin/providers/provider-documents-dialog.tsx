import { useState } from "react";
import { Download } from "lucide-react";
import { errorText } from "../../../api/client";
import { downloadFile } from "../../../api/download";
import { useResource } from "../../../hooks/use-resource";
import type { DemoDocument } from "../../../types";
import { AsyncBlock, ErrorAlert, Modal, ToneBadge } from "../../../components/ui";
import { documentLabel } from "../../../constants/documents";
import { dateOnly } from "../../../utils/format";

export function ProviderDocumentsDialog({ providerId, name, onClose }: { providerId: string; name: string; onClose: () => void }) {
  const docs = useResource<DemoDocument[]>(`/admin/providers/${providerId}/documents`);
  const [error, setError] = useState("");
  return (
    <Modal title={`Documents · ${name}`} description="Verification documents uploaded from the provider workspace. Application documents are on the application record." onClose={onClose}>
      <AsyncBlock loading={docs.loading} error={docs.error} retry={docs.reload} hasData={!!docs.data?.length} empty={<p className="muted small">No workspace documents uploaded.</p>}>
        <div className="stack-sm">
          {docs.data?.map((d) => (
            <div className="line" key={d.id}>
              <span>
                <strong className="small">{documentLabel(d.documentType)}</strong> <span className="muted tiny">· {dateOnly(d.createdAt)}</span>
              </span>
              <span className="row">
                <ToneBadge value={d.verificationStatus} />
                <button className="icon-btn" aria-label="Download" onClick={() => downloadFile(`/provider-documents/${d.id}/download`, documentLabel(d.documentType)).catch((e) => setError(errorText(e)))}>
                  <Download size={15} />
                </button>
              </span>
            </div>
          ))}
        </div>
      </AsyncBlock>
      <ErrorAlert message={error} />
    </Modal>
  );
}
