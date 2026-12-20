import type { WorkingSlot } from "../types";
import { dayName } from "../constants/schedule";

/** Mirrors the API rules: end after start, no overlaps on the same day. */
export function validateHours(slots: WorkingSlot[], { required = true } = {}): string | null {
  if (required && slots.length === 0) return "Add at least one working period.";
  if (slots.length > 56) return "Too many working periods (maximum 56).";
  const sorted = [...slots].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime));
  for (let i = 0; i < sorted.length; i++) {
    const s = sorted[i];
    if (!/^\d{2}:\d{2}$/.test(s.startTime) || !/^\d{2}:\d{2}$/.test(s.endTime)) return `${dayName(s.dayOfWeek)}: enter both times.`;
    if (s.startTime >= s.endTime) return `${dayName(s.dayOfWeek)}: hours must end after they start.`;
    const prev = sorted[i - 1];
    if (prev && prev.dayOfWeek === s.dayOfWeek && prev.endTime > s.startTime) return `${dayName(s.dayOfWeek)}: periods overlap.`;
  }
  return null;
}

export const normalizeHours = (slots: WorkingSlot[]) =>
  slots.map((s) => ({ dayOfWeek: s.dayOfWeek, startTime: s.startTime.slice(0, 5), endTime: s.endTime.slice(0, 5) }));
