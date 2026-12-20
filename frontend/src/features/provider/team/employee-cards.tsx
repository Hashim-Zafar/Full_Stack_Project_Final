import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import type { EmployeeDetail, ProviderOffering, WorkingSlot } from "../../../types";
import { ActionFeedback, Card, CardHead, ConfirmDialog, Field, Switch } from "../../../components/ui";
import { HoursEditor } from "../../../components/schedule/hours-editor";
import { useAction } from "../../../hooks/use-action";
import { normalizeHours, validateHours } from "../../../validation/hours";
import { required } from "../../../validation/common";
import { SkillsChecklist } from "./skills-checklist";

type Props = { employee: EmployeeDetail; path: string; onSaved: (e?: EmployeeDetail) => void };

export function DetailsCard({ employee, path, onSaved }: Props) {
  const action = useAction();
  const [name, setName] = useState(employee.name);
  const [phone, setPhone] = useState(employee.phone ?? "");
  const [local, setLocal] = useState("");
  useEffect(() => {
    setName(employee.name);
    setPhone(employee.phone ?? "");
  }, [employee.name, employee.phone]);
  return (
    <Card>
      <CardHead title="Contact details" description="Visible only to you." />
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          const problem = required(name, "Name", 2, 100);
          if (problem) return setLocal(problem);
          setLocal("");
          const saved = await action.run<EmployeeDetail>(path, "PATCH", { name: name.trim(), phone: phone.trim() || null }, "Details saved.");
          if (saved) onSaved(saved);
        }}
      >
        <div className="form-grid">
          <Field label="Name">
            <input maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Phone">
            <input type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        </div>
        <ActionFeedback error={local || action.error} success={action.success} />
        <div className="form-actions">
          <button className="btn primary sm" disabled={action.busy}>
            <Save size={14} /> Save
          </button>
        </div>
      </form>
    </Card>
  );
}

/** On-call switch and activation. Deactivation is blocked while the employee has active jobs. */
export function StatusCard({ employee, path, onSaved }: Props) {
  const action = useAction();
  const [confirm, setConfirm] = useState(false);
  const active = employee.status === "ACTIVE";
  const patch = async (body: object, message: string) => {
    const saved = await action.run<EmployeeDetail>(path, "PATCH", body, message);
    if (saved) onSaved(saved);
    return !!saved;
  };
  return (
    <Card>
      <CardHead title="Availability" />
      <div className="stack">
        <Switch checked={employee.isAvailableNow} disabled={!active || action.busy} onChange={(v) => patch({ isAvailableNow: v }, v ? "Now on call for immediate jobs." : "No longer on call.")} label="On call for immediate jobs" />
        <p className="muted small">On-call staff can take “right now” requests even outside their weekly hours.</p>
        {!confirm && <ActionFeedback error={action.error} success={action.success} />}
        {active ? (
          <button className="btn danger sm" style={{ alignSelf: "flex-start" }} disabled={action.busy} onClick={() => setConfirm(true)}>
            Deactivate employee
          </button>
        ) : (
          <button className="btn primary sm" style={{ alignSelf: "flex-start" }} disabled={action.busy} onClick={() => patch({ status: "ACTIVE" }, "Employee reactivated.")}>
            Reactivate employee
          </button>
        )}
      </div>
      {confirm && (
        <ConfirmDialog
          title={`Deactivate ${employee.name}?`}
          description="They stop receiving jobs and go off call. History is kept. You can reactivate later. Reassign or finish their active jobs first."
          danger
          confirmLabel="Deactivate"
          busy={action.busy}
          error={action.error}
          onConfirm={() => patch({ status: "INACTIVE" }, "Employee deactivated.")}
          onClose={() => setConfirm(false)}
        />
      )}
    </Card>
  );
}

export function SkillsCard({ employee, path, onSaved, offerings }: Props & { offerings: ProviderOffering[] }) {
  const action = useAction();
  const [skills, setSkills] = useState(employee.serviceIds);
  useEffect(() => {
    setSkills(employee.serviceIds);
  }, [employee.serviceIds]);
  const dirty = [...skills].sort().join() !== [...employee.serviceIds].sort().join();
  return (
    <Card>
      <CardHead title="Skills" description="Services this employee can be assigned to." />
      <div className="stack">
        <SkillsChecklist offerings={offerings} value={skills} onChange={setSkills} />
        <ActionFeedback error={action.error} success={action.success} />
        <div className="form-actions">
          <button
            className="btn primary sm"
            disabled={!dirty || !skills.length || action.busy}
            onClick={async () => {
              const saved = await action.run<EmployeeDetail>(path, "PATCH", { serviceIds: skills }, "Skills updated.");
              if (saved) onSaved(saved);
            }}
          >
            <Save size={14} /> Save skills
          </button>
        </div>
      </div>
    </Card>
  );
}

export function HoursCard({ employee, path, onSaved }: Props) {
  const action = useAction();
  const [hours, setHours] = useState<WorkingSlot[]>(employee.workingHours);
  const [local, setLocal] = useState("");
  useEffect(() => {
    setHours(employee.workingHours);
  }, [employee.workingHours]);
  return (
    <Card>
      <CardHead title="Weekly hours" description="Scheduled jobs must fit inside these hours. Changes that would strand an accepted job are refused." />
      <div className="stack">
        <HoursEditor value={hours} onChange={setHours} />
        <ActionFeedback error={local || action.error} success={action.success} />
        <div className="form-actions">
          <button
            className="btn primary sm"
            disabled={action.busy}
            onClick={async () => {
              const problem = validateHours(hours);
              if (problem) return setLocal(problem);
              setLocal("");
              if (await action.run(`${path}/availability`, "PUT", { slots: normalizeHours(hours) }, "Hours saved.")) onSaved();
            }}
          >
            <Save size={14} /> Save hours
          </button>
        </div>
      </div>
    </Card>
  );
}
