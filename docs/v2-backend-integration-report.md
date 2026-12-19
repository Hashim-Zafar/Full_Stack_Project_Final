# Haazir v2 — integrated backend

Platform management: b67b3a6. Provider operations: 083993f. Shared foundation: 5f70407. The two feature branches have disjoint file changes. Both are retained in merge history.

## Integration decisions

- **Capacity at request creation:** retain Claude's 409 for a fully booked provider/team. A REQUESTED row does not reserve capacity. Accepting still rechecks and reserves under the provider lock. Creation now takes the same provider lock, preventing a stale check during a business upgrade, hours edit or offering removal.
- **Reassignment:** notify the customer in-app and in the transactional email outbox as REQUEST_EMPLOYEE_CHANGED. Repeat assignment to the same employee is idempotent. Immediate reassignment checks the original window and current availability. Customers do not see employee IDs or private employee records in request reads or customer mutation responses.
- **Seed:** team@example.test (password is DEMO_SEED_PASSWORD) creates Demo Twin Cities Repairs with two plumbers and one electrician, each available 08:00–20:00 daily and on call. Seed is idempotent and skips an already-existing demo team account rather than overwriting workers or credentials. Use only fictional demo data.
- **Offering removal:** 409 if there are accepted/active jobs for that service. Otherwise remove matching staff skills only for that provider; old jobs retain their service/employee history. Go offline if no active offering or (team) no qualified on-call staff remains.
- **Weekly business hours:** reject updates with 409 if an accepted future scheduled job would fall outside the new hours. Existing employee schedule guard is retained. Both use the provider row lock. Pending requests may be rejected at acceptance if hours changed.

## Running locally

After backing up the demo DB, pull the integrated backend and run from backend/:

    npm ci
    npm run migration:run
    npm run seed:demo
    npm run start:dev

Existing admin login: admin@example.test. New team login: team@example.test. Password: your local DEMO_SEED_PASSWORD (seed never resets an existing account password). Existing independent demo accounts remain.

Resend environment variables remain backend-only; leave EMAIL_ENABLED=false for fictional demo. Set PLATFORM_ADMIN_EMAIL even in disabled mode to record skipped manager copies. No real emails are sent by tests.

## Frontend handoff

Read v2-platform-management-report.md and v2-provider-operations-report.md for routes/types. The original frontend is not yet updated to the v2 API: direct provider registration is intentionally rejected, and team acceptance requires employeeId. Application wizard, admin review and email log pages, provider dashboard, staff/leave, calendar, jobs and assignment controls need frontend integration before the combined app can be considered finished. Obsidian + lime is unchanged.

## Limits

No real payments, actual identity documents, employee logins, payroll, or live location tracking. Email SENT means Resend accepted a message, not proof of inbox delivery. Actual Resend sending requires verified configuration and a controlled test account. Private document storage and the rate limiter are local/demo-grade. Time-off edits use delete/recreate. The overall platform still needs frontend and end-to-end user workflow testing.
