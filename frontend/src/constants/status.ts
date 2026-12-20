import type { BookingStatus } from "../types";

export type Tone = "neutral" | "lime" | "info" | "warn" | "danger" | "success" | "dark";

export const STATUS_META: Record<BookingStatus, { label: string; tone: Tone; customerHint: string }> = {
  REQUESTED: { label: "Requested", tone: "warn", customerHint: "Waiting for the provider to respond." },
  ACCEPTED: { label: "Accepted", tone: "info", customerHint: "Your provider accepted and will set off soon." },
  EN_ROUTE: { label: "On the way", tone: "info", customerHint: "Your provider is travelling to the address." },
  INSPECTING: { label: "Inspecting", tone: "info", customerHint: "The problem is being inspected." },
  QUOTATION_PENDING: { label: "Quote pending", tone: "warn", customerHint: "A quotation is waiting for your decision." },
  CONFIRMED: { label: "Confirmed", tone: "lime", customerHint: "You approved the quotation. Work will begin." },
  IN_PROGRESS: { label: "In progress", tone: "lime", customerHint: "Work is under way." },
  COMPLETED: { label: "Completed", tone: "success", customerHint: "Work is done. Confirm and settle payment." },
  SETTLED: { label: "Settled", tone: "success", customerHint: "Paid and closed. Thank you!" },
  DISPUTED: { label: "Disputed", tone: "danger", customerHint: "A platform manager is reviewing a dispute." },
  CANCELLED: { label: "Cancelled", tone: "neutral", customerHint: "This booking was cancelled." },
  REJECTED: { label: "Declined", tone: "neutral", customerHint: "The provider could not take this booking." },
  EXPIRED: { label: "Expired", tone: "neutral", customerHint: "No response in time; the request expired." },
};

export const ACTIVE_STATUSES: BookingStatus[] = ["ACCEPTED", "EN_ROUTE", "INSPECTING", "QUOTATION_PENDING", "CONFIRMED", "IN_PROGRESS"];
export const CLOSED_STATUSES: BookingStatus[] = ["CANCELLED", "REJECTED", "EXPIRED"];
export const DONE_STATUSES: BookingStatus[] = ["COMPLETED", "SETTLED"];

/** The happy-path order used for the progress tracker. */
export const PROGRESS_STEPS: { status: BookingStatus; label: string }[] = [
  { status: "REQUESTED", label: "Requested" },
  { status: "ACCEPTED", label: "Accepted" },
  { status: "EN_ROUTE", label: "On the way" },
  { status: "INSPECTING", label: "Inspection" },
  { status: "CONFIRMED", label: "Quote approved" },
  { status: "IN_PROGRESS", label: "Work" },
  { status: "COMPLETED", label: "Completed" },
  { status: "SETTLED", label: "Paid" },
];

export const ALL_STATUSES = Object.keys(STATUS_META) as BookingStatus[];

export const GENERIC_TONE: Record<string, Tone> = {
  PENDING: "warn",
  APPROVED: "success",
  REJECTED: "danger",
  SUSPENDED: "danger",
  ACTIVE: "success",
  INACTIVE: "neutral",
  OPEN: "warn",
  RESOLVED: "success",
  SENT: "success",
  FAILED: "danger",
  SKIPPED: "neutral",
  PROCESSING: "info",
  SUPERSEDED: "neutral",
  SETTLED: "success",
};
