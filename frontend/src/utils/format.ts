const TZ = "Asia/Karachi";

/** Amounts are PKR minor units (100 = Rs 1). */
export const money = (minor: number | null | undefined) =>
  "Rs " + ((minor ?? 0) / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 });

export const compactMoney = (minor: number) => {
  const rs = minor / 100;
  if (rs >= 1_000_000) return "Rs " + (rs / 1_000_000).toFixed(1) + "M";
  if (rs >= 1_000) return "Rs " + (rs / 1_000).toFixed(rs >= 10_000 ? 0 : 1) + "k";
  return money(minor);
};

export const priceRange = (min: number | null, max: number | null) =>
  min === null && max === null ? null : min !== null && max !== null ? `${money(min)} – ${money(max)}` : money(min ?? max);

/** SNAKE_CASE → "Snake case". */
export const label = (x: string) =>
  x.toLowerCase().replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase());

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-PK", { timeZone: TZ, ...opts });
const dateTimeFmt = fmt({ dateStyle: "medium", timeStyle: "short" });
const dateFmt = fmt({ day: "numeric", month: "short", year: "numeric" });
const timeFmt = fmt({ hour: "numeric", minute: "2-digit" });
const dayFmt = fmt({ weekday: "short", day: "numeric", month: "short" });

export const dateTime = (x: string | null | undefined, fallback = "—") => (x ? dateTimeFmt.format(new Date(x)) : fallback);
export const dateOnly = (x: string | null | undefined) => (x ? dateFmt.format(new Date(x)) : "—");
export const timeOnly = (x: string | Date) => timeFmt.format(new Date(x));
export const dayLabel = (x: string | Date) => dayFmt.format(new Date(x));

export function relative(x: string) {
  const diff = (Date.now() - new Date(x).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return Math.floor(diff / 60) + " min ago";
  if (diff < 86400) return Math.floor(diff / 3600) + " h ago";
  if (diff < 7 * 86400) return Math.floor(diff / 86400) + " d ago";
  return dateOnly(x);
}

export const initials = (x: string) =>
  x.trim().split(/\s+/).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("") || "?";

export const shortId = (id: string) => "#" + id.slice(0, 8).toUpperCase();

export const plural = (n: number, word: string, many = word + "s") => `${n} ${n === 1 ? word : many}`;

export const percent = (x: number | null | undefined) => (x === null || x === undefined ? "—" : Math.round(x * 100) + "%");
