import { TimeWindow } from '../types/time-window';

export function windowFrom(start: Date, durationMinutes: number): TimeWindow {
  return { start, end: new Date(start.getTime() + durationMinutes * 60_000) };
}

/** Half-open intervals overlap when each one starts before the other ends. */
export function windowsOverlap(a: TimeWindow, b: TimeWindow): boolean {
  return a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime();
}
