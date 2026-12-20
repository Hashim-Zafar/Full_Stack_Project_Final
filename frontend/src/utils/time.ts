/**
 * Pakistan has no daylight saving: Asia/Karachi is always UTC+05:00. All schedule
 * inputs use <input type="datetime-local"> values interpreted as Pakistan time.
 */
const OFFSET_MS = 5 * 3600_000;

/** "2027-01-04T10:00" (Pakistan) → ISO with explicit offset accepted by the API. */
export const karachiIso = (local: string) => local + ":00+05:00";

export const isValidLocal = (local: string) => !!local && Number.isFinite(new Date(karachiIso(local)).getTime());

export const localToDate = (local: string) => new Date(karachiIso(local));

/** Date → "YYYY-MM-DDTHH:mm" in Pakistan time (for datetime-local inputs). */
export function toLocalInput(d: Date) {
  return new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 16);
}

/** Pakistan calendar day (YYYY-MM-DD) of an instant. */
export const karachiDay = (d: Date | string) => new Date(new Date(d).getTime() + OFFSET_MS).toISOString().slice(0, 10);

/** Midnight Pakistan time for a YYYY-MM-DD day, as an instant. */
export const dayStart = (day: string) => new Date(day + "T00:00:00+05:00");

export const addDays = (day: string, n: number) => karachiDay(new Date(dayStart(day).getTime() + n * 86400_000 + 1));

/** Monday-based week start (YYYY-MM-DD) containing the given day. */
export function weekStart(day: string) {
  const dow = new Date(day + "T12:00:00Z").getUTCDay();
  return addDays(day, -((dow + 6) % 7));
}

export const todayKarachi = () => karachiDay(new Date());

/** "08:00:00" → "08:00". */
export const hhmm = (t: string) => t.slice(0, 5);

export const minutesOf = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** A fresh datetime-local value N hours from now, rounded up to 15 minutes. */
export function suggestedSlot(hoursAhead = 2) {
  const d = new Date(Date.now() + hoursAhead * 3600_000);
  d.setUTCMinutes(Math.ceil(d.getUTCMinutes() / 15) * 15, 0, 0);
  return toLocalInput(d);
}
