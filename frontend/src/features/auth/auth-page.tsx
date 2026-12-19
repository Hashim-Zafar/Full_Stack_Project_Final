import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, errorText } from "../../api/client";
import type { Session } from "../../types/api";
import { useAuth } from "./auth-context";
import { homeFor } from "../../app/role-routes";
import { Card, ErrorBox } from "../../components/ui";
export function AuthPage({ register = false }: { register?: boolean }) {
  const { signIn } = useAuth(),
    navigate = useNavigate(),
    location = useLocation();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const body = Object.fromEntries(f);
      if (register && !body.phone) delete body.phone;
      const session = await api<Session>(
        register ? "/auth/register" : "/auth/login",
        "POST",
        body,
      );
      signIn(session);
      const next = location.state?.from;
      const validNext =
        typeof next === "string" &&
        next.startsWith("/") &&
        !next.startsWith("//");
      navigate(
        session.user.role === "CUSTOMER" && validNext
          ? next
          : homeFor(session.user.role),
        { replace: true },
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <Card>
        <h1>{register ? "Create an account" : "Welcome back"}</h1>
        <p className="muted">
          {register
            ? "Find help for yourself or your family."
            : "Sign in to manage your services and bookings."}
        </p>
        <form className="stack" onSubmit={submit}>
          {register && (
            <>
              <label>
                Name
                <input name="name" required minLength={2} />
              </label>
              <label>
                Phone (optional)
                <input name="phone" type="tel" />
              </label>
              <label>
                Account type
                <select
                  name="role"
                  defaultValue={
                    new URLSearchParams(location.search).get("role") ===
                    "PROVIDER"
                      ? "PROVIDER"
                      : "CUSTOMER"
                  }
                >
                  <option value="CUSTOMER">Customer</option>
                  <option value="PROVIDER">Service provider</option>
                </select>
              </label>
            </>
          )}
          <label>
            Email
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength={register ? 8 : 1}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </label>
          <ErrorBox message={error} />
          <button disabled={busy} className="btn lime">
            {busy ? "Please wait…" : register ? "Register" : "Sign in"}
          </button>
        </form>
        <p>
          {register ? "Already registered?" : "New here?"}{" "}
          <Link to={register ? "/login" : "/register"}>
            {register ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </Card>
    </main>
  );
}
