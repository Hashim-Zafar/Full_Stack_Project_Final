export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function required(value: string, name: string, min = 1, max = 10000): string | null {
  const v = value.trim();
  if (v.length < min) return min <= 1 ? `${name} is required.` : `${name} needs at least ${min} characters.`;
  if (v.length > max) return `${name} can be at most ${max} characters.`;
  return null;
}

export const emailError = (v: string) => (EMAIL_RE.test(v.trim()) ? null : "Enter a valid email address.");
export const passwordError = (v: string) => (v.length < 8 ? "Use at least 8 characters." : v.length > 72 ? "Use at most 72 characters." : null);

/** First non-null error, or null. */
export const firstError = (...errors: (string | null | undefined)[]) => errors.find(Boolean) ?? null;
