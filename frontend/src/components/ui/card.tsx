import type { ReactNode } from "react";

type CardProps = { children: ReactNode; className?: string; variant?: "dark" | "lime" | "soft"; flush?: boolean; as?: "section" | "div" | "article" };

export function Card({ children, className = "", variant, flush, as: Tag = "section" }: CardProps) {
  return <Tag className={["card", variant, flush && "flush", className].filter(Boolean).join(" ")}>{children}</Tag>;
}

export function CardHead({ title, description, action, icon }: { title: ReactNode; description?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card-head">
      <div className="row-top" style={{ minWidth: 0 }}>
        {icon}
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
