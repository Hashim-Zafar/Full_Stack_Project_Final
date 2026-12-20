import { Link, Navigate, useLocation } from "react-router-dom";
import { Clock3, MailCheck, ShieldCheck } from "lucide-react";
import { Badge } from "../../components/ui";
import { dateTime, shortId } from "../../utils/format";

type State = { email: string; businessType: string; submittedAt: string; reference: string };

/** Confirmation + pending-approval explanation after a successful application. */
export function SubmittedPage() {
  const state = useLocation().state as State | null;
  if (!state) return <Navigate to="/apply" replace />;
  const steps = [
    { icon: MailCheck, title: "Application received", text: `Submitted ${dateTime(state.submittedAt)}.`, done: true },
    { icon: ShieldCheck, title: "Platform manager review", text: "We check your details and demo documents. Approval or a rejection reason is recorded.", done: false },
    { icon: Clock3, title: "Sign in and go online", text: `Once approved, sign in with ${state.email}. Your workspace starts offline until you switch on.`, done: false },
  ];
  return (
    <div className="auth-card">
      <div className="stack-sm">
        <Badge tone="warn">Pending approval</Badge>
        <h1>Thanks — your application is in!</h1>
        <p className="muted">
          Reference <span className="mono">{shortId(state.reference)}</span> · {state.businessType === "TEAM" ? "Team business" : "Independent professional"}
        </p>
      </div>
      <ol className="timeline">
        {steps.map(({ icon: Icon, title, text, done }) => (
          <li key={title}>
            <span className="dot" style={done ? { background: "var(--lime)" } : undefined} />
            <div>
              <strong className="row">
                <Icon size={16} /> {title}
              </strong>
              <p className="muted small">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="muted small">You cannot sign in until the application is approved. Email notifications are disabled in this demo, so check back with the platform manager.</p>
      <div className="row wrap">
        <Link className="btn primary" to="/login">
          Go to sign in
        </Link>
        <Link className="btn ghost" to="/">
          Back to home
        </Link>
      </div>
    </div>
  );
}
