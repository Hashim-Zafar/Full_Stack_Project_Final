import { useState } from "react";
import { LogOut, Save } from "lucide-react";
import { api, errorText } from "../../api/client";
import type { User } from "../../types";
import { ActionFeedback, Avatar, Badge, Card, CardHead, Field, PageHeader } from "../../components/ui";
import { label } from "../../utils/format";
import { firstError, focusFirstInvalid, phoneError, required } from "../../validation/common";
import { useAuth } from "../auth/auth-context";

/** Name and phone for any role (PATCH /users/me). Email and role are fixed. */
export function AccountPage({ inPortal }: { inPortal?: boolean }) {
  const { user, update, logout } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [touched, setTouched] = useState(false);
  const errors = { name: required(name, "Name", 2, 100), phone: phoneError(phone) };
  if (!user) return null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (firstError(...Object.values(errors))) { setSuccess(""); setError(""); return focusFirstInvalid(e.currentTarget as HTMLFormElement); }
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const saved = await api<User>("/users/me", "PATCH", { name: name.trim(), phone: phone.trim() || null });
      update({ ...user!, ...saved });
      setSuccess("Profile updated.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={inPortal ? "stack-lg" : "page narrow"}>
      <PageHeader title="Account" description="Your personal sign-in profile." />
      <Card>
        <div className="row-top" style={{ marginBottom: 18 }}>
          <Avatar name={user.name} size="lg" />
          <div className="stack-sm" style={{ gap: 4 }}>
            <strong>{user.name}</strong>
            <span className="muted small">{user.email}</span>
            <Badge tone="dark" plain>
              {label(user.role === "ADMIN" ? "PLATFORM_MANAGER" : user.role)}
            </Badge>
          </div>
        </div>
        <form className="stack" onSubmit={save} noValidate>
          <CardHead title="Contact details" />
          <div className="form-grid">
            <Field label="Full name" error={touched ? errors.name ?? undefined : undefined}>
              <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Phone" error={touched ? errors.phone ?? undefined : undefined} hint="Optional">
              <input type="tel" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Field label="Email" hint="Email cannot be changed.">
              <input value={user.email} disabled />
            </Field>
          </div>
          <ActionFeedback error={error} success={success} />
          <div className="form-actions">
            <button type="button" className="btn ghost" onClick={logout}>
              <LogOut size={16} /> Sign out
            </button>
            <button className="btn primary" disabled={busy}>
              <Save size={16} /> {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </Card>
    </main>
  );
}
