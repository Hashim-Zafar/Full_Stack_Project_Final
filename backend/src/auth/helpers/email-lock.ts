import { EntityManager } from 'typeorm';
export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
/** Serialize registration/application approval for the same normalized address. */
export async function lockAccountEmail(manager: EntityManager, email: string) {
  await manager.query(
    "SELECT pg_advisory_xact_lock(hashtextextended('haazir-account:' || $1, 0))",
    [normalizeEmail(email)],
  );
}
