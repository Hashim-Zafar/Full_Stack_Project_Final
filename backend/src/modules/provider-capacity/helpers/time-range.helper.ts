import { TimeRange } from '../types/capacity.types';

export function rangeFrom(start: Date, minutes: number): TimeRange {
  return { start, end: new Date(start.getTime() + minutes * 60_000) };
}

/** Half-open ranges: touching ends do not overlap. */
export function rangesOverlap(a: TimeRange, b: TimeRange): boolean {
  return a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime();
}
