import { useState } from "react";
import { useCollection } from "../../api/use-collection";
import { useMutation } from "../../api/use-mutation";
import { Card, StatusBadge } from "../../components/ui";
import {
  Feedback,
  PortalHeading,
  ResourceState,
} from "../../components/portal-ui";
import type { Category, CatalogService } from "../../types/portal";
type Item = Category | CatalogService;
function CatalogForm({
  kind,
  item,
  categories,
  done,
}: {
  kind: "categories" | "services";
  item?: Item;
  categories: Category[];
  done: () => void;
}) {
  const m = useMutation(done);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        void m.run(
          "/" + kind + (item ? "/" + item.id : ""),
          item ? "PATCH" : "POST",
          {
            name: String(f.get("name")).trim(),
            description: f.get("description"),
            ...(kind === "services" ? { categoryId: f.get("categoryId") } : {}),
            ...(item ? { isActive: f.get("active") === "true" } : {}),
          },
        );
      }}
    >
      <label>
        Name
        <input
          name="name"
          required
          minLength={2}
          maxLength={100}
          defaultValue={item?.name}
        />
      </label>
      <label>
        Description
        <textarea
          name="description"
          maxLength={1000}
          defaultValue={item?.description}
        />
      </label>
      {kind === "services" && (
        <label>
          Category
          <select
            name="categoryId"
            required
            defaultValue={item && "categoryId" in item ? item.categoryId : ""}
          >
            <option value="">Choose category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {!c.isActive ? " (inactive)" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {item && (
        <label>
          Availability
          <select name="active" defaultValue={String(item.isActive)}>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      )}
      <Feedback {...m} />
      <button className="btn lime" disabled={m.busy}>
        {item
          ? "Save changes"
          : "Create " + (kind === "services" ? "service" : "category")}
      </button>
    </form>
  );
}
export function CatalogPage() {
  const categories = useCollection<Category>("/admin/categories"),
    services = useCollection<CatalogService>("/admin/services"),
    [kind, setKind] = useState<"categories" | "services">("categories"),
    [form, setForm] = useState<"new" | Item | null>(null);
  const rows = kind === "categories" ? categories.data : services.data;
  function refresh() {
    categories.reload();
    services.reload();
    setForm(null);
  }
  return (
    <main className="portal-page stack">
      <PortalHeading
        title="Service catalog"
        description="Manage categories and services dynamically."
      />
      <div className="row spread wrap">
        <div className="segmented">
          <button
            className={kind === "categories" ? "selected" : ""}
            onClick={() => {
              setKind("categories");
              setForm(null);
            }}
          >
            Categories
          </button>
          <button
            className={kind === "services" ? "selected" : ""}
            onClick={() => {
              setKind("services");
              setForm(null);
            }}
          >
            Services
          </button>
        </div>
        <button className="btn lime" onClick={() => setForm("new")}>
          Create {kind === "services" ? "service" : "category"}
        </button>
      </div>
      <ResourceState {...categories} retry={categories.reload} />
      <ResourceState {...services} retry={services.reload} />
      <Card>
        <div className="table-scroll">
          <table className="portal-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                {kind === "services" && <th>Category</th>}
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.name}</b>
                  </td>
                  <td>{r.description || "—"}</td>
                  {kind === "services" && (
                    <td>
                      {"categoryId" in r
                        ? categories.data.find((c) => c.id === r.categoryId)
                            ?.name || "—"
                        : "—"}
                    </td>
                  )}
                  <td>
                    <StatusBadge status={r.isActive ? "ACTIVE" : "INACTIVE"} />
                  </td>
                  <td>
                    <button className="btn ghost" onClick={() => setForm(r)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="muted">No entries.</p>}
      </Card>
      {form && (
        <Card>
          <div className="row spread">
            <h2>{form === "new" ? "Create entry" : "Edit " + form.name}</h2>
            <button className="btn ghost" onClick={() => setForm(null)}>
              Close
            </button>
          </div>
          <CatalogForm
            key={kind + (form === "new" ? "new" : form.id)}
            kind={kind}
            item={form === "new" ? undefined : form}
            categories={categories.data}
            done={refresh}
          />
        </Card>
      )}
    </main>
  );
}
