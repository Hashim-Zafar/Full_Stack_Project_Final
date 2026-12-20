import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export function PageHeader({ title, description, actions, back, eyebrow }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { to: string; label: string }; eyebrow?: ReactNode }) {
  const backLink = back && (
    <Link className="back-link" to={back.to}>
      <ArrowLeft size={16} /> {back.label}
    </Link>
  );
  if (!title)
    return (
      <div className="row spread wrap">
        {backLink ?? <span />}
        {actions && <div className="row wrap">{actions}</div>}
      </div>
    );
  return (
    <div className="stack-sm">
      {backLink}
      <div className="page-head">
        <div style={{ minWidth: 0 }}>
          {eyebrow && (
            <div className="eyebrow" style={{ marginBottom: 6 }}>
              {eyebrow}
            </div>
          )}
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="actions">{actions}</div>}
      </div>
    </div>
  );
}
