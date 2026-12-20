import { PhoneCall } from "lucide-react";
import type { Employee, RequestType } from "../../../types";
import { Avatar, Badge } from "../../../components/ui";

/**
 * Radio list of employees for a job. Only active staff skilled in the service
 * are offered; the server makes the final capacity decision (hours, leave, clashes).
 */
export function EmployeePicker({ employees, serviceId, requestType, value, onChange, excludeId }: { employees: Employee[]; serviceId: string; requestType: RequestType; value: string; onChange: (id: string) => void; excludeId?: string | null }) {
  const eligible = employees.filter((e) => e.status === "ACTIVE" && e.serviceIds.includes(serviceId) && e.id !== excludeId);
  if (!eligible.length) return <p className="muted small">No active employee offers this service. Add the skill to a team member first.</p>;
  const sorted = [...eligible].sort((a, b) => Number(b.isAvailableNow) - Number(a.isAvailableNow) || a.activeJobCount - b.activeJobCount);
  return (
    <div className="pick-list" role="radiogroup" aria-label="Employee">
      {sorted.map((e) => {
        const offCall = requestType === "IMMEDIATE" && !e.isAvailableNow;
        return (
          <label key={e.id} className={"pick" + (value === e.id ? " on" : "") + (offCall ? " dim" : "")}>
            <input type="radio" name="employee" value={e.id} checked={value === e.id} onChange={() => onChange(e.id)} />
            <Avatar name={e.name} size="sm" />
            <div className="grow">
              <strong className="small">{e.name}</strong>
              <div className="muted tiny">{e.activeJobCount ? `${e.activeJobCount} active job${e.activeJobCount > 1 ? "s" : ""}` : "No active jobs"}</div>
            </div>
            {e.isAvailableNow ? (
              <Badge tone="success">
                <PhoneCall size={11} /> On call
              </Badge>
            ) : (
              <Badge>{requestType === "IMMEDIATE" ? "Not on call" : "Off call"}</Badge>
            )}
          </label>
        );
      })}
      {requestType === "IMMEDIATE" && <p className="muted tiny">Immediate jobs need an employee who is on call right now.</p>}
    </div>
  );
}
