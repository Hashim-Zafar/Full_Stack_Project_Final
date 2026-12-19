import { useState, useEffect } from "react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { useCollection } from "../../api/use-collection";
import type { FamilyMember, RebookDraft } from "../customer/customer-types";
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
  const loc = useLocation();
  const input = loc.state as {
    family?: FamilyMember;
    rebook?: RebookDraft;
  } | null;
  const previous = input?.rebook?.draft;
  const selectedFamily = input?.family;
  const family = useCollection<FamilyMember>("/customer/family-members");
  const provider = useResource<Provider>("/providers/" + id);
  const [draft, setDraft] = useState<Search>(
      previous
        ? {
            ...state,
            serviceId: previous.serviceId,
            city: previous.city,
            address: previous.serviceAddress,
            latitude: previous.latitude,
            longitude: previous.longitude,
            addressId: undefined,
            durationMinutes: previous.durationMinutes,
            requestType: "SCHEDULED",
            scheduledAt: "",
          }
        : selectedFamily
          ? {
              ...state,
              city: selectedFamily.city,
              address: state.address || selectedFamily.address,
              latitude: state.address
                ? state.latitude
                : selectedFamily.latitude,
              longitude: state.address
                ? state.longitude
                : selectedFamily.longitude,
              addressId: undefined,
            }
          : state,
    ),
    [step, setStep] = useState(0),
    [self, setSelf] = useState(!previous && !selectedFamily),
    [familyId, setFamilyId] = useState(
      previous?.familyMemberId || selectedFamily?.id || "",
    ),
    [name, setName] = useState(
      previous?.recipientName || selectedFamily?.name || user?.name || "",
    ),
    [phone, setPhone] = useState(
      previous
        ? previous.recipientPhone || ""
        : selectedFamily
          ? selectedFamily.phone || ""
          : user?.phone || "",
    ),
    [description, setDescription] = useState(previous?.description || ""),
    [files, setFiles] = useState<File[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    if (familyId && !family.loading) {
      const current = family.data.find((m) => m.id === familyId);
      if (current) {
        setName(current.name);
        setPhone(current.phone || "");
      }
    }
  }, [familyId, family.loading, family.data]);
  const p = provider.data,
    o = p?.offerings.find((o) => o.serviceId === draft.serviceId);
  async function next() {
    setError("");
    if (
      step === 0 &&
      familyId &&
      (family.loading ||
        family.error ||
        !family.data.some((m) => m.id === familyId))
    ) {
      setError(
        "This family profile is unavailable. Select another recipient or enter details manually.",
      );
      return;
    }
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
        familyMemberId: familyId || undefined,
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
        <Link
          to={"/providers/" + id + "?" + serialize(state)}
          state={{ family: selectedFamily }}
        >
          Back to profile
        </Link>
      </main>
    );
  return (
    <main className="container stack">
      <Link
        to={"/providers/" + id + "?" + serialize(state)}
        state={{ family: selectedFamily }}
      >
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
                    setFamilyId("");
                    setName(user?.name || "");
                    setPhone(user?.phone || "");
                  }}
                >
                  Myself
                </button>
                <button
                  className={!self && !familyId ? "selected" : ""}
                  onClick={() => {
                    setSelf(false);
                    setFamilyId("");
                    setName("");
                    setPhone("");
                  }}
                >
                  Someone else
                </button>
              </div>
              <ErrorBox message={family.error} retry={family.reload} />
              <label>
                Saved family member
                <select
                  value={familyId}
                  disabled={family.loading}
                  onChange={(e) => {
                    const m = family.data.find((f) => f.id === e.target.value);
                    setFamilyId(m?.id || "");
                    setSelf(false);
                    if (m) {
                      setName(m.name);
                      setPhone(m.phone || "");
                      setDraft({
                        ...draft,
                        city: m.city,
                        address: m.address,
                        latitude: m.latitude,
                        longitude: m.longitude,
                        addressId: undefined,
                      });
                    }
                  }}
                >
                  <option value="">No saved profile selected</option>
                  {familyId && !family.data.some((m) => m.id === familyId) && (
                    <option value={familyId}>
                      Selected profile (checking…)
                    </option>
                  )}
                  {family.data.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} · {m.relationship}
                    </option>
                  ))}
                </select>
              </label>
              {familyId && (
                <small className="muted">
                  Name and phone are taken from the saved profile. The service
                  location can still be changed.
                </small>
              )}
              {input?.rebook?.recipientNeedsReview && (
                <div className="soft">
                  Please reconfirm these recipient details before continuing.
                </div>
              )}
              <label>
                Recipient name
                <input
                  value={name}
                  readOnly={!!familyId}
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
                  readOnly={!!familyId}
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
