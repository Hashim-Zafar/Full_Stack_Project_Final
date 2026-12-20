import { initials } from "../../utils/format";

export function Avatar({ name, size, lime, square }: { name: string; size?: "sm" | "lg"; lime?: boolean; square?: boolean }) {
  return <span className={["avatar", size, lime && "lime", square && "square"].filter(Boolean).join(" ")} aria-hidden="true">{initials(name)}</span>;
}
