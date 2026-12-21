import { useState } from "react";
import type { EmployeeDetail, WorkingSlot } from "../../../types";
import { ActionFeedback, Field, Modal } from "../../../components/ui";
import { HoursEditor } from "../../../components/schedule/hours-editor";
import { useAction } from "../../../hooks/use-action";
import { validateHours, normalizeHours } from "../../../validation/hours";
import { firstError, focusFirstInvalid, phoneError, required } from "../../../validation/common";
import { useOfferings } from "../shared/use-offerings";
import { SkillsChecklist } from "./skills-checklist";

const DEFAULT_HOURS: WorkingSlot[] = [1, 2, 3, 4, 5, 6].map((d) => ({ dayOfWeek: d, startTime: "09:00", endTime: "18:00" }));

export function AddEmployeeDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (e: EmployeeDetail) => void }) {
  const offerings = useOfferings();
  const action = useAction();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [hours, setHours] = useState<WorkingSlot[]>(DEFAULT_HOURS);
  const [local, setLocal] = useState("");
  const [touched, setTouched] = useState(false);
  const errors = { name: required(name, "Name", 2, 100), phone: phoneError(phone), skills: skills.length ? null : "Choose at least one skill.", hours: validateHours(hours) };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    const problem = firstError(...Object.values(errors));
    if (problem) { setLocal("Please fix the highlighted fields."); return focusFirstInvalid(e.currentTarget as HTMLFormElement); }
    setLocal("");
    const created = await action.run<EmployeeDetail>("/providers/me/employees", "POST", { name: name.trim(), phone: phone.trim() || undefined, serviceIds: skills, workingHours: normalizeHours(hours) });
    if (created) onCreated(created);
  }

  return (
    <Modal wide title="Add an employee" description="Employees don’t get a login. You assign their jobs and manage their schedule." onClose={onClose}>
      <form className="stack" onSubmit={submit} noValidate>
        <div className="form-grid">
          <Field label="Full name" error={touched ? errors.name ?? undefined : undefined}>
            <input maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Phone" error={touched ? errors.phone ?? undefined : undefined} hint="Private — never shown to customers.">
            <input type="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        </div>
        <div className="stack-sm">
          <span className="small strong">Skills</span>
          <div className={touched && errors.skills ? "invalid-group" : undefined}><SkillsChecklist offerings={offerings.data} value={skills} onChange={setSkills} />{touched && errors.skills && <p className="field-error">{errors.skills}</p>}</div>
        </div>
        <div className="stack-sm">
          <span className="small strong">Working hours (Pakistan time)</span>
          <div className={touched && errors.hours ? "invalid-group" : undefined}><HoursEditor value={hours} onChange={setHours} />{touched && errors.hours && <p className="field-error">{errors.hours}</p>}</div>
        </div>
        <ActionFeedback error={local || action.error || offerings.error} />
        <div className="modal-foot">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" disabled={action.busy}>
            {action.busy ? "Adding…" : "Add employee"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
