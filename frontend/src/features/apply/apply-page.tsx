import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { api, errorText } from "../../api/client";
import { ActionFeedback } from "../../components/ui";
import {
  accountErrors,
  businessErrors,
  documentErrors,
  hasErrors,
  hoursErrors,
  locationErrors,
  servicesErrors,
  type StepErrors,
} from "../../validation/application";
import { focusFirstInvalid } from "../../validation/common";
import { emptyDraft, toFormData, type ApplicationDraft } from "./application-draft";
import { AccountStep } from "./steps/account-step";
import { BusinessStep } from "./steps/business-step";
import { LocationStep } from "./steps/location-step";
import { ServicesStep } from "./steps/services-step";
import { HoursStep } from "./steps/hours-step";
import { DocumentsStep } from "./steps/documents-step";
import { ReviewStep } from "./steps/review-step";
import type { StepProps } from "./steps/step-props";

const STEPS: { title: string; heading: string; validate?: (d: ApplicationDraft) => StepErrors; Component?: (p: StepProps) => JSX.Element }[] = [
  { title: "Account", heading: "Your sign-in details", validate: accountErrors, Component: AccountStep },
  { title: "Business", heading: "Tell customers about your business", validate: businessErrors, Component: BusinessStep },
  { title: "Location", heading: "Where are you based?", validate: locationErrors, Component: LocationStep },
  { title: "Services", heading: "Services and pricing", validate: servicesErrors, Component: ServicesStep },
  { title: "Hours", heading: "When can customers book you?", validate: hoursErrors, Component: HoursStep },
  { title: "Documents", heading: "Verification documents", validate: documentErrors, Component: DocumentsStep },
  { title: "Review", heading: "Review and submit" },
];

/** Public provider application: one multipart POST at the end, reviewed by a platform manager. */
export function ApplyPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<ApplicationDraft>(emptyDraft);
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = STEPS[step];
  const errors = current.validate?.(draft) ?? {};
  const shown = touched[step] ? errors : {};

  const set = (patch: Partial<ApplicationDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const goTo = (n: number) => {
    setError("");
    setStep(n);
    window.scrollTo({ top: 0 });
  };

  /** First step (up to `upTo`) whose rules fail, so Review never submits invalid data. */
  const firstInvalid = (upTo: number) => STEPS.slice(0, upTo).findIndex((s) => s.validate && hasErrors(s.validate(draft)));

  async function next() {
    setTouched((t) => ({ ...t, [step]: true }));
    if (hasErrors(errors)) return focusFirstInvalid();
    if (step < STEPS.length - 1) return goTo(step + 1);
    const bad = firstInvalid(STEPS.length - 1);
    if (bad >= 0) {
      setTouched((t) => ({ ...t, [bad]: true }));
      return goTo(bad);
    }
    setBusy(true);
    setError("");
    try {
      const res = await api<{ id: string; status: string; submittedAt: string }>("/provider-applications", "POST", toFormData(draft));
      navigate("/apply/submitted", { replace: true, state: { email: draft.email.trim(), businessType: draft.businessType, submittedAt: res.submittedAt, reference: res.id } });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const Body = current.Component;
  return (
    <div className="auth-card wide">
      <div className="stack-sm">
        <span className="eyebrow">Provider application · step {step + 1} of {STEPS.length}</span>
        <h1>{current.heading}</h1>
      </div>
      <ol className="stepper" aria-label="Application progress">
        {STEPS.map((s, i) => (
          <li key={s.title} className={i === step ? "current" : i < step ? "done" : ""}>
            <small>0{i + 1}</small>
            {s.title}
          </li>
        ))}
      </ol>
      <form
        className="stack-lg"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void next();
        }}
      >
        {Body ? <Body draft={draft} set={set} errors={shown} /> : <ReviewStep draft={draft} goTo={goTo} />}
        {touched[step] && hasErrors(errors) && <ActionFeedback error="Please fix the highlighted fields to continue." />}
        <ActionFeedback error={error} />
        <div className="row spread">
          {step > 0 ? (
            <button type="button" className="btn ghost" onClick={() => goTo(step - 1)}>
              <ArrowLeft size={16} /> Back
            </button>
          ) : (
            <Link to="/login" className="btn quiet">
              I already have an account
            </Link>
          )}
          <button className="btn primary" disabled={busy}>
            {step === STEPS.length - 1 ? (
              <>
                <Send size={16} /> {busy ? "Submitting…" : "Submit application"}
              </>
            ) : (
              <>
                Continue <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
