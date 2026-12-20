import { lazy, Suspense, useState } from "react";
import { useParams } from "react-router-dom";
import { Check, Download, FileText, X } from "lucide-react";
import { errorText } from "../../../api/client";
import { downloadFile } from "../../../api/download";
import { useResource } from "../../../hooks/use-resource";
import { useAllPages } from "../../../hooks/use-all-pages";
import { useAction } from "../../../hooks/use-action";
import type { ApplicationDetail, CatalogService } from "../../../types";
import { Alert, Avatar, Card, CardHead, ConfirmDialog, ErrorAlert, PageHeader, Skeleton, ToneBadge, useToast } from "../../../components/ui";
import { HoursSummary } from "../../../components/schedule/hours-summary";
import { cityLabel } from "../../../constants/places";
import { documentLabel } from "../../../constants/documents";
import { dateTime, money, priceRange, shortId } from "../../../utils/format";

const LocationMap = lazy(() => import("../../../components/location/location-map"));

export function ApplicationDetailPage() {
  const { id = "" } = useParams();
  const path = `/admin/provider-applications/${id}`;
  const res = useResource<ApplicationDetail>(path);
  const catalog = useAllPages<CatalogService>("/admin/services");
  const toast = useToast();
  const action = useAction({ onSuccess: res.reload, onConflict: res.reload });
  const [decision, setDecision] = useState<"APPROVED" | "REJECTED" | null>(null);
  const [docError, setDocError] = useState("");
  const [showMap, setShowMap] = useState(false);
  const a = res.data;
  if (!a) return res.loading ? <Skeleton rows={4} height={120} /> : <ErrorAlert message={res.error || "Application not found."} retry={res.reload} />;
  const serviceName = (sid: string) => catalog.data.find((s) => s.id === sid)?.name ?? "Unknown service";

  return (
    <div className="stack-lg">
      <PageHeader
        back={{ to: "/admin/applications", label: "Applications" }}
        title={a.businessType === "TEAM" && a.businessName ? a.businessName : a.name}
        eyebrow={`Application ${shortId(a.id)} · submitted ${dateTime(a.createdAt)}`}
        actions={
          a.status === "PENDING" && (
            <>
              <button className="btn danger" onClick={() => (action.clear(), setDecision("REJECTED"))}>
                <X size={16} /> Reject
              </button>
              <button className="btn primary" onClick={() => (action.clear(), setDecision("APPROVED"))}>
                <Check size={16} /> Approve
              </button>
            </>
          )
        }
      />
      {a.status !== "PENDING" && (
        <Alert kind={a.status === "APPROVED" ? "success" : "error"}>
          <strong>{a.status === "APPROVED" ? "Approved" : "Rejected"}</strong>
          {a.reviewedAt && ` on ${dateTime(a.reviewedAt)}`}
          {a.decisionNote && ` — “${a.decisionNote}”`}
          {a.status === "APPROVED" && " The provider can now sign in; they start offline."}
        </Alert>
      )}
      <div className="split">
        <div className="stack">
          <Card>
            <div className="row-top">
              <Avatar name={a.name} size="lg" />
              <div className="grow stack-sm">
                <div className="row wrap">
                  <ToneBadge value={a.status} />
                  <span className="pill">{a.businessType === "TEAM" ? "Team business" : "Independent"}</span>
                </div>
                <dl className="kv">
                  <dt>Applicant</dt>
                  <dd>{a.name}</dd>
                  <dt>Email</dt>
                  <dd>{a.email}</dd>
                  <dt>Phone</dt>
                  <dd>{a.phone}</dd>
                  <dt>Experience</dt>
                  <dd>{a.experienceYears} years</dd>
                  <dt>About</dt>
                  <dd style={{ whiteSpace: "pre-line" }}>{a.description}</dd>
                </dl>
              </div>
            </div>
          </Card>
          <Card>
            <CardHead title="Services & pricing" />
            {a.services.map((s) => (
              <div className="line" key={s.serviceId}>
                <strong className="small">{serviceName(s.serviceId)}</strong>
                <span className="small num">
                  Inspection {money(s.inspectionFee)}
                  {priceRange(s.minPrice ?? null, s.maxPrice ?? null) && ` · ${priceRange(s.minPrice ?? null, s.maxPrice ?? null)}`}
                </span>
              </div>
            ))}
          </Card>
          <Card>
            <CardHead title="Working hours" description="Pakistan time" />
            <HoursSummary slots={a.workingHours} />
          </Card>
        </div>
        <aside className="stack">
          <Card>
            <CardHead title="Documents" description="Fictional demo files, stored privately." icon={<FileText size={20} />} />
            <div className="stack-sm">
              {a.documents.map((d) => (
                <div className="line" key={d.id}>
                  <span className="grow">
                    <strong className="small">{documentLabel(d.documentType)}</strong>
                    <div className="muted tiny truncate">{d.originalName}</div>
                  </span>
                  <button className="btn ghost sm" onClick={() => downloadFile(`${path}/documents/${d.id}/download`, d.originalName).catch((e) => setDocError(errorText(e)))}>
                    <Download size={14} /> Download
                  </button>
                </div>
              ))}
              <ErrorAlert message={docError} />
            </div>
          </Card>
          <Card>
            <CardHead title="Location" action={<button className="btn quiet sm" onClick={() => setShowMap(!showMap)}>{showMap ? "Hide map" : "Show map"}</button>} />
            <dl className="kv">
              <dt>Address</dt>
              <dd>{a.businessAddress}</dd>
              <dt>City</dt>
              <dd>{cityLabel(a.city)}</dd>
              <dt>Radius</dt>
              <dd>{a.serviceRadiusKm} km</dd>
            </dl>
            {showMap && (
              <Suspense fallback={<div className="map-box map-loading">Loading map…</div>}>
                <div style={{ marginTop: 12 }}>
                  <LocationMap latitude={a.latitude} longitude={a.longitude} onPick={() => undefined} />
                </div>
              </Suspense>
            )}
          </Card>
        </aside>
      </div>
      {decision && (
        <ConfirmDialog
          title={decision === "APPROVED" ? "Approve this provider?" : "Reject this application?"}
          description={decision === "APPROVED" ? "Creates the provider account, offerings and hours from this application. They can sign in immediately." : "The applicant is told the reason. They cannot sign in."}
          danger={decision === "REJECTED"}
          confirmLabel={decision === "APPROVED" ? "Approve" : "Reject"}
          reason={{ label: decision === "APPROVED" ? "Note (optional)" : "Reason for rejection", required: decision === "REJECTED", minLength: decision === "REJECTED" ? 5 : undefined, maxLength: 500 }}
          busy={action.busy}
          error={action.error}
          onConfirm={async (note) => {
            const ok = !!(await action.run(`${path}/decision`, "PATCH", { status: decision, note: note || undefined }));
            if (ok) toast(decision === "APPROVED" ? "Provider approved." : "Application rejected.");
            return ok;
          }}
          onClose={() => setDecision(null)}
        />
      )}
    </div>
  );
}
