import type { ReactNode } from "react";
import { AlertCircle, Check, RefreshCw } from "lucide-react";
import { initials, label } from "../utils/format";
export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={"card " + className}>{children}</section>;
}
export function Avatar({
  name,
  large = false,
}: {
  name: string;
  large?: boolean;
}) {
  return (
    <span className={"avatar " + (large ? "large" : "")}>{initials(name)}</span>
  );
}
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={"chip status " + status.toLowerCase()}>
      {label(status)}
    </span>
  );
}
export function Verified() {
  return (
    <span className="chip verified">
      <Check size={13} /> Verified
    </span>
  );
}
export function ErrorBox({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return message ? (
    <div role="alert" className="error">
      <AlertCircle size={18} />
      <span>{message}</span>
      {retry && (
        <button className="btn ghost" onClick={retry}>
          <RefreshCw size={14} /> Retry
        </button>
      )}
    </div>
  ) : null;
}
export function Loading() {
  return (
    <div className="skeletons" role="status" aria-label="Loading">
      {[1, 2, 3].map((n) => (
        <div key={n} />
      ))}
    </div>
  );
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <Card className="empty">
      <h2>{title}</h2>
      {children}
    </Card>
  );
}
export function Pagination({
  page,
  total,
  limit,
  onPage,
}: {
  page: number;
  total: number;
  limit: number;
  onPage: (n: number) => void;
}) {
  return (
    <div className="row spread">
      <span className="muted">
        {total
          ? (page - 1) * limit +
            1 +
            "–" +
            Math.min(page * limit, total) +
            " of " +
            total
          : "0 results"}
      </span>
      <div className="row">
        <button
          className="btn ghost"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <span>{page}</span>
        <button
          className="btn ghost"
          disabled={page * limit >= total}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
