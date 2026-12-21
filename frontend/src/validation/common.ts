export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function required(value: string, name: string, min = 1, max = 10000): string | null {
  const v = value.trim();
  if (!v) return `${name} is required.`;
  if (v.length < min) return min <= 1 ? `${name} is required.` : `${name} needs at least ${min} characters.`;
  if (v.length > max) return `${name} can be at most ${max} characters.`;
  return null;
}

export const emailError = (v: string) => (v.trim().length <= 254 && EMAIL_RE.test(v.trim()) ? null : "Enter a valid email address.");
export const passwordError = (v: string) => (v.length < 8 ? "Use at least 8 characters." : new TextEncoder().encode(v).length > 72 ? "Use a password of at most 72 bytes." : null);

/** First non-null error, or null. */
export const firstError = (...errors: (string | null | undefined)[]) => errors.find(Boolean) ?? null;

export const confirmPasswordError = (value: string, password: string) =>
  !value ? "Confirm your password." : value !== password ? "Passwords do not match." : null;

export function phoneError(value: string, mandatory = false): string | null {
  const v = value.trim();
  if (!v) return mandatory ? "Phone number is required." : null;
  const digits = v.replace(/\D/g, "");
  return v.length <= 30 && /^\+?[\d\s().-]+$/.test(v) && digits.length >= 7 && digits.length <= 15
    ? null : "Enter a valid phone number (7–15 digits).";
}

export function pointError(latitude: number, longitude: number): string | null {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
    ? null : "Enter valid latitude and longitude or pick a location.";
}

export function moneyError(value: number | null, mandatory = false): string | null {
  if (value === null) return mandatory ? "Enter an amount." : null;
  return Number.isSafeInteger(value) && value >= 0 && value <= 2147483647 ? null : "Enter a valid non-negative amount.";
}

/** Move keyboard focus after React has rendered newly visible validation errors. */
export function focusFirstInvalid(form?: HTMLFormElement | null) {
  requestAnimationFrame(() => {
    const scope = form ?? document;
    const field = scope.querySelector<HTMLElement>('[aria-invalid="true"]:not([disabled]), .invalid-group');
    if (!field) return;
    field.scrollIntoView({ block: "center", behavior: "smooth" });
    const control = field.matches("input,select,textarea,button") ? field : field.querySelector<HTMLElement>("input,select,textarea,button");
    control?.focus({ preventScroll: true });
  });
}
