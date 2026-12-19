# Haazir v2 — binding parallel development contract

Status: agreed implementation specification, not implemented functionality.
Base: main after 898f50c. This document supersedes conflicting v1 registration, provider capacity and notification rules in project-contract.md and database.md. All other v1 API and lifecycle rules remain in force.

## 1. Scope and ownership

NestJS / TypeORM / PostgreSQL, React / TypeScript, existing Obsidian + Lime design. Three authenticated roles remain CUSTOMER, PROVIDER, ADMIN. The manager uses the existing separately protected /admin portal; employees are managed records, not logins. No real identity documents, payments, payroll, continuous tracking or automated dispatch. Use fictional demo data.

ChatGPT — feature/platform-management:
- Applications, pre-account registration and approval, auth registration guard, admin screens, email outbox + Resend integration, email templates/log viewer, and shared migration/entity registration coordination.
- Own backend/src/modules/provider-applications/, admin/, auth/, notifications/, email/ and application/admin frontend feature folders. Preserve existing NotificationsService.notify contract.

Claude — feature/provider-operations:
- Employee records, employee skills/schedules/time off, assignment/acceptance, shared capacity evaluation, provider dashboards, calendar, active jobs, analytics.
- Own backend/src/modules/provider-employees/, provider booking/assignment services under requests/, provider-eligibility/capacity helpers, discovery/recommendations capacity checks, relevant existing provider management endpoints, and provider frontend feature folder.
- Booking eligibility, conflict checks and discovery must agree. Existing lifecycle, quoting, payments, reviews, disputes and ownership continue to work. Do not edit notification delivery implementation; use existing notify call.
- Do not edit application/auth registration/admin/email files.

Both branches use this document; do not merge feature branches independently into main. Backend first, integrate and test before frontend integration. No new external infrastructure besides existing DB and Resend. Keep separate files by responsibility. No production secrets in Git.

## 2. Common API and database conventions

Routes have the /api prefix (omitted below). IDs UUID, UTC timestamps ISO 8601, Pakistan local schedule timezone Asia/Karachi, dayOfWeek 0=Sunday through 6=Saturday, times HH:mm; slots same day only and nonoverlapping. For schedule requests, use explicit timezone, 15–480 min, maximum 60 days ahead. Existing REST list keys {items,total,page,limit}, max limit 100. Money integer PKR minor units; commission remains 5% rounded once on approved invoice at simulated settlement. Standard errors 400 validation, 401 authentication, 403 role, 404 nonexistent or inaccessible object, 409 state/invariant conflict. No passwordHash, filePath, private recipient/address or employee contact details in public payloads. providerId is ProviderProfile.id, userId/customerId is User.id.

### Shared migration ownership (avoid collisions)
- Use additive migrations PlatformApplications1760000001000 and EmployeesAndAssignment1760000002000 (schema-first foundation, one shared registry update). First adds applications and outbox; second adds provider business identity fields and employee/assignment tables. Never modify InitialSchema1760000000000 or enable synchronize.
- Schema-first handoff: ChatGPT lands a shared schema-only foundation commit with both additive migrations and both sets of entity declarations/registry entries. Both feature branches must start from that exact commit. Claude owns employee/assignment schema behavior and reviews those declarations, but does not recreate the migration. ChatGPT owns application/email declarations. No feature work on shared schema before the foundation commit; no duplicate migration or stand-in. If a contract requires revision, coordinate one new shared commit, do not silently diverge.
- All new rows use standard shared BaseEntity.id/createdAt/updatedAt and appropriate FK, unique/check/index constraints; use entities under src/database/entities only.
- Existing users, bookings and approved providers remain intact; no destructive reset. Apply migrations only to a disposable DB while testing and take backups before applying against the demo Supabase DB.

## 3. Provider application model (ChatGPT)

provider_applications:
- email normalized trim/lowercase, password_hash nullable after final decision, name, phone, business_type INDEPENDENT | TEAM, business_name (team required), business_address (private), description, experience_years, city ISLAMABAD | RAWALPINDI, latitude, longitude, service_radius_km.
- services JSONB array of complete validated {serviceId,inspectionFee,minPrice?,maxPrice?}; at least one unique active catalog item. working_hours JSONB array {dayOfWeek,startTime,endTime}; nonempty, nonoverlapping, valid intervals. Application snapshots retained for review; accepted values copied into normalized provider_services and provider_availability.
- status PENDING | APPROVED | REJECTED; decision_note nullable, reviewed_by_id nullable FK users, reviewed_at nullable, approved_user_id and approved_provider_id nullable FK, unique approved link. Partial unique index normalized email for PENDING. Password is hashed with bcrypt (8–72 UTF-8 bytes); never store or return plaintext, never expose hash. Clear application hash on final decision.
- provider_application_documents: application_id FK, document_type DEMO_ID | DEMO_CERTIFICATE | DEMO_EXPERIENCE, private file_path, original name safe for download (or generated), content_type. Demo ID required for presentation; qualification/experience optional, up to 3 files, max 5 MB each verified by content. Never upload actual CNICs or personal identity documents. Files stored privately by existing upload service, only admin can download during review, copy/link to existing provider_documents when approved; avoid double deletion or orphaned files when transaction fails. Validate size, signature and type, clean failed submissions, rate-limit public submissions.

