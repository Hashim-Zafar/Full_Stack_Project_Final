/**
 * Start of a "last N days" window, rounded to the start of the current Pakistan day
 * so the value (and therefore the request URL) is stable across re-renders.
 */
export function sinceDays(days: number | "all"): string | undefined {
  if (days === "all") return undefined;
  const today = new Date(new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10) + "T00:00:00+05:00");
  return new Date(today.getTime() - days * 86400_000).toISOString();
}
