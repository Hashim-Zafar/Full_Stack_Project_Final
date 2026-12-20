import { useState } from "react";
import { Link } from "react-router-dom";
import { Wallet, Receipt, CalendarRange } from "lucide-react";
import { useResource } from "../../../hooks/use-resource";
import { useAllPages } from "../../../hooks/use-all-pages";
import { qs } from "../../../api/client";
import {
  Card,
  ErrorAlert,
  Skeleton,
  EmptyState,
  Pager,
} from "../../../components/ui";
import { money, dateOnly } from "../../../utils/format";
import type { Page } from "../../../types";
import type {
  CustomerPayment,
  FamilyMember,
  Spending,
} from "../customer-types";
import { MonthlyChart, SpendingBreakdown } from "./spending-charts";
import { ReceiptButton } from "../shared/receipt-button";
function localDay(offset = 0) {
  const d = new Date(Date.now() + 5 * 3600000);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
const startDay = (d: string) =>
  d ? new Date(d + "T00:00:00+05:00").toISOString() : undefined;
const endDay = (d: string) =>
  d
    ? new Date(
        new Date(d + "T00:00:00+05:00").getTime() + 86400000,
      ).toISOString()
    : undefined;
export function SpendingPage() {
  const [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [member, setMember] = useState(""),
    [page, setPage] = useState(1);
  const family = useAllPages<FamilyMember>("/customer/family-members");
  const valid = !from || !to || from <= to;
  const params = qs({
    from: startDay(from),
    to: endDay(to),
    familyMemberId: member || undefined,
  });
  const analytics = useResource<Spending>(
    valid ? "/customer/spending" + params : null,
  );
  const payments = useResource<Page<CustomerPayment>>(
    valid ? "/customer/payments" + qs({ from: startDay(from), to: endDay(to), familyMemberId: member || undefined, page }) : null,
  );
  const d = valid ? analytics.data : null;
  return (
    <main className="page customer-page stack">
      <div className="customer-page-heading">
        <div>
          <h1>Spending & receipts</h1>
          <p>Understand what you've spent on household services.</p>
        </div>
        <span className="chip">
          <Wallet size={16} /> Simulated payments · PKR
        </span>
      </div>
      <Card className="customer-filterbar">
        <div className="row">
          <CalendarRange size={20} />
          <strong>Filter by period</strong>
        </div>
        <div className="row wrap">
          <button
            className={"btn " + (!from && !to ? "primary" : "ghost")}
            onClick={() => {
              setFrom("");
              setTo("");
              setPage(1);
            }}
          >
            All time
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setFrom(localDay().slice(0, 7) + "-01");
              setTo(localDay());
              setPage(1);
            }}
          >
            This month
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setFrom(localDay(-29));
              setTo(localDay());
              setPage(1);
            }}
          >
            Last 30 days
          </button>
        </div>
        <div className="spend-filter-fields">
          <label>
            From
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            Through
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            Family member
            <select
              value={member}
              onChange={(e) => {
                setMember(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All recipients</option>
              {family.data.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>
      <ErrorAlert
        message={
          !valid
            ? "Choose an end date on or after the start date."
            : analytics.error || payments.error || family.error
        }
        retry={
          valid
            ? () => {
                analytics.reload();
                payments.reload();
                family.reload();
              }
            : undefined
        }
      />
      {valid &&
        (analytics.loading && !d ? (
          <Skeleton />
        ) : (
          d && (
            <>
              <div className="customer-spending-stats">
                <div className="customer-spend-total">
                  <Wallet size={23} />
                  <span>Total settled spending</span>
                  <strong>{money(d.totalAmount)}</strong>
                </div>
                <Card>
                  <Receipt size={23} />
                  <span className="muted">Settled bookings</span>
                  <h1>{d.bookingCount}</h1>
                </Card>
                <Card>
                  <Wallet size={23} />
                  <span className="muted">Average per booking</span>
                  <h1>
                    {money(
                      d.bookingCount
                        ? Math.round(d.totalAmount / d.bookingCount)
                        : 0,
                    )}
                  </h1>
                </Card>
              </div>
              <MonthlyChart rows={d.monthly} />
              <div className="form-grid">
                <SpendingBreakdown
                  title="By service category"
                  groups={d.byCategory}
                  total={d.totalAmount}
                />
                <SpendingBreakdown
                  title="By recipient"
                  groups={d.byFamily}
                  total={d.totalAmount}
                />
              </div>
            </>
          )
        ))}
      {valid && (
        <Card>
          <h2>Payment history</h2>
          {payments.loading ? (
            <Skeleton />
          ) : payments.data?.items.length ? (
            <>
              <div className="customer-table-wrap">
                <table className="customer-table">
                  <thead>
                    <tr>
                      <th>Service / provider</th>
                      <th>Recipient</th>
                      <th>Settled on</th>
                      <th>Amount</th>
                      <th>Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.data.items.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <Link to={"/bookings/" + p.requestId}>
                            {p.serviceName}
                          </Link>
                          <small>{p.providerName}</small>
                        </td>
                        <td>{p.recipientName}</td>
                        <td>{dateOnly(p.settledAt)}</td>
                        <td>
                          <strong>{money(p.totalAmount)}</strong>
                        </td>
                        <td>
                          <ReceiptButton id={p.requestId} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pager
                page={page}
                total={payments.data.total}
                limit={payments.data.limit}
                onPage={setPage}
              />
            </>
          ) : (
            !payments.error && (
              <EmptyState title="No settled payments found">
                <p>Receipts become available after a booking is settled.</p>
              </EmptyState>
            )
          )}
        </Card>
      )}
    </main>
  );
}
