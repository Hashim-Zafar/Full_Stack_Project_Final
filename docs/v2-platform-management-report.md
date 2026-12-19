# Platform management v2 — backend handoff

Branch: `feature/platform-management`. Built from shared schema foundation `5f70407`. No new schema migrations or package dependencies. Do not merge independently: combine Claude's provider operations branch and run the integrated suite before frontend work.

## API contract

All routes below have prefix `/api`. Authenticated endpoints use the existing bearer JWT and admin role guard.

| Method | Route | Behavior |
|---|---|---|
| POST | /provider-applications | Public multipart: `data` JSON, repeated `files` in documentTypes order; 201 {id,status,submittedAt} |
| GET | /admin/provider-applications?status=PENDING&page=1&limit=20 | Paginated applications |
| GET | /admin/provider-applications/:id | Private details, snapshots, document metadata; never password hash or storage key |
| GET | /admin/provider-applications/:id/documents/:documentId/download | Private attachment download |
| PATCH | /admin/provider-applications/:id/decision | {status: APPROVED or REJECTED,note?}; rejection reason required; 200 {id,status,approvedUserId,approvedProviderId} |
| GET | /admin/email-logs?status=FAILED&page=1&limit=20 | Paginated metadata, attempt count, sanitized error and accepted message ID |
| POST | /admin/email-logs/:id/retry | Failed only; requeue within safe retry window; returns {id,status} |
| GET | /admin/dashboard | Existing dashboard plus pendingApplications |

Example data JSON (replace catalog UUID with an active service ID):
```json
{
  "name": "Fictional Demo Provider", "email": "applicant@example.test",
  "password": "demo-password-123", "phone": "0300-0000000",
  "businessType": "TEAM", "businessName": "Demo Repairs",
  "businessAddress": "Fictional service address",
  "description": "Fictional household repair service", "experienceYears": 3,
  "city": "ISLAMABAD", "latitude": 33.69, "longitude": 73.04, "serviceRadiusKm": 15,
  "services": [{"serviceId": "00000000-0000-4000-8000-000000000001", "inspectionFee": 50000}],
  "workingHours": [{"dayOfWeek": 1, "startTime": "09:00", "endTime": "17:00"}],
  "documentTypes": ["DEMO_ID"]
}
```
Money is PKR minor units; schedules are Pakistan local time. Documents must be fictional PDF/JPEG/PNG, up to 5 MB each, one mandatory demo ID and up to two optional demo qualification/experience documents. No real identity documents. Team name is required for TEAM (omit businessName for independent). Applicant may log in only after manager approval; provider begins offline. Existing customer registration and legacy verification still work. New apps cannot be created via direct role=PROVIDER registration.

## Delivery and configuration

Add to local backend .env (not frontend):
```dotenv
EMAIL_ENABLED=false
RESEND_API_KEY=
RESEND_FROM_EMAIL=
PLATFORM_ADMIN_EMAIL=
```
Set manager email even in disabled demo mode to record manager copies. Enable only after setting a valid Resend API key, verified sender and controlled recipient. Seed .test/.invalid/.example/.localhost recipients are skipped. Existing notification events are retained and queued transactionally. Worker handles delivery after commit, atomic lease claim with SKIP LOCKED, max 5 attempts with exponential retry; idempotency key = row UUID. SENT means accepted by Resend, not inbox delivery. The test transport never sends actual mail. Manual retry can reset a failed row within 23h of creation (conservative limit relative to Resend's 24h deduplication window). Disabled events are SKIPPED and are not retried; temporarily disabling the worker leaves already-pending rows queued.

## Implementation notes

- Email/password normalization and advisory transaction locks coordinate customer signup, application submission and approval. Application and account rows are never half-created.
- Admin decisions lock the application; all normalized data, audit and email events commit atomically. Pending hash deleted on review.
- Documents reside in the private existing filesystem storage. Approval links rather than duplicates the stored file. Failed submission cleans its own uploads. No static public file route.
- Application IP rate limit is process-local, 10 attempts per 15 minutes. Shared gateway rate limiting, persistent shared upload storage and document malware scanning are production hardening items. Signature checks are not a guarantee of safe document content.
- Resend webhooks/bounce status and physical inbox delivery are not implemented; no live credentials used.
- Frontend still needs customer-only registration, application wizard, admin review list/detail, and email log pages. Claude's backend must enforce team employee capacity before team providers can go online. Do not deploy this branch alone.
- Existing seeded admin signs in through the existing admin portal with configured DEMO_SEED_PASSWORD; do not overwrite real accounts or expose passwords.
- No Supabase changes made by this branch; run migrations only after integration, back up the demo DB, and use a separate database ending in _test for destructive tests.
