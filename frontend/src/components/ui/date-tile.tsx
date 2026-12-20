import { Zap } from "lucide-react";

const part = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", ...o }).format(d);

/** Calendar-style tile: month + day for scheduled visits, a bolt for "as soon as possible". */
export function DateTile({ date, immediate }: { date: string | null; immediate?: boolean }) {
  if (immediate || !date)
    return (
      <span className="date-tile now" aria-label="As soon as possible">
        <Zap size={16} />
        <small>Now</small>
      </span>
    );
  const d = new Date(date);
  return (
    <span className="date-tile" aria-label={part(d, { dateStyle: "medium" })}>
      <small>{part(d, { month: "short" })}</small>
      <strong>{part(d, { day: "numeric" })}</strong>
    </span>
  );
}
