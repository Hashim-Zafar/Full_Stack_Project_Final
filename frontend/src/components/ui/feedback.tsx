import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, RefreshCw, TriangleAlert } from "lucide-react";

type Kind = "error" | "success" | "info" | "warn" | "lime";
const ICONS = { error: AlertCircle, success: CheckCircle2, info: Info, warn: TriangleAlert, lime: Info };

export function Alert({ kind = "info", children, action }: { kind?: Kind; children: ReactNode; action?: ReactNode }) {
  const Icon = ICONS[kind];
  return (
    <div className={"alert " + kind} role={kind === "error" ? "alert" : "status"}>
      <Icon size={18} />
      <div className="grow">{children}</div>
      {action}
    </div>
  );
}

export function ErrorAlert({ message, retry }: { message?: string; retry?: () => void }) {
  if (!message) return null;
  return (
    <Alert
      kind="error"
      action={
        retry && (
          <button type="button" className="btn ghost sm" onClick={retry}>
            <RefreshCw size={14} /> Retry
          </button>
        )
      }
    >
      {message}
    </Alert>
  );
}

/** Inline result of a form or button action. */
export function ActionFeedback({ error, success }: { error?: string; success?: string }) {
  return (
    <>
      {error && <Alert kind="error">{error}</Alert>}
      {success && <Alert kind="success">{success}</Alert>}
    </>
  );
}
