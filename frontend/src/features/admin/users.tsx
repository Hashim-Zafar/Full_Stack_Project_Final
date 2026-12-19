import { useState } from "react";
import { useCollection } from "../../api/use-collection";
import { useMutation } from "../../api/use-mutation";
import { Card, StatusBadge, Pagination, Empty } from "../../components/ui";
import {
  Feedback,
  PortalHeading,
  ResourceState,
} from "../../components/portal-ui";
import type { AdminUser } from "../../types/portal";
import { date, label } from "../../utils/format";
export function UsersPage() {
  const users = useCollection<AdminUser>("/admin/users"),
    m = useMutation(users.reload),
    [search, setSearch] = useState(""),
    [role, setRole] = useState(""),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState<AdminUser | null>(null),
    [note, setNote] = useState("");
  const items = users.data.filter(
    (u) =>
      (!role || u.role === role) &&
      (!status || u.accountStatus === status) &&
      [u.name, u.email, u.phone].some((x) =>
        x?.toLowerCase().includes(search.toLowerCase()),
      ),
  );
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="User management"
        description="Review accounts and manage account access."
      />
      <div className="grid3">
        <label>
          Search
          <input
            placeholder="Name, email or phone"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Role
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All roles</option>
            {["CUSTOMER", "PROVIDER", "ADMIN"].map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Account status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </label>
      </div>
      <ResourceState {...users} retry={users.reload} />
      <Feedback {...m} />
      {!users.loading &&
        !users.error &&
        (!items.length ? (
          <Empty title="No matching users" />
        ) : (
          <Card>
            <div className="table-scroll">
              <table className="portal-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.slice((page - 1) * 10, page * 10).map((u) => (
                    <tr key={u.id}>
                      <td>
                        <b>{u.name}</b>
                        <br />
                        <small>{u.email}</small>
                      </td>
                      <td>{label(u.role)}</td>
                      <td>
                        <StatusBadge status={u.accountStatus} />
                      </td>
                      <td>{date(u.createdAt)}</td>
                      <td>
                        <button
                          className="btn ghost"
                          onClick={() => {
                            setSelected(u);
                            setNote("");
                          }}
                        >
                          View account
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              total={items.length}
              limit={10}
              onPage={setPage}
            />
          </Card>
        ))}
      {selected && (
        <Card>
          <div className="row spread">
            <h2>{selected.name}</h2>
            <button className="btn ghost" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
          <p>
            {selected.email} · {selected.phone || "No phone"}
          </p>
          <p>
            {label(selected.role)} · {label(selected.accountStatus)}
          </p>
          {selected.role !== "ADMIN" && (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  confirm("Change account access?") &&
                  (await m.run(
                    "/admin/users/" + selected.id + "/status",
                    "PATCH",
                    {
                      accountStatus:
                        selected.accountStatus === "ACTIVE"
                          ? "SUSPENDED"
                          : "ACTIVE",
                      note: note.trim() || undefined,
                    },
                  ))
                )
                  setSelected(null);
              }}
            >
              <label>
                Administrative reason
                <textarea
                  value={note}
                  required={selected.accountStatus === "ACTIVE"}
                  maxLength={500}
                  onChange={(e) => setNote(e.target.value)}
                />
              </label>
              <button className="btn danger" disabled={m.busy}>
                {selected.accountStatus === "ACTIVE"
                  ? "Suspend account"
                  : "Reactivate account"}
              </button>
            </form>
          )}
        </Card>
      )}
    </main>
  );
}
