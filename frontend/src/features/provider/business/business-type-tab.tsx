import { useState } from "react";
import { ArrowUpRight, Save, Users } from "lucide-react";
import { ActionFeedback, Alert, Card, CardHead, ConfirmDialog, Field, useToast } from "../../../components/ui";
import { useAction } from "../../../hooks/use-action";
import { required } from "../../../validation/common";
import { useProvider } from "../provider-context";

/** One-way upgrade INDEPENDENT → TEAM, and team name/address edits afterwards. */
export function BusinessTypeTab() {
  const { profile, isTeam, reload } = useProvider();
  const toast = useToast();
  const action = useAction({ onSuccess: reload });
  const [name, setName] = useState(profile.businessName ?? "");
  const [address, setAddress] = useState(profile.businessAddress ?? "");
  const [local, setLocal] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [touched, setTouched] = useState(false);
  const body = { businessType: "TEAM", businessName: name.trim(), businessAddress: address.trim() || undefined };
  const check = () => {
    setTouched(true);
    const problem = required(name, "Business name", 2, 120);
    setLocal(problem ?? "");
    return !problem;
  };

  if (isTeam)
    return (
      <Card>
        <CardHead title="Team business" description="Your public trading name and business address." icon={<Users size={20} />} />
        <form
          className="stack"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            if (check()) await action.run("/providers/me/business", "PATCH", body, "Business details saved.");
          }}
        >
          <div className="form-grid">
            <Field label="Business name" error={touched ? required(name, "Business name", 2, 120) ?? undefined : undefined}>
              <input maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Business address">
              <input maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} />
            </Field>
          </div>
          <ActionFeedback error={local || action.error} success={action.success} />
          <div className="form-actions">
            <button className="btn primary" disabled={action.busy}>
              <Save size={16} /> Save
            </button>
          </div>
        </form>
      </Card>
    );

  return (
    <Card>
      <CardHead title="Grow into a team" description="Hire employees and take several jobs at the same time." icon={<Users size={20} />} />
      <div className="stack">
        <ul className="ticks">
          <li>Add employees with their own skills, hours and time off.</li>
          <li>Assign each job to an employee — different staff can work in parallel.</li>
          <li>See per-employee workload in your analytics.</li>
        </ul>
        <Alert kind="warn">This is one-way. Finish or decline all open requests and active jobs first. You’ll go offline until an employee is on call.</Alert>
        <div className="form-grid">
          <Field label="Business name" error={touched ? required(name, "Business name", 2, 120) ?? undefined : undefined}>
            <input maxLength={120} value={name} placeholder="e.g. Twin Cities Repairs" onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Business address (optional)">
            <input maxLength={300} value={address} onChange={(e) => setAddress(e.target.value)} />
          </Field>
        </div>
        <ActionFeedback error={local} />
        <div className="form-actions">
          <button className="btn primary" onClick={() => check() && (action.clear(), setConfirm(true))}>
            <ArrowUpRight size={16} /> Upgrade to team
          </button>
        </div>
      </div>
      {confirm && (
        <ConfirmDialog
          title="Upgrade to a team business?"
          description="You can’t switch back to independent. Next: add employees under Team."
          confirmLabel="Upgrade"
          busy={action.busy}
          error={action.error}
          onConfirm={async () => {
            const ok = !!(await action.run("/providers/me/business", "PATCH", body));
            if (ok) toast("You’re now a team business. Add your first employee.");
            return ok;
          }}
          onClose={() => setConfirm(false)}
        />
      )}
    </Card>
  );
}
