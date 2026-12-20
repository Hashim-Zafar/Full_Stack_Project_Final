import { GENERIC_TONE, STATUS_META, type Tone } from "../../constants/status";
import type { BookingStatus } from "../../types";
import { label } from "../../utils/format";

export function Badge({ children, tone = "neutral", plain }: { children: React.ReactNode; tone?: Tone; plain?: boolean }) {
  return <span className={["badge", tone !== "neutral" && tone, plain && "plain"].filter(Boolean).join(" ")}>{children}</span>;
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const meta = STATUS_META[status];
  return <Badge tone={meta?.tone ?? "neutral"}>{meta?.label ?? label(status)}</Badge>;
}

/** For verification, account, email, dispute and quotation statuses. */
export function ToneBadge({ value }: { value: string }) {
  return <Badge tone={GENERIC_TONE[value] ?? "neutral"}>{label(value)}</Badge>;
}
