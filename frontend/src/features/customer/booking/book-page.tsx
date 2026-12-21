import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { api, ApiError, errorText } from "../../../api/client";
import { useAllPages } from "../../../hooks/use-all-pages";
import type { FamilyMember, RebookDraft } from "../customer-types";
import { useResource } from "../../../hooks/use-resource";
import type { PublicProvider } from "../../../types";
import { ActionFeedback, Alert, Avatar, Card, ErrorAlert, PageLoader } from "../../../components/ui";
import { money, dateTime } from "../../../utils/format";
import { durationLabel } from "../../../constants/schedule";
import { cityLabel } from "../../../constants/places";
import { karachiIso } from "../../../utils/time";
import { useAuth } from "../../auth/auth-context";
import { providerDisplayName } from "../discover/provider-card";
import { bookingErrors, initialDraft, stepErrors, toRequestBody, type BookingDraft } from "./booking-draft";
import { PlaceStep, ProblemStep, RecipientStep } from "./booking-steps";
import { focusFirstInvalid } from "../../../validation/common";
import { uploadAttachment } from "../../requests/attachments-api";

const STEPS = ["Who", "Where", "What & when", "Review"];
const HEADINGS = ["Who is this booking for?", "Where is help needed?", "Describe the problem", "Review and send"];

export function BookPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const serviceId = params.get("serviceId") ?? "";
  const { user } = useAuth();
  const navigate = useNavigate();
  const provider = useResource<PublicProvider>(`/providers/${id}`);
  const { state } = useLocation();
  const family = useAllPages<FamilyMember>("/customer/family-members");
  const [draft, setDraft] = useState<BookingDraft>(() => initialDraft(user!, state as { family?: FamilyMember; rebook?: RebookDraft } | null));
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState<Record<number, boolean>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<BookingDraft>) => setDraft((d) => ({ ...d, ...p }));

  const p = provider.data;
  const offering = p?.offerings.find((o) => o.serviceId === serviceId);
  if (provider.loading && !p) return <PageLoader />;
  if (!p || !offering)
    return (
      <main className="page narrow">
        <ErrorAlert message={provider.error || "This provider does not offer the chosen service."} />
        <Link className="back-link" to={`/providers/${id}`}>
          ← Back to provider
        </Link>
      </main>
    );

  async function next() {
    if (busy) return;
    if (draft.familyMemberId && (family.loading || family.error || !family.data.some((f) => f.id === draft.familyMemberId))) return setError("Choose an available family profile or enter recipient details manually.");
    setTouched((t) => ({ ...t, [step]: true }));
    const bad = step === STEPS.length - 1 ? stepErrors.slice(0, -1).findIndex((check) => !!check(draft)) : stepErrors[step](draft) ? step : -1;
    if (bad !== -1) {
      setTouched((t) => ({ ...t, [bad]: true }));
      setStep(bad);
      setError("Please fix the highlighted fields.");
      return focusFirstInvalid();
    }
    setError("");
    if (step < STEPS.length - 1) return setStep(step + 1);
    setBusy(true);
    try {
      if (draft.saveAddress && !draft.place.addressId) {
        // Saving is a convenience: a failure here must not block the booking.
        await api("/addresses", "POST", { label: draft.addressLabel.trim(), address: draft.place.address.trim(), city: draft.place.city, latitude: draft.place.latitude, longitude: draft.place.longitude }).catch(() => undefined);
      }
      const created = await api<{ id: string }>("/requests", "POST", toRequestBody(draft, p!.id, serviceId));
      const failed: string[] = [];
      for (const f of draft.photos) await uploadAttachment(created.id, f, "PROBLEM").catch((e) => failed.push(`${f.name}: ${errorText(e)}`));
      navigate(`/bookings/${created.id}`, {
        replace: true,
        state: { notice: failed.length ? `Request sent. Some photos failed: ${failed.join("; ")}` : "Request sent! You’ll be notified when the provider responds." },
      });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409 ? `${errorText(e)}. Try a different time or another provider.` : errorText(e));
      if (e instanceof ApiError && e.status === 409) setStep(2);
    } finally {
      setBusy(false);
    }
  }

  const stepProps = { draft, set, errors: touched[step] ? bookingErrors(draft) : {}, family: family.data, userName: user!.name, userPhone: user!.phone ?? "" };
  const name = providerDisplayName(p);
  return (
    <main className="page">
      <Link className="back-link" to={`/providers/${p.id}?serviceId=${serviceId}`}>
        ← {name}
      </Link>
      <div className="split">
        <div className="stack">
          <div className="stack-sm">
            <span className="eyebrow">
              Book {offering.name.toLowerCase()} · step {step + 1} of {STEPS.length}
            </span>
            <h1>{HEADINGS[step]}</h1>
          </div>
          <ol className="stepper">
            {STEPS.map((s, i) => (
              <li key={s} className={i === step ? "current" : i < step ? "done" : ""}>
                <small>0{i + 1}</small>
                {s}
              </li>
            ))}
          </ol>
          <Card>
            <form
              className="stack-lg"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void next();
              }}
            >
              {step === 0 && <RecipientStep {...stepProps} />}
              {step === 1 && <PlaceStep {...stepProps} />}
              {step === 2 && <ProblemStep {...stepProps} />}
              {step === 3 && (
                <dl className="kv">
                  <dt>Recipient</dt>
                  <dd>
                    {draft.recipientName}
                    {draft.recipientPhone && ` · ${draft.recipientPhone}`}
                  </dd>
                  <dt>Address</dt>
                  <dd>
                    {draft.place.address}, {cityLabel(draft.place.city)}
                  </dd>
                  <dt>Problem</dt>
                  <dd>{draft.description}</dd>
                  <dt>When</dt>
                  <dd>{draft.requestType === "IMMEDIATE" ? "As soon as possible" : dateTime(karachiIso(draft.scheduledAt))}</dd>
                  <dt>Duration</dt>
                  <dd>{durationLabel(draft.durationMinutes)}</dd>
                  <dt>Photos</dt>
                  <dd>{draft.photos.length || "None"}</dd>
                </dl>
              )}
              <ActionFeedback error={error} />
              <div className="row spread">
                <button type="button" className="btn ghost" disabled={step === 0} onClick={() => (setError(""), setStep(step - 1))}>
                  <ArrowLeft size={16} /> Back
                </button>
                <button className="btn primary" disabled={busy}>
                  {step === STEPS.length - 1 ? (
                    <>
                      <Send size={16} /> {busy ? "Sending…" : "Send request"}
                    </>
                  ) : (
                    <>
                      Continue <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>
          </Card>
        </div>
        <aside className="stack sticky">
          <Card variant="dark">
            <div className="row-top">
              <Avatar name={name} square lime />
              <div>
                <strong>{name}</strong>
                <div className="muted small">{offering.name}</div>
              </div>
            </div>
            <hr className="divider" style={{ background: "var(--ink-3)", margin: "16px 0" }} />
            <div className="line" style={{ borderColor: "var(--ink-3)" }}>
              <span>Inspection fee</span>
              <b className="num">{money(offering.inspectionFee)}</b>
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>
              No payment now. After inspection the provider sends a quotation; work starts only when you approve it. Payments are simulated.
            </p>
          </Card>
          {p.businessType === "TEAM" && <Alert kind="lime">This team will assign one of its staff and you’ll see their first name once accepted.</Alert>}
        </aside>
      </div>
    </main>
  );
}
