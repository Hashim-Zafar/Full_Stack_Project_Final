import { PasswordInput } from "../../components/ui/password-input";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { api, errorText } from "../../api/client";
import type { Session } from "../../types";
import { ActionFeedback, Field } from "../../components/ui";
import { confirmPasswordError, emailError, firstError, focusFirstInvalid, passwordError, phoneError, required } from "../../validation/common";
import { useAuth } from "./auth-context";

/** Customer-only sign-up. Providers use the application wizard instead. */
export function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const errors = {
    name: required(form.name, "Name", 2, 100),
    email: emailError(form.email),
    password: passwordError(form.password),
    phone: phoneError(form.phone),
    confirm: confirmPasswordError(form.confirm, form.password),
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (firstError(...Object.values(errors))) return focusFirstInvalid(e.currentTarget as HTMLFormElement);
    setBusy(true);
    setError("");
    try {
      const session = await api<Session>("/auth/register", "POST", {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
        role: "CUSTOMER",
      });
      signIn(session);
      navigate("/discover", { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const show = (k: keyof typeof errors) => (touched ? errors[k] ?? undefined : undefined);
  return (
    <form className="auth-card" onSubmit={submit} noValidate>
      <div className="stack-sm">
        <span className="eyebrow">Customer account</span>
        <h1>Book trusted help in minutes</h1>
        <p className="muted">Create an account to book services for yourself or someone you care for.</p>
      </div>
      <Field label="Full name" error={show("name")}>
        <input autoComplete="name" value={form.name} onChange={set("name")} />
      </Field>
      <div className="form-grid">
        <Field label="Email" error={show("email")}>
          <input type="email" autoComplete="email" value={form.email} onChange={set("email")} />
        </Field>
        <Field label="Phone (optional)" error={show("phone")}>
          <input type="tel" autoComplete="tel" maxLength={30} value={form.phone} onChange={set("phone")} placeholder="0300-0000000" />
        </Field>
        <Field label="Password" error={show("password")} hint="8–72 characters">
          <PasswordInput autoComplete="new-password" value={form.password} onChange={set("password")} />
        </Field>
        <Field label="Confirm password" error={show("confirm")}>
          <PasswordInput autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />
        </Field>
      </div>
      <ActionFeedback error={error} />
      <button className="btn primary lg block" disabled={busy}>
        <UserPlus size={18} /> {busy ? "Creating account…" : "Create account"}
      </button>
      <p className="switcher">
        Already registered? <Link to="/login">Sign in</Link> · Offering a service? <Link to="/apply">Apply as a provider</Link>
      </p>
    </form>
  );
}
