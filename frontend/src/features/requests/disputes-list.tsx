import type { Dispute } from "../../types";
import { Card, CardHead, ToneBadge } from "../../components/ui";
import { dateTime } from "../../utils/format";

export function DisputesList({ disputes }: { disputes: Dispute[] }) {
  if (!disputes.length) return null;
  return (
    <Card>
      <CardHead title="Dispute" description="Reviewed by a platform manager." />
      <div className="stack">
        {disputes.map((d) => (
          <div key={d.id} className="stack-sm">
            <div className="row spread">
              <ToneBadge value={d.status} />
              {d.createdAt && <span className="muted tiny">{dateTime(d.createdAt)}</span>}
            </div>
            <p className="small">{d.reason}</p>
            {d.resolution && (
              <p className="small soft-box">
                <b>Decision:</b> {d.resolution}
              </p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
