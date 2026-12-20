import { Link } from "react-router-dom";

export function Brand({ to = "/" }: { to?: string }) {
  return (
    <Link className="brand" to={to} aria-label="Haazir home">
      <span className="brand-mark">h</span>
      haazir
    </Link>
  );
}
