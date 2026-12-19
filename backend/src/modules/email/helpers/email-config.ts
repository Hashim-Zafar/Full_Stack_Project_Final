export function emailEnabled() {
  return process.env.EMAIL_ENABLED === 'true';
}
export function managerEmail() {
  const email = process.env.PLATFORM_ADMIN_EMAIL?.trim().toLowerCase();
  return email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
export function skipReason(email: string): string | null {
  if (/(?:\.test|\.invalid|\.example|\.localhost)$/i.test(email.split('@').pop() ?? ''))
    return 'Fictional recipient; email not sent';
  if (!emailEnabled()) return 'Email sending disabled';
  return null;
}
