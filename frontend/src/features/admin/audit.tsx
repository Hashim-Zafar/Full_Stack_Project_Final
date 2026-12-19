import { useState } from "react";
import { useCollection } from "../../api/use-collection";
import { Card, Pagination, Empty } from "../../components/ui";
import { PortalHeading, ResourceState } from "../../components/portal-ui";
import type { AuditLog, AdminUser } from "../../types/portal";
import { date, label } from "../../utils/format";
export function AuditPage() {
  const logs = useCollection<AuditLog>("/admin/audit-logs"),
    users = useCollection<AdminUser>("/admin/users"),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const actor = (id: string | null) =>
    users.data.find((u) => u.id === id)?.name || id || "System";
  const rows = logs.data.filter((l) =>
    [l.action, l.entityType, l.entityId, actor(l.actorId)].some((x) =>
      x?.toLowerCase().includes(search.toLowerCase()),
    ),
  );
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="Audit logs"
        description="Recorded administrative actions and provider configuration changes."
        action={
          <button className="btn ghost" onClick={logs.reload}>
            Refresh
          </button>
        }
      />
      <label>
        Filter logs
        <input
          placeholder="Action, actor or entity"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </label>
      <ResourceState {...logs} retry={logs.reload} />
      {!logs.loading &&
        !logs.error &&
        (!rows.length ? (
          <Empty title="No matching audit records" />
        ) : (
          <>
            <Card>
              <div className="table-scroll">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th>Action</th>
                      <th>Actor</th>
                      <th>Entity</th>
                      <th>Timestamp</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice((page - 1) * 15, page * 15).map((l) => (
                      <tr key={l.id}>
                        <td>{label(l.action)}</td>
                        <td>{actor(l.actorId)}</td>
                        <td>
                          {l.entityType}
                          <br />
                          <small>{l.entityId?.slice(0, 8)}</small>
                        </td>
                        <td>{date(l.createdAt)}</td>
                        <td>
                          {l.details ? (
                            <details>
                              <summary>View</summary>
                              <pre className="audit-json">
                                {JSON.stringify(l.details, null, 2)}
                              </pre>
                            </details>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Pagination
              page={page}
              total={rows.length}
              limit={15}
              onPage={setPage}
            />
          </>
        ))}
    </main>
  );
}