Workflow:
1. CUSTOMER registration remains normal. POST /auth/register with role PROVIDER is rejected with actionable 400 directing to application; do not create pending User or ProviderProfile for new applicants. Admin never self-registers.
2. Public POST /provider-applications multipart fields: data = JSON payload {name,email,password,phone,businessType,businessName?,businessAddress,description,experienceYears,city,latitude,longitude,serviceRadiusKm,services,workingHours,documentTypes:[]}; files = array in documentTypes order. Validate all required conditions before saving. Return only {id,status,submittedAt}. Existing account or pending application conflict; failed submission leaves no half-created account. Avoid email existence disclosure beyond necessary generic conflict; normalize registration and approval emails consistently.
3. Manager: GET /admin/provider-applications?status=PENDING&page=1&limit=20, GET /admin/provider-applications/:id, GET /admin/provider-applications/:id/documents/:documentId/download; admin only, details safe and no hashes. list includes applicant name/email, business type, services summary, status, createdAt.
4. PATCH /admin/provider-applications/:id/decision {status:'APPROVED'|'REJECTED',note?}; rejected requires reason, max 500. Lock pending application; revalidate catalog/fields, email uniqueness (serialize customer registration + application approval by normalized email via consistent transaction advisory lock or equivalent). Approval atomically creates user, approved provider profile, offerings, working slots, linked documents, audit record and notification/outbox rows. New provider starts OFFLINE; approved team must add staff before going online. Approved applicant logs in using supplied password; no credentials sent in email. Rejection creates no User or Profile, clears hash, records reason, sends notification and permits reapplication. Concurrent decisions: only one wins; duplicate decision conflict 409; never create duplicates. Old pending/approved providers still use existing verification route (legacy/re-verification).
5. Platform public UI /register customer only, /apply/provider multi-step application (identity/business/services/location/hours/demo docs/review-submit). After success show pending message with application reference, no session. Admin /admin/applications list/filter, /admin/applications/:id review, decision, download; reuse existing admin sidebar. Keep /admin/verification for existing profiles.

## 4. Provider identity and workforce (Claude)

Add to provider_profiles:
- business_type varchar INDEPENDENT | TEAM default INDEPENDENT, business_name nullable, business_address nullable/private.
- Old rows remain independent. Add explicit PATCH /providers/me/business {businessType,businessName?,businessAddress?} only to upgrade INDEPENDENT -> TEAM if no active jobs or future accepted reservations, take provider profile lock; set offline. No automatic switching back in MVP; team name required.

New tables:
- provider_employees: provider_id FK, name, phone nullable (private), status ACTIVE | INACTIVE default ACTIVE, is_available_now bool default false. No User relation, no passwords, no employee role. TEAM employee roster only. Unique (provider_id,id) for composite assignment FK.
- employee_services: employee_id FK, service_id FK, unique employeeId+serviceId. Must be a service offered by same provider (validate service active and provider offering; do not cascade-delete active assignment/history on catalog changes).
- employee_availability: employee_id FK, day_of_week, start_time, end_time, unique employee/day/start/end, no overlap in service. Weekly availability is bounded by business schedule for scheduled jobs.
- employee_time_off: employee_id FK, starts_at, ends_at (UTC timestamps, end > start), optional reason (private); overlapping time off not allowed, index employee/start.
- service_requests: assigned_employee_id nullable FK to provider_employees; use composite FK (provider_id,assigned_employee_id) => provider_employees(provider_id,id), preserve history. Existing null assignment stays valid independent work; team accepted jobs must have employee. Index employee_id/status/scheduled_at (or equivalent overlap query index).

