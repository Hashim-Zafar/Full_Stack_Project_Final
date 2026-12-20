import { Fragment, useState } from "react";
import { ScrollText } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import type { AuditLog } from "../../../types";
import { AsyncBlock, Card, EmptyState, PageHeader, Pager } from "../../../components/ui";
import { dateTime, label } from "../../../utils/format";

/** Append-only administrative and business audit trail (newest first). */
export function AuditPage() {
  const list = usePaged<AuditLog, Record<string, never>>("/admin/audit-logs", {}, 30);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="stack-lg">
      <PageHeader title="Audit log" description="Who changed what and when: approvals, suspensions, catalog edits, staff and assignment changes." />
      <Card flush>
        <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<EmptyState icon={ScrollText} title="No audit entries yet" />}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Action</th>
                  <th className="hide-mobile">Entity</th>
                  <th className="hide-mobile">Actor</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.items.map((a) => (
                  <Fragment key={a.id}>
                    <tr>
                      <td className="small nowrap">{dateTime(a.createdAt)}</td>
                      <td>
                        <strong className="small">{label(a.action)}</strong>
                      </td>
                      <td className="hide-mobile small">
                        {a.entityType} <span className="muted mono tiny">{a.entityId?.slice(0, 8)}</span>
                      </td>
                      <td className="hide-mobile mono tiny">{a.actorId?.slice(0, 8) ?? "system"}</td>
                      <td style={{ textAlign: "right" }}>
                        {a.details && Object.keys(a.details).length > 0 && (
                          <button className="btn quiet sm" onClick={() => setOpen(open === a.id ? null : a.id)}>
                            {open === a.id ? "Hide" : "Details"}
                          </button>
                        )}
                      </td>
                    </tr>
                    {open === a.id && (
                      <tr>
                        <td colSpan={5}>
                          <pre className="audit-json">{JSON.stringify(a.details, null, 2)}</pre>
                        </td>
                      </tr>
                    )}
                  </Fragment>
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
