import type { ReactNode } from "react";
import { Card, ErrorBox, Loading } from "./ui";
import { label } from "../utils/format";
export function PortalHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="row spread wrap portal-heading">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Metrics({
  items,
}: {
  items: { name: string; value: ReactNode; accent?: boolean }[];
}) {
  return (
    <div className="metrics">
      {items.map((i) => (
        <Card key={i.name} className={i.accent ? "metric accent" : "metric"}>
          <small>{i.name}</small>
          <strong>{i.value}</strong>
        </Card>
      ))}
    </div>
  );
}
export function Bars({
  title,
  rows,
  format = (v: number) => String(v),
}: {
  title: string;
  rows: { label: string; value: number }[];
  format?: (v: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Card>
      <h2>{title}</h2>
      {!rows.some((r) => r.value > 0) ? (
        <p className="muted">No data yet.</p>
      ) : (
        rows.map((r) => (
          <div className="bar-row" key={r.label}>
            <div className="row spread">
              <span>{label(r.label)}</span>
              <b>{format(r.value)}</b>
            </div>
            <div className="bar-track">
              <div style={{ width: (100 * r.value) / max + "%" }} />
            </div>
          </div>
        ))
      )}
    </Card>
  );
}
export function Feedback({
  error,
  success,
}: {
  error: string;
  success?: string;
}) {
  return (
    <>
      <ErrorBox message={error} />
      {success && (
        <p role="status" className="success-message">
          {success}
        </p>
      )}
    </>
  );
}
export function ResourceState({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error: string;
  retry: () => void;
}) {
  return (
    <>
      {loading && <Loading />}
      <ErrorBox message={error} retry={retry} />
    </>
  );
}
