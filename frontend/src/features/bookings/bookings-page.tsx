import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { useCollection } from "../../api/use-collection";
import type { FamilyMember } from "../customer/customer-types";
import { ReceiptButton } from "../customer/shared/receipt-button";
import { RotateCcw } from "lucide-react";
import type { Booking, Status } from "../../types/api";
import {
  Card,
  StatusBadge,
  Loading,
  ErrorBox,
  Empty,
  Pagination,
} from "../../components/ui";
import { date, label } from "../../utils/format";
const filters: Record<string, Status[]> = {
  Active: [
    "REQUESTED",
    "ACCEPTED",
    "EN_ROUTE",
    "INSPECTING",
    "QUOTATION_PENDING",
    "CONFIRMED",
    "IN_PROGRESS",
  ],
  Closed: [
    "COMPLETED",
    "SETTLED",
    "CANCELLED",
    "REJECTED",
    "EXPIRED",
    "DISPUTED",
  ],
};
export function BookingsPage() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "All"),
    [status, setStatus] = useState(params.get("status") || ""),
    [memberId, setMemberId] = useState(params.get("familyMemberId") || ""),
    [page, setPage] = useState(1);
  const bookings = useCollection<Booking>("/requests");
  const family = useCollection<FamilyMember>("/customer/family-members");
  const list = bookings.data.filter(
    (b) =>
      (tab === "All" ||
        (tab === "Upcoming" &&
          b.scheduledAt &&
          new Date(b.scheduledAt) > new Date() &&
          filters.Active.includes(b.status)) ||
        filters[tab]?.includes(b.status)) &&
      (!status || b.status === status) &&
      (!memberId || b.familyMemberId === memberId),
  );
  return (
    <main className="container narrow stack">
      <div className="row spread wrap">
        <div>
          <h1>My bookings</h1>
          <p className="muted">
            Everything you've booked, for yourself and for family.
          </p>
        </div>
        <Link className="btn lime" to="/discover">
          <Plus size={17} /> New booking
        </Link>
      </div>
      <div className="row spread wrap">
        <div className="segmented">
          {["All", "Active", "Upcoming", "Closed"].map((t) => (
            <button
              className={tab === t ? "selected" : ""}
              key={t}
              onClick={() => {
                setTab(t);
                setStatus("");
                setPage(1);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {(filters[tab] || [...filters.Active, ...filters.Closed]).map(
              (s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ),
            )}
          </select>
        </label>
      </div>
      <label>
        Family member
        <select
          value={memberId}
          onChange={(e) => {
            setMemberId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All recipients</option>
          {family.data.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
          {Array.from(
            new Map(
              bookings.data
                .filter(
                  (b) =>
                    b.familyMemberId &&
                    !family.data.some((f) => f.id === b.familyMemberId),
                )
                .map((b) => [b.familyMemberId!, b.recipientName]),
            ),
          ).map(([id, name]) => (
            <option key={id} value={id}>
              {name} (archived)
            </option>
          ))}
        </select>
      </label>
      <ErrorBox message={family.error} retry={family.reload} />
      <ErrorBox message={bookings.error} retry={bookings.reload} />
      {bookings.loading ? (
        <Loading />
      ) : !list.length ? (
        <Empty title="No bookings here yet">
          <Link className="btn lime" to="/discover">
            Find a provider
          </Link>
        </Empty>
      ) : (
        <>
          {list.slice((page - 1) * 10, page * 10).map((b) => (
            <Card key={b.id} className="booking-row">
              <div className="date-tile">
                <strong>
                  {new Date(b.scheduledAt || b.createdAt).toLocaleDateString(
                    "en-PK",
                    { day: "numeric", timeZone: "Asia/Karachi" },
                  )}
                </strong>
                <span>
                  {new Date(b.scheduledAt || b.createdAt).toLocaleDateString(
                    "en-PK",
                    { month: "short", timeZone: "Asia/Karachi" },
                  )}
                </span>
              </div>
              <div className="grow">
                <div className="row wrap">
                  <h2>{b.service?.name || "Service request"}</h2>
                  <StatusBadge status={b.status} />
                </div>
                <p>{b.description}</p>
                <small className="muted">
                  For {b.recipientName} · {b.provider?.user?.name || "Provider"}{" "}
                  · {date(b.scheduledAt || b.createdAt)}
                </small>
              </div>
              <div className="row wrap booking-actions-row">
                {filters.Closed.includes(b.status) && (
                  <Link
                    className="btn ghost"
                    to={"/bookings/" + b.id + "/rebook"}
                  >
                    <RotateCcw size={16} /> Book again
                  </Link>
                )}
                {b.status === "SETTLED" && <ReceiptButton id={b.id} />}
                <Link className="btn ghost" to={"/bookings/" + b.id}>
                  Details <ArrowUpRight size={16} />
                </Link>
              </div>
            </Card>
          ))}
          <Pagination
            page={page}
            total={list.length}
            limit={10}
            onPage={setPage}
          />
        </>
      )}
    </main>
  );
}
