export const DAYS = [
  { value: 1, short: "Mon", long: "Monday" },
  { value: 2, short: "Tue", long: "Tuesday" },
  { value: 3, short: "Wed", long: "Wednesday" },
  { value: 4, short: "Thu", long: "Thursday" },
  { value: 5, short: "Fri", long: "Friday" },
  { value: 6, short: "Sat", long: "Saturday" },
  { value: 0, short: "Sun", long: "Sunday" },
];

export const dayName = (dow: number) => DAYS.find((d) => d.value === dow)?.long ?? "";

export const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240, 360, 480];

export const durationLabel = (m: number) =>
  m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;

export const MAX_SCHEDULE_AHEAD_DAYS = 60;
export const MAX_CALENDAR_DAYS = 62;
