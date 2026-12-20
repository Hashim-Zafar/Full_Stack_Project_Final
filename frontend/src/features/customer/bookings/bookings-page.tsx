import { useSearchParams } from "react-router-dom";
import { useAllPages } from "../../../hooks/use-all-pages";
import type { FamilyMember } from "../customer-types";
import { Link } from "react-router-dom";
import { CalendarX, ChevronRight, Plus } from "lucide-react";
import { qs } from "../../../api/client";
import type { Booking, BookingStatus } from "../../../types";
import { AsyncBlock, Card, EmptyState, PageHeader, Pager, StatusBadge, Tabs } from "../../../components/ui";
import { dateTime, shortId } from "../../../utils/format";
import { employeeName } from "../../requests/booking-helpers";
import { useState } from "react";

type Filter = "" | BookingStatus | "Active" | "Upcoming" | "Closed";
const ACTIVE: BookingStatus[] = ["REQUESTED", "ACCEPTED", "EN_ROUTE", "INSPECTING", "QUOTATION_PENDING", "CONFIRMED", "IN_PROGRESS"];
const CLOSED: BookingStatus[] = ["COMPLETED", "SETTLED", "CANCELLED", "REJECTED", "EXPIRED", "DISPUTED"];
const TABS: { value: Filter; label: string }[] = [
  { value: "", label: "All" },
  { value: "Active", label: "Active" },
  { value: "Upcoming", label: "Upcoming" },
  { value: "Closed", label: "Closed" },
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
  const [params] = useSearchParams();
  const initial = params.get("status") || params.get("tab") || "";
  const [tab, setTab] = useState<Filter>(TABS.find((t) => t.value === initial)?.value ?? "");
  const [member, setMember] = useState(params.get("familyMemberId") || "");
  const [page, setPage] = useState(1);
  const family = useAllPages<FamilyMember>("/customer/family-members");
  const list = useAllPages<Booking>("/requests" + qs({ familyMemberId: member || undefined }));
  const filtered = list.data.filter((b) => !tab || (tab === "Active" ? ACTIVE.includes(b.status) : tab === "Closed" ? CLOSED.includes(b.status) : tab === "Upcoming" ? ACTIVE.includes(b.status) && !!b.scheduledAt && Date.parse(b.scheduledAt) > Date.now() : b.status === tab));
  const limit = 15;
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
      <label className="field">Filter by recipient
        <select value={member} onChange={(e) => { setMember(e.target.value); setPage(1); }}>
          <option value="">All recipients</option>
          {family.data.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </label>
      <Tabs
        label="Booking status"
        value={tab}
        tabs={TABS}
        onChange={(v) => {
          setTab(v);
          setPage(1);
        }}
      />
      <Card flush>
        <AsyncBlock
          loading={list.loading}
          error={list.error}
          retry={list.reload}
          hasData={filtered.length > 0}
          empty={
            <EmptyState icon={CalendarX} title="No bookings here" action={<Link className="btn primary sm" to="/discover">Find a provider</Link>}>
              {tab ? "Nothing with this status yet." : "When you book a service it will appear here."}
            </EmptyState>
          }
        >
          <div className="list">
            {filtered.slice((page - 1) * limit, page * limit).map((b) => {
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
          <Pager page={page} total={filtered.length} limit={limit} onPage={setPage} />
        </AsyncBlock>
      </Card>
    </main>
  );
}
