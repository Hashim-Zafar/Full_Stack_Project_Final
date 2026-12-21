import { PasswordInput } from "../../../components/ui/password-input";
import { Field } from "../../../components/ui";
import { err, type StepProps } from "./step-props";

export function AccountStep({ draft, set, errors }: StepProps) {
  return (
    <div className="form-grid">
      <Field label="Full name" error={err(errors, "name")} className="full">
        <input autoComplete="name" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <Field label="Email" error={err(errors, "email")} hint="You will sign in with this after approval.">
        <input type="email" autoComplete="email" value={draft.email} onChange={(e) => set({ email: e.target.value })} />
      </Field>
      <Field label="Phone" error={err(errors, "phone")}>
        <input type="tel" autoComplete="tel" maxLength={30} placeholder="0300-0000000" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} />
      </Field>
      <Field label="Password" error={err(errors, "password")} hint="8–72 characters">
        <PasswordInput autoComplete="new-password" value={draft.password} onChange={(e) => set({ password: e.target.value })} />
      </Field>
      <Field label="Confirm password" error={err(errors, "confirm")}>
        <PasswordInput autoComplete="new-password" value={draft.confirm} onChange={(e) => set({ confirm: e.target.value })} />
      </Field>
    </div>
  );
}
