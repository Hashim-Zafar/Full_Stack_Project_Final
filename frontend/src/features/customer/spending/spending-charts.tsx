import type { SpendingGroup, Spending } from "../customer-types";
import { Card } from "../../../components/ui";
import { money } from "../../../utils/format";
const monthName = (month: string) =>
  new Date(month + "-01T12:00:00Z").toLocaleDateString("en-PK", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
export function MonthlyChart({ rows }: { rows: Spending["monthly"] }) {
  const maximum = Math.max(1, ...rows.map((r) => r.totalAmount));
  return (
    <Card className="spend-chart">
      <h2>Monthly expenditure</h2>
      {rows.length ? (
        <div
          className="monthly-bars"
          role="list"
          aria-label="Monthly expenditure"
        >
          {rows.map((r) => (
            <div className="monthly-column" key={r.month} role="listitem">
              <span className="monthly-amount">{money(r.totalAmount)}</span>
              <div className="monthly-track">
                <div
                  style={{ height: (r.totalAmount / maximum) * 100 + "%" }}
                />
              </div>
              <small>{monthName(r.month)}</small>
            </div>
          ))}
        </div>
      ) : (
        <div className="customer-empty">
          No settled payments in this period.
        </div>
      )}
    </Card>
  );
}
export function SpendingBreakdown({
  title,
  groups,
  total,
}: {
  title: string;
  groups: SpendingGroup[];
  total: number;
}) {
  return (
    <Card>
      <h2>{title}</h2>
      {groups.length ? (
        groups.map((g) => (
          <div className="spend-group" key={g.id ?? "other"}>
            <div className="row spread">
              <strong>{g.name}</strong>
              <span>{money(g.totalAmount)}</span>
            </div>
            <div className="spend-track">
              <div
                style={{
                  width: (total ? (g.totalAmount / total) * 100 : 0) + "%",
                }}
              />
            </div>
            <small className="muted">
              {g.bookingCount} settled booking{g.bookingCount !== 1 ? "s" : ""}
            </small>
          </div>
        ))
      ) : (
        <div className="customer-empty">No spending to show.</div>
      )}
    </Card>
  );
}
