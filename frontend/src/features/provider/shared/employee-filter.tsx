import { useTeam } from "./use-team";

/** "All staff / one employee" select shown only to team providers. */
export function EmployeeFilter({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const team = useTeam();
  return (
    <select className="input" style={{ width: "auto", minWidth: 180 }} aria-label="Filter by employee" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">All staff</option>
      {team.data.map((e) => (
        <option key={e.id} value={e.id}>
          {e.name}
          {e.status === "INACTIVE" ? " (inactive)" : ""}
        </option>
      ))}
    </select>
  );
}
