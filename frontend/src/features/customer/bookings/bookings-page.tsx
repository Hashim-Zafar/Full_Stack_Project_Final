import { useSearchParams } from "react-router-dom";
import { useAllPages } from "../../../hooks/use-all-pages";
import type { FamilyMember } from "../customer-types";
import { Link } from "react-router-dom";
import { CalendarX, Plus } from "lucide-react";
import { qs } from "../../../api/client";
import type { Booking, BookingStatus } from "../../../types";
import { AsyncBlock, Card, EmptyState, PageHeader, Pager, Segmented } from "../../../components/ui";
import { BookingRow } from "../shared/booking-row";
import { shortId } from "../../../utils/format";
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
      <div className="toolbar">
        <Segmented
          label="Booking group"
          value={(["", "Active", "Upcoming", "Closed"] as Filter[]).includes(tab) ? tab || "ALL" : "STATUS"}
          options={[
            { value: "ALL", label: "All" },
            { value: "Active", label: "Active" },
            { value: "Upcoming", label: "Upcoming" },
            { value: "Closed", label: "Closed" },
          ]}
          onChange={(v) => {
            setTab(v === "ALL" ? "" : (v as Filter));
            setPage(1);
          }}
        />
        <div className="row wrap toolbar-filters">
          <select className="input" aria-label="Exact status" value={TABS.slice(4).some((t) => t.value === tab) ? tab : ""} onChange={(e) => { setTab(e.target.value as Filter); setPage(1); }}>
            <option value="">Any status</option>
            {TABS.slice(4).map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select className="input" aria-label="Recipient" value={member} onChange={(e) => { setMember(e.target.value); setPage(1); }}>
            <option value="">All recipients</option>
            {family.data.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      </div>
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
          <div className="booking-rows padded">
            {filtered.slice((page - 1) * limit, page * limit).map((b) => (
              <BookingRow
                key={b.id}
                id={b.id}
                serviceName={b.service?.name ?? "Service"}
                recipientName={b.recipientName}
                provider={b.provider?.user?.name}
                scheduledAt={b.scheduledAt}
                createdAt={b.createdAt}
                status={b.status}
                extra={employeeName(b.assignedEmployee) ? `technician ${employeeName(b.assignedEmployee)}` : shortId(b.id)}
              />
            ))}
          </div>
          <Pager page={page} total={filtered.length} limit={limit} onPage={setPage} />
        </AsyncBlock>
      </Card>
    </main>
  );
}
