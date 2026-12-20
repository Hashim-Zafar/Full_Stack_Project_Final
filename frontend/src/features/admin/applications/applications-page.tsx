import { useNavigate } from "react-router-dom";
import { FileCheck2, Users, User } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import { useAllPages } from "../../../hooks/use-all-pages";
import type { ApplicationStatus, ApplicationSummary, CatalogService } from "../../../types";
import { AsyncBlock, Avatar, Card, EmptyState, PageHeader, Pager, Tabs, ToneBadge } from "../../../components/ui";
import { cityLabel } from "../../../constants/places";
import { dateTime } from "../../../utils/format";

export function ApplicationsPage() {
  const navigate = useNavigate();
  const list = usePaged<ApplicationSummary, { status?: ApplicationStatus }>("/admin/provider-applications", { status: "PENDING" }, 20);
  const catalog = useAllPages<CatalogService>("/admin/services");
  const serviceName = (id: string) => catalog.data.find((s) => s.id === id)?.name ?? "Service";

  return (
    <div className="stack-lg">
      <PageHeader title="Provider applications" description="Review new providers before they can sign in. Decisions are audited and the applicant is emailed (when email is enabled)." />
      <Tabs
        label="Application status"
        value={list.filters.status ?? "ALL"}
        onChange={(v) => list.setFilter("status", v === "ALL" ? undefined : (v as ApplicationStatus))}
        tabs={[
          { value: "PENDING", label: "Pending" },
          { value: "APPROVED", label: "Approved" },
          { value: "REJECTED", label: "Rejected" },
          { value: "ALL", label: "All" },
        ]}
      />
      <Card flush>
        <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<EmptyState icon={FileCheck2} title="No applications here">New applications from the public “Apply as a provider” form appear in Pending.</EmptyState>}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Business</th>
                  <th className="hide-mobile">Services</th>
                  <th className="hide-mobile">City</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((a) => (
                  <tr key={a.id} className="clickable" onClick={() => navigate(`/admin/applications/${a.id}`)}>
                    <td>
                      <span className="row">
                        <Avatar name={a.name} size="sm" />
                        <span>
                          <strong>{a.name}</strong>
                          <div className="muted tiny">{a.email}</div>
                        </span>
                      </span>
                    </td>
                    <td>
                      <span className="row" style={{ gap: 6 }}>
                        {a.businessType === "TEAM" ? <Users size={14} /> : <User size={14} />}
                        {a.businessType === "TEAM" ? a.businessName : "Independent"}
                      </span>
                    </td>
                    <td className="hide-mobile small">{a.services.map((s) => serviceName(s.serviceId)).join(", ")}</td>
                    <td className="hide-mobile">{cityLabel(a.city)}</td>
                    <td className="nowrap small">{dateTime(a.createdAt)}</td>
                    <td>
                      <ToneBadge value={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </AsyncBlock>
      </Card>
    </div>
  );
}
