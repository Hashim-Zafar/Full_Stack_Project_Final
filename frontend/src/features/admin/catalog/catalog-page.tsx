import { useState } from "react";
import { Layers, Pencil, Plus } from "lucide-react";
import { useAllPages } from "../../../hooks/use-all-pages";
import { useAction } from "../../../hooks/use-action";
import type { CatalogService, Category } from "../../../types";
import { AsyncBlock, Card, CardHead, EmptyState, ErrorAlert, PageHeader, Switch, useToast } from "../../../components/ui";
import { CatalogForm } from "./catalog-form";

type Editing = { kind: "category" | "service"; item?: Category | CatalogService };

/** Categories and services customers can book. Disabling hides them without deleting history. */
export function CatalogPage() {
  const categories = useAllPages<Category>("/admin/categories");
  const services = useAllPages<CatalogService>("/admin/services");
  const toast = useToast();
  const reload = () => (categories.reload(), services.reload());
  const action = useAction({ onSuccess: reload });
  const [editing, setEditing] = useState<Editing | null>(null);

  const toggle = async (kind: "categories" | "services", id: string, isActive: boolean) => {
    if (await action.run(`/${kind}/${id}`, "PATCH", { isActive })) toast(isActive ? "Enabled." : "Disabled — hidden from customers.");
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Service catalog"
        description="Providers choose from these services. Disabled items disappear from search and applications."
        actions={
          <>
            <button className="btn ghost" onClick={() => (action.clear(), setEditing({ kind: "category" }))}>
              <Plus size={16} /> Category
            </button>
            <button className="btn primary" disabled={!categories.data.length} onClick={() => (action.clear(), setEditing({ kind: "service" }))}>
              <Plus size={16} /> Service
            </button>
          </>
        }
      />
      {!editing && <ErrorAlert message={action.error} />}
      <AsyncBlock loading={categories.loading} error={categories.error || services.error} retry={reload} hasData={categories.data.length > 0} empty={<Card><EmptyState icon={Layers} title="No categories yet">Create a category, then add services to it.</EmptyState></Card>}>
        <div className="stack">
          {categories.data.map((c) => {
            const items = services.data.filter((s) => s.categoryId === c.id);
            return (
              <Card key={c.id} flush>
                <div className="card-section">
                  <CardHead
                    title={c.name}
                    description={c.description || `${items.length} service${items.length === 1 ? "" : "s"}`}
                    action={
                      <div className="row">
                        <Switch checked={c.isActive} disabled={action.busy} onChange={(v) => toggle("categories", c.id, v)} label={c.isActive ? "Active" : "Disabled"} />
                        <button className="icon-btn" aria-label={`Edit ${c.name}`} onClick={() => (action.clear(), setEditing({ kind: "category", item: c }))}>
                          <Pencil size={15} />
                        </button>
                      </div>
                    }
                  />
                </div>
                <div className="list">
                  {items.map((s) => (
                    <div key={s.id} className="list-row">
                      <div className="grow">
                        <strong className={s.isActive ? "" : "muted"}>{s.name}</strong>
                        {s.description && <div className="muted tiny">{s.description}</div>}
                      </div>
                      <Switch checked={s.isActive} disabled={action.busy} onChange={(v) => toggle("services", s.id, v)} label={<span className="hide-mobile">{s.isActive ? "Active" : "Disabled"}</span>} />
                      <button className="icon-btn" aria-label={`Edit ${s.name}`} onClick={() => (action.clear(), setEditing({ kind: "service", item: s }))}>
                        <Pencil size={15} />
                      </button>
                    </div>
                  ))}
                  {!items.length && <p className="muted small list-row">No services in this category.</p>}
                </div>
              </Card>
            );
          })}
        </div>
      </AsyncBlock>
      {editing && (
        <CatalogForm
          kind={editing.kind}
          categories={categories.data}
          initial={editing.item ? { name: editing.item.name, description: editing.item.description ?? "", categoryId: (editing.item as CatalogService).categoryId } : undefined}
          busy={action.busy}
          error={action.error}
          onClose={() => setEditing(null)}
          onSubmit={async (v) => {
            const base = editing.kind === "category" ? "/categories" : "/services";
            const body = editing.kind === "category" ? { name: v.name, description: v.description } : { name: v.name, description: v.description, categoryId: v.categoryId };
            const ok = !!(await action.run(editing.item ? `${base}/${editing.item.id}` : base, editing.item ? "PATCH" : "POST", body));
            if (ok) toast(editing.item ? "Saved." : `${editing.kind === "category" ? "Category" : "Service"} created.`);
            return ok;
          }}
        />
      )}
    </div>
  );
}
