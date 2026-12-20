import { useState } from "react";
import { api, errorText } from "../../../api/client";
import { useToast } from "../../../components/ui";
import { useProvider } from "../provider-context";

/** Accepting immediate work. Team providers need an on-call employee (server-enforced). */
export function OnlineToggle() {
  const { profile, setProfile } = useProvider();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const approved = profile.verificationStatus === "APPROVED";

  async function toggle() {
    const next = !profile.isOnline;
    setBusy(true);
    try {
      await api("/providers/me/availability-status", "PATCH", { isOnline: next });
      setProfile({ ...profile, isOnline: next });
      toast(next ? "You’re online and can receive immediate requests." : "You’re offline. Scheduled bookings still work.");
    } catch (e) {
      toast(errorText(e), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button className={"online-toggle" + (profile.isOnline ? " on" : "")} disabled={busy || !approved} onClick={toggle} title={approved ? "Toggle immediate requests" : "Available after verification"} aria-pressed={profile.isOnline}>
      <span className="dot" />
      <span>{profile.isOnline ? "Online" : "Offline"}</span>
    </button>
  );
}
