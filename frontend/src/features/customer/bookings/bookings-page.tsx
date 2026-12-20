import { Link } from "react-router-dom";
import { CalendarX, ChevronRight, Plus } from "lucide-react";
import { usePaged } from "../../../hooks/use-paged";
import type { Booking, BookingStatus } from "../../../types";
import { AsyncBlock, Card, EmptyState, PageHeader, Pager, StatusBadge, Tabs } from "../../../components/ui";
import { dateTime, shortId } from "../../../utils/format";
import { employeeName } from "../../requests/booking-helpers";
import { useState } from "react";

type Filter = "" | BookingStatus;
const TABS: { value: Filter; label: string }[] = [
  { value: "", label: "All" },
  { value: "REQUESTED", label: "Requested" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "QUOTATION_PENDING", label: "Needs approval" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "To pay" },
  { value: "SETTLED", label: "Settled" },
  { value: "DISPUTED", label: "Disputed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function BookingsPage() {
  const [tab, setTab] = useState<Filter>("");
  const list = usePaged<Booking, { status?: string }>("/requests", { status: undefined }, 15);
  return (
    <main className="page">
      <PageHeader
        title="My bookings"
        description="Track every request from acceptance to payment."
        actions={
          <Link className="btn primary" to="/discover">
            <Plus size={16} /> New booking
          </Link>
        }
      />
      <Tabs
        label="Booking status"
        value={tab}
        tabs={TABS}
        onChange={(v) => {
          setTab(v);
          list.setFilter("status", v || undefined);
        }}
      />
      <Card flush>
        <AsyncBlock
          loading={list.loading}
          error={list.error}
          retry={list.reload}
          hasData={list.items.length > 0}
          empty={
            <EmptyState icon={CalendarX} title="No bookings here" action={<Link className="btn primary sm" to="/discover">Find a provider</Link>}>
              {tab ? "Nothing with this status yet." : "When you book a service it will appear here."}
            </EmptyState>
          }
        >
          <div className="list">
            {list.items.map((b) => {
              const staff = employeeName(b.assignedEmployee);
              return (
                <Link key={b.id} className="list-row" to={`/bookings/${b.id}`}>
                  <div className="grow stack-sm" style={{ gap: 2 }}>
                    <div className="row wrap" style={{ gap: 8 }}>
                      <strong>{b.service?.name ?? "Service"}</strong>
                      <span className="muted small">with {b.provider?.user?.name ?? "provider"}{staff && ` · ${staff}`}</span>
                    </div>
                    <div className="meta">
                      <span className="mono">{shortId(b.id)}</span>
                      <span>{b.scheduledAt ? dateTime(b.scheduledAt) : `Immediate · ${dateTime(b.createdAt)}`}</span>
                      <span>For {b.recipientName}</span>
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                  <ChevronRight size={18} className="muted hide-mobile" />
                </Link>
              );
            })}
          </div>
          <Pager page={list.page} total={list.total} limit={list.limit} onPage={list.setPage} />
        </AsyncBlock>
      </Card>
    </main>
  );
}
