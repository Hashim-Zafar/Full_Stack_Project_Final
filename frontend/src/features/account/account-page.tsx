import { useState, type FormEvent } from "react";
import { api, errorText } from "../../api/client";
import { useResource } from "../../api/use-resource";
import { useAuth } from "../auth/auth-context";
import { Card, ErrorBox, Loading } from "../../components/ui";
import { LocationPicker } from "../../components/location-picker";
import type { Address, Location, Page, User } from "../../types/api";
import { defaultSearch } from "../customer/search-state";
export function AccountPage() {
  const { user, update, logout } = useAuth(),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [busy, setBusy] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    const f = new FormData(e.currentTarget);
    try {
      const u = await api<User>("/users/me", "PATCH", {
        name: f.get("name"),
        phone: f.get("phone") || null,
      });
      update(u);
      setSuccess("Profile updated.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="container narrow stack">
      <h1>Account settings</h1>
      <Card>
        <h2>Personal information</h2>
        <form className="stack" onSubmit={save}>
          <label>
            Name
            <input
              name="name"
              defaultValue={user?.name}
              required
              minLength={2}
            />
          </label>
          <label>
            Email
            <input value={user?.email || ""} readOnly />
          </label>
          <label>
            Phone
            <input name="phone" defaultValue={user?.phone || ""} />
          </label>
          <ErrorBox message={error} />
          {success && <p role="status">{success}</p>}
          <button className="btn lime" disabled={busy}>
            Save changes
          </button>
        </form>
      </Card>
      {user?.role === "CUSTOMER" ? (
        <Addresses />
      ) : (
        <Card>
          <p>
            The {user?.role.toLowerCase()} portal is not included in the
            customer prototype phase.
          </p>
        </Card>
      )}
      <button className="btn ghost" onClick={logout}>
        Sign out
      </button>
    </main>
  );
}
function Addresses() {
  const data = useResource<Page<Address>>("/addresses?limit=100"),
    [editing, setEditing] = useState<string | null>(null),
    [show, setShow] = useState(false),
    [name, setName] = useState(""),
    [value, setValue] = useState<Location>(defaultSearch),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  function start(a?: Address) {
    setEditing(a?.id || null);
    setName(a?.label || "");
    setValue(a || defaultSearch);
    setShow(true);
    setError("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(
        "/addresses" + (editing ? "/" + editing : ""),
        editing ? "PATCH" : "POST",
        {
          label: name,
          address: value.address,
          city: value.city,
          latitude: value.latitude,
          longitude: value.longitude,
        },
      );
      setShow(false);
      data.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    if (!window.confirm("Remove this saved address?")) return;
    setBusy(true);
    try {
      await api("/addresses/" + id, "DELETE");
      data.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <div className="row spread">
        <h2>Saved addresses</h2>
        <button className="btn lime" onClick={() => start()}>
          Add address
        </button>
      </div>
      <ErrorBox message={error || data.error} />
      {data.loading ? (
        <Loading />
      ) : (
        data.data?.items.map((a) => (
          <div className="line row spread wrap" key={a.id}>
            <div>
              <b>{a.label}</b>
              <p>{a.address}</p>
            </div>
            <div className="row">
              <button
                className="btn ghost"
                disabled={busy}
                onClick={() => start(a)}
              >
                Edit
              </button>
              <button
                className="btn danger"
                disabled={busy}
                onClick={() => remove(a.id)}
              >
                Remove
              </button>
            </div>
          </div>
        ))
      )}
      {!data.loading && !data.data?.items.length && (
        <p className="muted">
          Save a home or family address for faster bookings.
        </p>
      )}
      {show && (
        <form className="stack" onSubmit={save}>
          <label>
            Address label
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
            />
          </label>
          <LocationPicker value={value} onChange={setValue} />
          <div className="row">
            <button
              type="button"
              className="btn ghost"
              onClick={() => setShow(false)}
            >
              Cancel
            </button>
            <button disabled={busy} className="btn lime">
              Save address
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}