Staff REST (provider only, every lookup scoped to authenticated provider profile):
- GET /providers/me/employees?status=&page=&limit=
- POST /providers/me/employees {name,phone?,serviceIds,workingHours}; atomic, at least one currently offered service, nonempty valid weekly hours. Return employee safe summary/skill/slots, default ACTIVE, isAvailableNow false.
- GET /providers/me/employees/:id (skills, slots, timeOff, assignment summary).
- PATCH /providers/me/employees/:id {name?,phone?,status?,isAvailableNow?,serviceIds?}; reject inactive with future/active assigned jobs, or removing skill with future/active assignment. Reactivation allowed. Do not hard delete employees; deactivate to retain historical records; forbid turning inactive employee available.
- PUT /providers/me/employees/:id/availability {slots:[{dayOfWeek,startTime,endTime}]} replace atomically; don't invalidate accepted scheduled work.
- GET/POST /providers/me/employees/:id/time-off {startsAt,endsAt,reason?}, DELETE /providers/me/employees/:id/time-off/:timeOffId; no conflicts with existing assignments.
- GET /providers/me/calendar?from=<ISO>&to=<ISO> returns {items:[{requestId,assignedEmployeeId,status,start,end,serviceName,recipientName}]}; dates use explicit timezone, bounded maximum 62 days. Include accepted/scheduled and active immediate jobs; use acceptance time as immediate start; no invented scheduledAt. No private data outside provider scope.

## 5. Booking capacity and assignment (Claude)

Customer still selects provider, never employee; existing POST /requests payload unchanged. REQUESTED records may exist without reservations. A request reserves an employee only on successful acceptance; users can receive 409 when all capacity taken. A team chooses the employee at acceptance; no automatic dispatch. Independent providers accept as before and assignedEmployeeId remains null. Teams cannot accept with zero staff or omitted employee ID.

Shared capacity rule:
- Always check verified provider, active user and active offered service/category, actual service radius, customer filters. For geo searches with lat/long, use distance + radius instead of hard provider city equality (twin cities). City remains a fallback filter when no coordinates. Creation/acceptance and discovery/recommendations must use consistent radius/availability checks; do not require city equality if within service area.
- Immediate request: provider isOnline true. For team, candidate employee ACTIVE, isAvailableNow true, has requested service, not on leave and no overlap/conflict. Preserve v1 manual immediate on-call switch even outside normal weekly hours; scheduled requests still constrained by weekly hours.
- Scheduled: requested interval [start,end) entirely covered by provider hours and (team only) employee hours, no leave overlaps or conflicts; no current online requirement. Schedule/time-off use Asia/Karachi coverage and UTC instants; adjacent intervals can touch. Existing conflict rules (overdue active appointments block immediate, expected immediate length, active statuses) apply per employee for teams, per provider for independent. For team rows use only that employee's accepted/active bookings; REQUESTED/terminal jobs do not consume capacity. Legacy team conversion prohibited with active jobs. Provider remains discoverable if at least one eligible assignee; never expose employee private data publicly.
- Expose a reusable capacity service (e.g. ProviderCapacityService) in marketplace/provider infrastructure with evaluator accepting providerId, serviceId, requestType, requestedStart, durationMinutes, manager, optional excludeRequestId/employeeId; return available employee IDs or self availability. One shared implementation used by discovery, request creation/acceptance, and reassignment. Batched queries for discovery are encouraged; preserve ranking/pagination.
- POST /requests/:id/accept body {employeeId?: UUID}. Existing no-body accept still works for independent. Team employee required; independent non-null employee invalid. Inside same transaction acquire provider profile row lock first, lock request row next, verify ownership/current status/response deadline and employee association/skills/time-off/conflict, write assignment and ACCEPTED transition/history then notify. This serializes competing accepts with same provider; distinct employee concurrent jobs allowed. All employee mutations and business/availability changes that can invalidate reservations must use the same provider lock first, then request/employee rows in consistent order. No lock outside transaction.
- PATCH /requests/:id/assignment {employeeId:UUID} team/provider only, ACCEPTED before EN_ROUTE, atomically validate replacement under same locks, exclude current request from overlap, audit before/after. Do not allow reassignment once en route or working. For immediate reassignment use original accepted time plus current active conflict check; cannot assign past/overlapping work. Customer-facing request details may include assigned employee first name only; provider/admin view {assignedEmployeeId,assignedEmployee:{id,name}}. No employee phone leak.
- GET /requests existing scope/filter/status/pagination retained; add optional employeeId for provider/admin, reject customer employee filter. Introduce provider analytics fields employeeCount, activeEmployeeCount, activeJobsCount and perEmployee counts from actual DB. No invented income allocations or employee payroll.
- Maintain state machine, quote versions, completion confirmation and 5% simulated payment semantics. Provider manager performs lifecycle actions; employee no login. Profile/service availability switches still honor existing verification checks and team online requires at least one active qualified employee set available now.

Provider UI:
- /provider dashboard actual job/earning/employee metrics, incoming requests and active jobs.
- /provider/jobs list with status/employee filter, detail shows assignment selector during acceptance; assignment edit only when API permits; backend 409 surfaced and reload.
- /provider/employees and /provider/employees/:id; roster, skills, weekly schedules, time off, availability, add/deactivate.
- /provider/calendar; scheduled/active bookings, employee filter. Existing /provider/profile and services & hours remain accessible. All controls wired to backend, no mock placeholders. Provider profile needs business settings; employees shown for TEAM.

