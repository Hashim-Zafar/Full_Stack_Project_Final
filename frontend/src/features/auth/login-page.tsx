import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { api, errorText } from "../../api/client";
import type { Session } from "../../types";
import { ActionFeedback, Alert, Field } from "../../components/ui";
import { homeFor } from "../../app/role-routes";
import { emailError } from "../../validation/common";
import { useAuth } from "./auth-context";

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const invalid = emailError(email) || (!password ? "Enter your password." : null);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError("");
    try {
      const session = await api<Session>("/auth/login", "POST", { email: email.trim(), password });
      signIn(session);
      const home = homeFor(session.user.role);
      // Only return to a deep link inside the user's own area.
      const back = from && (session.user.role !== "CUSTOMER" ? from.startsWith(home) : !from.startsWith("/provider") && !from.startsWith("/admin"));
      navigate(back ? from! : home, { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-card" onSubmit={submit} noValidate>
      <div className="stack-sm">
        <span className="eyebrow">Welcome back</span>
        <h1>Sign in to Haazir</h1>
        <p className="muted">Customers, providers and platform managers all sign in here.</p>
      </div>
      <Field label="Email">
        <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Password">
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </Field>
      <ActionFeedback error={error} />
      <button className="btn primary lg block" disabled={busy}>
        <LogIn size={18} /> {busy ? "Signing in…" : "Sign in"}
      </button>
      <Alert kind="info">Applied to become a provider? You can sign in once a platform manager approves your application.</Alert>
      <p className="switcher">
        New here? <Link to="/register">Create a customer account</Link> · <Link to="/apply">Apply as a provider</Link>
      </p>
    </form>
  );
}
