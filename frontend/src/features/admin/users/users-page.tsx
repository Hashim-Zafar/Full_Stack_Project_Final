import { useState } from "react";
import { Users } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import { useAction } from "../../../hooks/use-action";
import type { AccountStatus, AdminUser, Role } from "../../../types";
import { AsyncBlock, Avatar, Card, ConfirmDialog, EmptyState, PageHeader, Pager, Segmented, Tabs, ToneBadge, useToast } from "../../../components/ui";
import { dateOnly } from "../../../utils/format";
import { useAuth } from "../../auth/auth-context";

/** Customer (and provider) accounts with suspension controls. */
export function UsersPage() {
  const { user: me } = useAuth();
  const list = usePaged<AdminUser, { role?: Role; accountStatus?: AccountStatus }>("/admin/users", { role: "CUSTOMER", accountStatus: undefined }, 20);
  const toast = useToast();
  const action = useAction({ onSuccess: list.reload });
  const [target, setTarget] = useState<AdminUser | null>(null);
  const suspend = target?.accountStatus === "ACTIVE";

  return (
    <div className="stack-lg">
      <PageHeader title="Accounts" description="Suspended users are signed out of the API and cannot book or work. Their history is kept." />
      <div className="row spread wrap">
        <Tabs
          label="Role"
          value={list.filters.role ?? "ALL"}
          onChange={(v) => list.setFilter("role", v === "ALL" ? undefined : (v as Role))}
          tabs={[
            { value: "CUSTOMER", label: "Customers" },
            { value: "PROVIDER", label: "Providers" },
            { value: "ADMIN", label: "Platform managers" },
            { value: "ALL", label: "Everyone" },
          ]}
        />
        <Segmented
          label="Account status"
          value={list.filters.accountStatus ?? "ALL"}
          onChange={(v) => list.setFilter("accountStatus", v === "ALL" ? undefined : (v as AccountStatus))}
          options={[
            { value: "ALL", label: "All" },
            { value: "ACTIVE", label: "Active" },
            { value: "SUSPENDED", label: "Suspended" },
          ]}
        />
      </div>
      <Card flush>
        <AsyncBlock loading={list.loading} error={list.error} retry={list.reload} hasData={list.items.length > 0} empty={<EmptyState icon={Users} title="No accounts match" />}>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="hide-mobile">Phone</th>
                  <th className="hide-mobile">Joined</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <span className="row">
                        <Avatar name={u.name} size="sm" />
                        <span>
                          <strong>{u.name}</strong>
                          <div className="muted tiny">{u.email}</div>
                        </span>
                      </span>
                    </td>
                    <td className="hide-mobile small">{u.phone ?? "—"}</td>
                    <td className="hide-mobile small">{dateOnly(u.createdAt)}</td>
                    <td>
                      <ToneBadge value={u.accountStatus} />
                    </td>
                    <td className="nowrap" style={{ textAlign: "right" }}>
                      {u.id !== me?.id && (
                        <button className={u.accountStatus === "ACTIVE" ? "btn danger sm" : "btn ghost sm"} onClick={() => (action.clear(), setTarget(u))}>
                          {u.accountStatus === "ACTIVE" ? "Suspend" : "Reactivate"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </AsyncBlock>
      </Card>
      {target && (
        <ConfirmDialog
          title={suspend ? `Suspend ${target.name}?` : `Reactivate ${target.name}?`}
          description={suspend ? "They are blocked from signing in and acting until reactivated." : "They can sign in again."}
          danger={suspend}
          confirmLabel={suspend ? "Suspend" : "Reactivate"}
          reason={{ label: "Internal note (optional)", maxLength: 500 }}
          busy={action.busy}
          error={action.error}
          onConfirm={async (note) => {
            const ok = !!(await action.run(`/admin/users/${target.id}/status`, "PATCH", { accountStatus: suspend ? "SUSPENDED" : "ACTIVE", note: note || undefined }));
            if (ok) toast(suspend ? "Account suspended." : "Account reactivated.");
            return ok;
          }}
          onClose={() => setTarget(null)}
        />
      )}
    </div>
  );
}
