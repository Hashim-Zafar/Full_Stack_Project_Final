import { Link } from "react-router-dom";
import { useAuth } from "../features/auth/auth-context";
import { Brand } from "./brand";

export function SiteFooter() {
  const { user } = useAuth();
  // Signed-in customers get a slim footer; the marketing links are for visitors.
  if (user)
    return (
      <footer className="site-footer slim on-dark">
        <div className="footer-base">
          <span>© Haazir · Islamabad · Rawalpindi</span>
          <span>Demonstration platform · fictional people, documents and payments</span>
        </div>
      </footer>
    );
  return (
    <footer className="site-footer on-dark">
      <div className="footer-grid">
        <div className="stack-sm footer-brand">
          <Brand />
          <p>Trusted home services across Islamabad and Rawalpindi — book, track, approve and pay in one place.</p>
        </div>
        <div className="footer-col">
          <strong>Customers</strong>
          <Link to="/discover">Find a service</Link>
          <Link to="/register">Create an account</Link>
          <Link to="/login">Sign in</Link>
        </div>
        <div className="footer-col">
          <strong>Professionals</strong>
          <Link to="/apply">Apply as a provider</Link>
          <Link to="/apply">Register a team</Link>
          <Link to="/login">Provider sign-in</Link>
        </div>
        <div className="footer-col">
          <strong>Cities</strong>
          <span>Islamabad</span>
          <span>Rawalpindi</span>
        </div>
      </div>
      <div className="footer-base">
        <span>© Haazir</span>
        <span>University demonstration platform · fictional people, documents and payments</span>
      </div>
    </footer>
  );
}
