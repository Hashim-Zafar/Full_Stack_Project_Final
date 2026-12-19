import { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useResource } from "../../api/use-resource";
import { api, errorText } from "../../api/client";
import { useAuth } from "../auth/auth-context";
import {
  useSearchState,
  validSearch,
  serialize,
} from "../customer/search-state";
import { TimingFields } from "../customer/timing-fields";
import { SavedLocation } from "../../components/saved-location";
import { Avatar, Card, ErrorBox, Loading } from "../../components/ui";
import type { Provider, Search } from "../../types/api";
import { karachiIso, money } from "../../utils/format";
import { uploadProblem } from "./upload";
export function CreateBooking() {
  const { id } = useParams(),
    { user } = useAuth(),
    { state } = useSearchState(),
    navigate = useNavigate();
  const provider = useResource<Provider>("/providers/" + id);
  const [draft, setDraft] = useState<Search>(state),
    [step, setStep] = useState(0),
    [self, setSelf] = useState(true),
    [name, setName] = useState(user?.name || ""),
    [phone, setPhone] = useState(user?.phone || ""),
    [description, setDescription] = useState(""),
    [files, setFiles] = useState<File[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const p = provider.data,
    o = p?.offerings.find((o) => o.serviceId === draft.serviceId);
  async function next() {
    setError("");
    if (step === 0 && name.trim().length < 2) {
      setError("Enter the recipient’s name.");
      return;
    }
    if (
      step === 1 &&
      (draft.address.trim().length < 5 ||
        !Number.isFinite(draft.latitude) ||
        !Number.isFinite(draft.longitude))
    ) {
      setError("Enter a complete address and select coordinates.");
      return;
    }
    if (step === 2 && (!validSearch(draft) || description.trim().length < 10)) {
      setError(
        "Describe the problem (at least 10 characters) and choose a valid appointment.",
      );
      return;
    }
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    if (!o || busy) return;
    setBusy(true);
    try {
      const created = await api<{ id: string }>("/requests", "POST", {
        providerId: id,
        serviceId: draft.serviceId,
        addressId: draft.addressId,
        recipientName: name,
        recipientPhone: phone || undefined,
        serviceAddress: draft.address,
        city: draft.city,
        latitude: draft.latitude,
        longitude: draft.longitude,
        description,
        requestType: draft.requestType,
        durationMinutes: draft.durationMinutes,
        scheduledAt:
          draft.requestType === "SCHEDULED"
            ? karachiIso(draft.scheduledAt)
            : undefined,
      });
      const failed: string[] = [];
      for (const f of files) {
        try {
          await uploadProblem(created.id, f);
        } catch (e) {
          failed.push(f.name + ": " + errorText(e));
        }
      }
      navigate("/bookings/" + created.id, {
        replace: true,
        state: {
          notice: failed.length
            ? "Request created. Some attachments failed: " + failed.join("; ")
            : "Request sent successfully.",
        },
      });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  if (provider.loading)
    return (
      <main className="container">
        <Loading />
      </main>
    );
  if (!p || !o)
    return (
      <main className="container">
        <ErrorBox
          message={
            provider.error || "Choose a service on the provider profile first."
          }
        />
        <Link to={"/providers/" + id + "?" + serialize(state)}>
          Back to profile
        </Link>
      </main>
    );
  return (
    <main className="container stack">
      <Link to={"/providers/" + id + "?" + serialize(state)}>
        ← {p.name}'s profile
      </Link>
      <h1>Book {o.name.toLowerCase()}</h1>
      <ol className="steps">
        {["Recipient", "Location", "Problem & timing", "Review"].map((s, i) => (
          <li
            key={s}
            className={i === step ? "current" : i < step ? "done" : ""}
          >
            <small>0{i + 1}</small>
            {s}
          </li>
        ))}
      </ol>
      <div className="split">
        <Card>
          <h2>
            {
              [
                "Who is this booking for?",
                "Where is help needed?",
                "What’s wrong, and when?",
                "Review and send",
              ][step]
            }
          </h2>
          {step === 0 && (
            <>
              <div className="segmented">
                <button
                  className={self ? "selected" : ""}
                  onClick={() => {
                    setSelf(true);
                    setName(user?.name || "");
                    setPhone(user?.phone || "");
                  }}
                >
                  Myself
                </button>
                <button
                  className={!self ? "selected" : ""}
                  onClick={() => {
                    setSelf(false);
                    setName("");
                    setPhone("");
                  }}
                >
                  Someone else
                </button>
              </div>
              <label>
                Recipient name
                <input
                  value={name}
                  maxLength={100}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                Phone (optional)
                <input
                  type="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
            </>
          )}
          {step === 1 && (
            <SavedLocation
              value={draft}
              onChange={(v) =>
                setDraft({ ...draft, ...v, addressId: v.addressId })
              }
            />
          )}
          {step === 2 && (
            <>
              <label>
                Describe the problem
                <textarea
                  value={description}
                  maxLength={2000}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={5}
                />
                <small>{description.length}/2000</small>
              </label>
              <label>
                Problem photographs
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const chosen = Array.from(e.target.files || []);
                    if (
                      chosen.length > 20 ||
                      chosen.some((f) => f.size > 5 * 1024 * 1024)
                    ) {
                      setError("Maximum 20 images, 5 MB each.");
                      setFiles([]);
                      e.target.value = "";
                    } else {
                      setFiles(chosen);
                      setError("");
                    }
                  }}
                />
              </label>
              <TimingFields value={draft} onChange={setDraft} />
            </>
          )}
          {step === 3 && (
            <div className="stack">
              <p>
                <b>Recipient:</b> {name} {phone}
              </p>
              <p>
                <b>Location:</b> {draft.address}
              </p>
              <p>
                <b>Problem:</b> {description}
              </p>
              <p>
                <b>When:</b>{" "}
                {draft.requestType === "IMMEDIATE"
                  ? "Right now"
                  : draft.scheduledAt + " Pakistan time"}{" "}
                · {draft.durationMinutes} min
              </p>
              <p>{files.length} attachments selected</p>
              <div className="soft">
                You are requesting an inspection; the provider will submit the
                final repair quotation later.
              </div>
            </div>
          )}
          <ErrorBox message={error} />
          <div className="row spread">
            <button
              disabled={step === 0 || busy}
              className="btn ghost"
              onClick={() => {
                setStep(step - 1);
                setError("");
              }}
            >
              Back
            </button>
            <button disabled={busy} className="btn lime" onClick={next}>
              {busy
                ? "Sending…"
                : step === 3
                  ? "Send request to " + p.name.split(" ")[0]
                  : "Continue"}
            </button>
          </div>
        </Card>
        <aside>
          <Card>
            <div className="row">
              <Avatar name={p.name} />
              <div>
                <b>{p.name}</b>
                <p className="muted">
                  {o.name} · ★ {p.rating ?? "—"}
                </p>
              </div>
            </div>
            <div className="line row spread">
              Inspection fee <b>{money(o.inspectionFee)}</b>
            </div>
            <p className="muted">
              Final costs depend on the inspection and your approval. No real
              payment is collected.
            </p>
          </Card>
        </aside>
      </div>
    </main>
  );
}
