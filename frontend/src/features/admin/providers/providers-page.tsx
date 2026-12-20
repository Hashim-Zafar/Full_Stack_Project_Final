import { useState } from "react";
import { FileText, ShieldCheck, Users } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import { useAction } from "../../../hooks/use-action";
import type { ProviderProfile, Verification } from "../../../types";
import { AsyncBlock, Badge, Card, EmptyState, PageHeader, Pager, Tabs, ToneBadge, useToast } from "../../../components/ui";
import { cityLabel } from "../../../constants/places";
import { dateOnly } from "../../../utils/format";
import { VerificationDialog } from "./verification-dialog";
import { ProviderDocumentsDialog } from "./provider-documents-dialog";

/** Existing providers and their verification status. */
export function ProvidersPage() {
  const list = usePaged<ProviderProfile, { verificationStatus?: Verification }>("/admin/providers", { verificationStatus: undefined }, 20);
  const toast = useToast();
  const action = useAction({ onSuccess: list.reload });
  const [editing, setEditing] = useState<ProviderProfile | null>(null);
  const [docs, setDocs] = useState<ProviderProfile | null>(null);

  return (
    <div className="stack-lg">
      <PageHeader title="Providers" description="Approved, suspended and pending providers. Suspension hides them from customers immediately." />
      <Tabs
        label="Verification status"
        value={list.filters.verificationStatus ?? "ALL"}
        onChange={(v) => list.setFilter("verificationStatus", v === "ALL" ? undefined : (v as Verification))}
        tabs={[
          { value: "ALL", label: "All" },
          { value: "APPROVED", label: "Approved" },
          { value: "PENDING", label: "Pending" },
          { value: "SUSPENDED", label: "Suspended" },
          { value: "REJECTED", label: "Rejected" },
        ]}
      />
      <Card flush>
        <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<EmptyState icon={ShieldCheck} title="No providers in this view" />}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>Type</th>
                  <th className="hide-mobile">City</th>
                  <th className="hide-mobile">Online</th>
                  <th>Verification</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.items.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.businessType === "TEAM" && p.businessName ? p.businessName : p.user?.name}</strong>
                      <div className="muted tiny">
                        {p.user?.email}
                        {p.user?.accountStatus === "SUSPENDED" && " · account suspended"}
                      </div>
                    </td>
                    <td>
                      {p.businessType === "TEAM" ? (
                        <Badge tone="dark" plain>
                          <Users size={11} /> Team
                        </Badge>
                      ) : (
                        <span className="small">Independent</span>
                      )}
                    </td>
                    <td className="hide-mobile">{cityLabel(p.city)}</td>
                    <td className="hide-mobile">
                      <Badge tone={p.isOnline ? "success" : "neutral"}>{p.isOnline ? "Online" : "Offline"}</Badge>
                    </td>
                    <td>
                      <ToneBadge value={p.verificationStatus} />
                      {p.createdAt && <div className="muted tiny">since {dateOnly(p.createdAt)}</div>}
                    </td>
                    <td className="nowrap">
                      <button className="btn quiet sm" onClick={() => setDocs(p)} aria-label="Documents">
                        <FileText size={14} />
                      </button>
                      <button className="btn ghost sm" onClick={() => (action.clear(), setEditing(p))}>
                        Change status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </AsyncBlock>
      </Card>
      {editing && (
        <VerificationDialog
          provider={editing}
          busy={action.busy}
          error={action.error}
          onClose={() => setEditing(null)}
          onSave={async (verificationStatus, note) => {
            const ok = !!(await action.run(`/admin/providers/${editing.id}/verification`, "PATCH", { verificationStatus, note: note || undefined }));
            if (ok) toast("Verification status updated.");
            return ok;
          }}
        />
      )}
      {docs && <ProviderDocumentsDialog providerId={docs.id} name={docs.businessName ?? docs.user?.name ?? "Provider"} onClose={() => setDocs(null)} />}
    </div>
  );
}
