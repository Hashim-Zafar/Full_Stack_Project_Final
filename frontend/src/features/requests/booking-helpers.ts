import type { AssignedEmployee, Booking, BookingStatus } from "../../types";

/** Status the booking was in before the latest quotation pause (revision during work vs. first quote). */
export function pausedFrom(b: Booking): BookingStatus | null | undefined {
  return [...(b.history ?? [])].reverse().find((h) => h.newStatus === "QUOTATION_PENDING")?.previousStatus;
}

export const isRevisionPause = (b: Booking) => b.status === "QUOTATION_PENDING" && pausedFrom(b) === "IN_PROGRESS";

export function employeeName(e: AssignedEmployee | null | undefined): string | null {
  if (!e) return null;
  return "firstName" in e ? e.firstName : e.name;
}

export const acceptedAt = (b: Booking) => b.history?.find((h) => h.newStatus === "ACCEPTED")?.createdAt ?? null;
