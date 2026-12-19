/** Any weekly slot shape: provider hours and employee hours share this rule (Asia/Karachi). */
export interface WeeklyHoursSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export function fitsWeeklyHours(
  hours: ReadonlyArray<WeeklyHoursSlot>,
  date: Date,
  duration: number,
) {
  if (!Number.isFinite(date.getTime()) || !Number.isFinite(duration) || duration <= 0) return false;
  const local = new Date(date.getTime() + 5 * 60 * 60 * 1000);
  const start =
    local.getUTCHours() * 60 +
    local.getUTCMinutes() +
    local.getUTCSeconds() / 60 +
    local.getUTCMilliseconds() / 60000;
  const end = start + duration;
  const mins = (time: string) => Number(time.split(':')[0]) * 60 + Number(time.split(':')[1]);
  const windows = hours
    .filter((h) => h.dayOfWeek === local.getUTCDay())
    .map((h) => ({ start: mins(h.startTime), end: mins(h.endTime) }))
    .sort((a, b) => a.start - b.start);
  let covered = start;
  for (const window of windows) {
    if (window.end <= covered) continue;
    if (window.start > covered) break;
    covered = window.end;
    if (covered >= end) return true;
  }
  return false;
}
