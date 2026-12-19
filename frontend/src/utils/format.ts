export const money = (n: number) =>
  "PKR " + (n / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 });
export const label = (x: string) =>
  x
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/^./, (s) => s.toUpperCase());
export const date = (x: string | null) =>
  x
    ? new Intl.DateTimeFormat("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Karachi",
      }).format(new Date(x))
    : "As soon as possible";
export const initials = (x: string) =>
  x
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
export const karachiIso = (local: string) =>
  new Date(local + "+05:00").toISOString();
