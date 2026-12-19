import { useState } from "react";
import { useResource } from "../../api/use-resource";
import { useMutation } from "../../api/use-mutation";
import { Card, Pagination, StatusBadge, Empty } from "../../components/ui";
import {
  Feedback,
  PortalHeading,
  ResourceState,
} from "../../components/portal-ui";
import { DocumentList } from "../../components/document-list";
import type { Page } from "../../types/api";
import type { ProviderProfile, Verification } from "../../types/portal";
import { label } from "../../utils/format";
function ReviewProvider({
  p,
  refresh,
}: {
  p: ProviderProfile;
  refresh: () => void;
}) {
  const [status, setStatus] = useState<Verification>("APPROVED"),
    [note, setNote] = useState("");
  const m = useMutation(refresh);
  return (
    <div className="stack">
      <Card>
        <h2>{p.user?.name || "Provider"}</h2>
        <StatusBadge status={p.verificationStatus} />
        <p>{p.description || "No description"}</p>
        <p>
          {p.city ? label(p.city) : "Location missing"} · {p.experienceYears}{" "}
          years experience · {p.serviceRadiusKm} km radius
        </p>
        <p className="muted">
          {p.user?.email} · {p.user?.phone || "No phone"}
        </p>
        {p.verificationNote && <p>Previous note: {p.verificationNote}</p>}
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirm("Apply this verification decision?"))
              void m.run(
                "/admin/providers/" + p.id + "/verification",
                "PATCH",
                { verificationStatus: status, note: note.trim() || undefined },
              );
          }}
        >
          <label>
            Decision
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Verification)}
            >
              {["APPROVED", "REJECTED", "SUSPENDED", "PENDING"].map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Review notes
            <textarea
              required={status === "REJECTED" || status === "SUSPENDED"}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          <Feedback {...m} />
          <button className="btn lime" disabled={m.busy}>
            Save verification decision
          </button>
        </form>
      </Card>
      <DocumentList path={"/admin/providers/" + p.id + "/documents"} />
    </div>
  );
}
export function VerificationPage() {
  const [filter, setFilter] = useState("PENDING"),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState<string | null>(null);
  const list = useResource<Page<ProviderProfile>>(
    "/admin/providers?page=" +
      page +
      (filter ? "&verificationStatus=" + filter : ""),
  );
  const p = list.data?.items.find((p) => p.id === selected);
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="Provider verification"
        description="Review fictional documents before approving a provider."
      />
      <label>
        Verification status
        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
            setSelected(null);
          }}
        >
          <option value="">All providers</option>
          {["PENDING", "APPROVED", "REJECTED", "SUSPENDED"].map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </label>
      <ResourceState {...list} retry={list.reload} />
      <div className="grid2 align-start">
        <Card>
          <h2>Applications</h2>
          {list.data?.items.map((p) => (
            <div className="line row spread wrap" key={p.id}>
              <div>
                <b>{p.user?.name}</b>
                <p className="muted">{p.city || "Location missing"}</p>
                <StatusBadge status={p.verificationStatus} />
              </div>
              <button className="btn ghost" onClick={() => setSelected(p.id)}>
                Review
              </button>
            </div>
          ))}
          {list.data?.items.length === 0 && (
            <p className="muted">No applications in this category.</p>
          )}
          {list.data && (
            <Pagination
              page={page}
              limit={list.data.limit}
              total={list.data.total}
              onPage={(n) => {
                setPage(n);
                setSelected(null);
              }}
            />
          )}
        </Card>
        {p ? (
          <ReviewProvider key={p.id} p={p} refresh={list.reload} />
        ) : (
          <Empty title="Select an application">
            Inspect the profile and submitted documents before making a
            decision.
          </Empty>
        )}
      </div>
    </main>
  );
}