## 6. Notification + email delivery (ChatGPT)

Preserve NotificationsService.notify(manager, input|inputs) signature and current NotificationInput type, notification read APIs. Existing callers need no changes. Persist in-app notification and email-outbox event in SAME business transaction; worker sends only committed events AFTER transaction, never await Resend within business action. Pre-account applicant has no userId; application events enqueue email by explicit application email (do not create fake User rows). For new bookings also notify configured PLATFORM_ADMIN_EMAIL; new applications notify manager and applicant. Existing in-app notifications are retained.

email_outbox: id, event_type (NotificationType or APPLICATION_SUBMITTED/APPROVED/REJECTED), recipient_email, request_id nullable, application_id nullable, notification_id nullable, template payload JSONB (minimal safe context, no passwords, attachments, exact address or phone), event_key unique, status PENDING | PROCESSING | SENT | FAILED | SKIPPED, attempt_count, next_attempt_at, lease_until nullable, resend_message_id nullable, last_error nullable sanitized/truncated, sent_at nullable. Index status/nextAttemptAt. Atomic lease claim with DB locking (SKIP LOCKED or equivalent), bounded exponential retry and lease expiry recovery; stable idempotency key on provider API retries where supported. SENT means accepted by Resend, not proven delivery. Terminal failures stay visible and allow admin-triggered retry; no claims of exactly-once delivery. Failures don't roll back accepted applications/requests/settlements.

Email event recipients:
- APPLICATION_SUBMITTED: applicant + configured manager (distinct template).
- APPLICATION_APPROVED / REJECTED: applicant, reason on rejection.
- REQUEST_CREATED: provider + configured manager.
- REQUEST_ACCEPTED / REJECTED: customer.
- REQUEST_STATUS_CHANGED / REQUEST_CANCELLED / COMPLETION_CONFIRMED: existing notification recipient.
- QUOTATION_SUBMITTED: customer, QUOTATION_APPROVED/REJECTED: provider.
- PAYMENT_SETTLED: provider; customer receipt if existing notification does not cover it, enqueue one without duplicating; preserve existing notifications.
- MESSAGE_RECEIVED, REVIEW_RECEIVED, DISPUTE_OPENED/UPDATED: existing recipients; manager also receives DISPUTE_OPENED once per event/request. Avoid separate duplicate email event in caller and notification service.

Email env backend only: RESEND_API_KEY, RESEND_FROM_EMAIL, PLATFORM_ADMIN_EMAIL, EMAIL_ENABLED=false default for demo/test. When disabled or recipient is fictional .test/.invalid, visibly mark SKIPPED; never attempt to send to example.test seed accounts. To test real sends use only a consenting, controlled inbox and verified sending identity/domain as required by Resend. No API keys on frontend/Git, no passwords in emails. No real mail in automated tests; inject transport stub.
GET /admin/email-logs?status=&page=&limit=20, POST /admin/email-logs/:id/retry (only FAILED, bounded reset/retry, admin only). Returns safe metadata; never expose raw provider errors/secrets. /admin/email-logs shows queued, skipped, accepted, failed statuses and retry.

## 7. Integration acceptance criteria

Before frontend integration, both backends compile/lint and tests pass. Use separate test DB (existing integration test suite drops public schema, NEVER use Supabase demo as test DB).
- Existing migration upgrade preserves users/requests, both new migrations apply once, data-source registers all entities. Test fresh and upgraded DB.
- Verify full onboarding (pending no login; mandatory data/doc required; unauthorized review blocked; approve creates profile/offering/hours once; duplicate/concurrent approve and customer registration race safe; rejected no account, retry application allowed; hash/files private).
- Verify independent booking lifecycle unchanged; team with no staff unavailable; two compatible employees can accept overlapping jobs; same employee double acceptance in race blocked; skills/inactive/time-off/weekly coverage/radius and ownership enforced; availability search matches acceptance; assignment changes controlled.
- Verify all existing quote, settle, review, dispute and 5% commission steps. New-request emails target provider + manager, approval email applicant; rollback creates no outbox entries. Fake transport tests include retry/failure/idempotency/skipped mode. Verify no secrets in response or audit.
- Both role portals use real APIs, protect admin/provider routes, live filters and error/empty states, responsive, no fake stats. User can still run npm ci, migration:run, seed:demo and both servers. Extend fictional fixtures for one TEAM with two employees + independent providers; never overwrite passwords or live rows; coordinate seed edits.
- Deliver branch/report with migrations, tests, endpoint examples, known limitations. Integrate only after reviewing both diffs, resolving shared registries/route composition once, testing against disposable DB. User will run migrations and seed on own Supabase after integration, not while branches are incomplete.
