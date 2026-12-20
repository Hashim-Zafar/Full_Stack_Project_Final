import { Outlet } from "react-router-dom";
import { Brand } from "./brand";

/** Split screen for sign-in, sign-up and the provider application. */
export function AuthLayout() {
  return (
    <div className="auth-shell">
      <aside className="auth-art on-dark">
        <Brand />
        <div className="stack">
          <h2>
            Trusted help at home, <em>haazir</em> when you need it.
          </h2>
          <p>Verified plumbers, electricians and mechanics across Islamabad and Rawalpindi, with transparent quotations and simulated payments.</p>
        </div>
        <span className="muted small">Demonstration platform · fictional people and documents only</span>
        <div className="ring" aria-hidden="true" />
      </aside>
      <main className="auth-panel">
        <Outlet />
      </main>
    </div>
  );
}
