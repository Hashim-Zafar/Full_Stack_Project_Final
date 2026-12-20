import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Briefcase, PhoneCall, Plus, UserCheck, Users } from "lucide-react";
import { useTeam } from "../shared/use-team";
import { useOfferings } from "../shared/use-offerings";
import { AsyncBlock, Avatar, Badge, Card, EmptyState, PageHeader, Segmented, Stat, useToast } from "../../../components/ui";
import { AddEmployeeDialog } from "./add-employee-dialog";

type Filter = "ACTIVE" | "INACTIVE" | "ALL";

/** Team directory with workload and on-call status at a glance. */
export function TeamPage() {
  const team = useTeam();
  const offerings = useOfferings();
  const toast = useToast();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("ACTIVE");
  const [adding, setAdding] = useState(false);
  const serviceName = (id: string) => offerings.data.find((o) => o.serviceId === id)?.service.name ?? "Service";
  const shown = team.data.filter((e) => filter === "ALL" || e.status === filter);
  const active = team.data.filter((e) => e.status === "ACTIVE");

  return (
    <div className="stack-lg">
      <PageHeader
        title="Team"
        description="Employees, their skills and who is on call. Jobs are assigned to one employee each, so different staff can work at the same time."
        actions={
          <button className="btn primary" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add employee
          </button>
        }
      />
      <div className="stats">
        <Stat label="Employees" value={team.data.length} icon={Users} />
        <Stat label="Active" value={active.length} icon={UserCheck} />
        <Stat label="On call now" value={active.filter((e) => e.isAvailableNow).length} icon={PhoneCall} variant="lime" />
        <Stat label="Active jobs" value={team.data.reduce((s, e) => s + e.activeJobCount, 0)} icon={Briefcase} variant="dark" />
      </div>
      <Segmented
        label="Status"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "ACTIVE", label: "Active" },
          { value: "INACTIVE", label: "Inactive" },
          { value: "ALL", label: "All" },
        ]}
      />
      <AsyncBlock
        loading={team.loading}
        error={team.error}
        retry={team.reload}
        hasData={shown.length > 0}
        empty={
          <Card>
            <EmptyState icon={Users} title={team.data.length ? "No employees in this view" : "Build your team"} action={!team.data.length && <button className="btn primary sm" onClick={() => setAdding(true)}>Add your first employee</button>}>
              {team.data.length ? "Try another filter." : "Team providers accept jobs through employees. Add at least one and set them on call to go online."}
            </EmptyState>
          </Card>
        }
      >
        <div className="grid-auto">
          {shown.map((e) => (
            <Link key={e.id} to={`/provider/team/${e.id}`} className="provider-card">
              <div className="row-top">
                <Avatar name={e.name} />
                <div className="grow">
                  <strong className="truncate">{e.name}</strong>
                  <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
                    <Badge tone={e.status === "ACTIVE" ? "success" : "neutral"}>{e.status === "ACTIVE" ? "Active" : "Inactive"}</Badge>
                    {e.isAvailableNow && (
                      <Badge tone="lime">
                        <PhoneCall size={11} /> On call
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <div className="chips">
                {e.serviceIds.map((id) => (
                  <span key={id} className="pill">
                    {serviceName(id)}
                  </span>
                ))}
              </div>
              <div className="provider-card-foot">
                <span className="small muted">Workload</span>
                <span className="small strong">{e.activeJobCount ? `${e.activeJobCount} active job${e.activeJobCount > 1 ? "s" : ""}` : "Free"}</span>
              </div>
            </Link>
          ))}
        </div>
      </AsyncBlock>
      {adding && (
        <AddEmployeeDialog
          onClose={() => setAdding(false)}
          onCreated={(e) => {
            setAdding(false);
            toast(`${e.name} added to your team.`);
            navigate(`/provider/team/${e.id}`);
          }}
        />
      )}
    </div>
  );
}
