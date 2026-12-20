import { Link } from "react-router-dom";
import { ChevronRight, FileCheck2, Gavel, MailWarning, ShieldAlert } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import type { Page } from "../../../types";
import { Card, CardHead } from "../../../components/ui";

/** Work queues for the platform manager, each count read from its own endpoint. */
export function AttentionPanel({ pendingApplications, pendingProviders }: { pendingApplications: number; pendingProviders: number }) {
  const disputes = useResource<Page<unknown>>("/admin/disputes?status=OPEN&limit=1");
  const emails = useResource<Page<unknown>>("/admin/email-logs?status=FAILED&limit=1");
  const items = [
    { to: "/admin/applications", icon: FileCheck2, label: "Applications to review", value: pendingApplications, tone: "lime" },
    { to: "/admin/disputes", icon: Gavel, label: "Open disputes", value: disputes.data?.total, tone: "danger" },
    { to: "/admin/providers", icon: ShieldAlert, label: "Providers pending verification", value: pendingProviders, tone: "warn" },
    { to: "/admin/emails", icon: MailWarning, label: "Failed emails", value: emails.data?.total, tone: "info" },
  ];
  return (
    <Card>
      <CardHead title="Needs attention" description="Queues that need a manager decision." />
      <div className="attention">
        {items.map(({ to, icon: Icon, label, value, tone }) => (
          <Link key={to} to={to} className={"attention-row" + (value ? " hot" : "")}>
            <span className={"stat-icon tone-" + tone}>
              <Icon size={17} />
            </span>
            <span className="grow small strong">{label}</span>
            <span className="attention-count num">{value ?? "…"}</span>
            <ChevronRight size={16} className="muted" />
          </Link>
        ))}
      </div>
    </Card>
  );
}
