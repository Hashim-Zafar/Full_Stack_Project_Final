# Service workflow: implementation report (Claude, `backend/service-workflow`)

Backend only. Every module sits under `backend/src/modules/{requests,quotations,payments,messaging,notifications,reviews,disputes,analytics}` and is registered in `workflow/workflow.module.ts`. No shared entities, migrations, dependencies, `app.module.ts`, auth or marketplace files were changed.

## Module map
- `workflow/shared`: pagination DTO and helpers, plus a unique-violation helper (used only by workflow modules).
- `notifications`: `NotificationsService.notify(manager, …)` writes notifications in the caller's transaction, so a notification is saved only when the business change commits.
- `requests`: creation, scoped queries, accept and reject, manual status updates, cancellation, completion confirmation, attachments. Exports `RequestAccessService` (participant, role and ownership checks, row locks) and `RequestStatusService` (transition graph and history) for the other modules.
- `quotations`: versioned, itemised quotations with server-side totals; approval, rejection and revision.
- `payments`: simulated settlement with 5% commission; idempotent.
- `messaging`, `reviews`, `disputes`, `analytics`.

## Endpoints (all under `/api`)
| Method | Path | Who |
|---|---|---|
| POST | /requests | customer |
| GET | /requests, /requests/:id (includes status history) | participants; admin sees all |
| POST | /requests/:id/accept, /reject | assigned provider |
| PATCH | /requests/:id/status | provider (EN_ROUTE, INSPECTING, IN_PROGRESS, COMPLETED, resume after a rejected revision); admin (REQUESTED→EXPIRED) |
| POST | /requests/:id/cancel | customer (before work); provider (after accepting, before work) |
| POST | /requests/:id/confirm-completion | customer, exactly once |
| POST, GET | /requests/:id/attachments | participants (customers upload PROBLEM only) |
| GET | /requests/:id/attachments/:attachmentId/file | participants and admin |
| GET, POST | /requests/:id/quotations | participants / assigned provider |
| POST | /quotations/:id/approve, /reject | customer owner |
| POST, GET | /requests/:id/payments | customer owner / participants |
| GET, POST | /requests/:id/messages | participants (admin read-only) |
| GET | /notifications · PATCH /notifications/:id/read · PATCH /notifications/read-all | the signed-in user |
| POST | /requests/:id/review | customer owner |
| GET | /providers/:id/reviews | public |
| POST, GET | /requests/:id/disputes | participants |
| GET, PATCH | /admin/disputes, /admin/disputes/:id | admin |
| GET | /provider/analytics | provider |
| GET | /admin/transaction-analytics | admin |

Analytics endpoints accept optional `from` and `to` ISO dates.

## Concurrency and integrity
- **Acceptance:** one transaction locks the provider profile row (`pessimistic_write`), then the request row, then re-checks the state, eligibility (`ProviderEligibilityService`), service radius and booking conflicts. Immediate jobs exclude each other. Scheduled jobs use half-open `[start, end)` windows. An active immediate job occupies `[acceptedAt, acceptedAt + duration)`, extended to now while it is still running.
- **Lock order** is always the request row first, then the quotation row.
- **Quotations:** the version number and the one-PENDING rule are enforced under the request lock, and the existing partial unique index backs the rule up in the database. Totals are always computed on the server. Extra client fields such as `totalAmount` are rejected by the global ValidationPipe.
- **Payments:** the request row is locked and an existing SETTLED payment is returned on retry. `unique(request_id)` is the database backstop, and a unique violation is turned into an idempotent replay. Amounts come only from the APPROVED quotation: `commission = Math.round(total * 5 / 100)`.

## Decisions to confirm (proposed contract refinements)
1. **Resume status after an approved revision** is taken from history: work resumes in IN_PROGRESS if it was paused from IN_PROGRESS, otherwise CONFIRMED. The contract's "IN_PROGRESS (approved revision)" covers the common case; this also handles a revision made before work started.
2. **Rejected revision:** the request stays QUOTATION_PENDING and the earlier APPROVED quote stays in force. The provider resumes with `PATCH /status` to the paused-from status, which is allowed only when an approved quote exists and none is pending.
3. **Expiry:** when a stale REQUESTED job is accepted, it is marked EXPIRED and the call returns 409. Immediate jobs go stale after 30 minutes; scheduled jobs go stale once their start time passes. Admins can also expire a job manually. A background sweeper is not possible yet because `request_status_history.changed_by_id` is NOT NULL and there is no system actor. **Request to ChatGPT:** make it nullable or add a system user, and add `@nestjs/schedule` if a sweeper is wanted.
4. **DISPUTED** has no outgoing transitions. An admin decision updates the dispute (status and resolution), writes an `AuditLog` row (`DISPUTE_DECIDED`) through the shared entity, and notifies both parties. No automatic settlement or refund happens. **Request to ChatGPT:** confirm that writing the audit row directly is acceptable, or expose an audit service to call instead.
5. **Attachments** are stored on local disk under `REQUEST_UPLOADS_DIR` (default `uploads/request-attachments`, gitignored). Files get random names; JPEG, PNG, WebP and PDF are allowed up to 5 MB, the file's leading bytes are checked against its declared type, and each request takes at most 20 files. Paths are never returned; files are streamed through the download endpoint. **Request to ChatGPT:** add `REQUEST_UPLOADS_DIR` to `.env.example`, or swap this for the shared upload infrastructure once it exists.
6. **Additions beyond the contract:** attachment list and download, `GET /requests/:id/payments`, `GET /requests/:id/disputes`, `GET /admin/disputes`, `PATCH /notifications/read-all`.
7. Public reviews are listed only for APPROVED providers and show the reviewer's first name only.
8. Scheduled requests must start within 60 days. Duration is 15–480 minutes (default 60).

## Tests
- Unit (always run): commission, quotation totals, time windows, haversine and service radius, the transition graph, response window, resume status, file signatures.
- Integration (real PostgreSQL, through HTTP): `workflow-lifecycle` and `workflow-guards`. They run only when `TEST_DATABASE_URL` is set, and **they drop and recreate the `public` schema of that database**, so use a dedicated database:
  ```bash
  createdb marketplace_test
  TEST_DATABASE_URL=postgresql://marketplace:marketplace_dev@localhost:5432/marketplace_test npm test
  ```
  They cover the full lifecycle, quotation versions and supersession, rejected revisions, concurrent duplicate payments, eight concurrent accepts for one provider (exactly one succeeds), scheduled overlap versus back-to-back bookings, immediate versus scheduled overlap, expiry, ownership (404 for non-participants, 403 for wrong roles), validation, cancellation versus disputes, admin dispute decisions, messaging and notifications, attachments, reviews and analytics.

## Known limitations
- Notifications are stored and read by polling; there is no WebSocket or push.
- Payment is a single simulated SETTLED step. The PENDING and FAILED states are unused, and there are no refunds.
- Race tests over HTTP are probabilistic. With the provider lock removed, the concurrent-accept test failed on one of three runs; with the lock in place it passed on every run.
- The immediate-versus-scheduled overlap test schedules a job 20 minutes ahead. Fixture availability ends at 23:59 Karachi time, so this test can fail if run in the last ~35 minutes before midnight.
