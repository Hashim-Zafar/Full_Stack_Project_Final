# Backend integration

Both original feature branches are retained. Main integrates the marketplace and workflow modules with the shared TypeORM schema, authentication and route prefix. No frontend, real payment gateway or live GPS dispatch is included.

## Integration fixes

- Booking conflict detection is shared between discovery/recommendations and transactional acceptance. An overdue active appointment continues to occupy the provider; adjacent future appointments are permitted when their intervals do not overlap.
- Request recipient, address and description strings are trimmed before validation; empty or whitespace-only inputs fail validation.
- Scheduled bookings require a full ISO timestamp including a time zone.
- Discovery/recommendations and booking creation enforce the same 60-day advance scheduling limit and duration bounds.
- Public reviews are hidden for suspended or unapproved provider accounts, consistent with public profiles.
- The uploads ignore rules now exclude runtime files without hiding the uploads source module.
- PostgreSQL tests refuse URLs whose database name does not end in _test. They are destructive to that database's public schema.

## Verification

Run build, lint and Jest, with TEST_DATABASE_URL pointing to a disposable PostgreSQL database as documented in the root README. The regression probes are in workflow/tests/integration-audit-probe.spec.ts. The workflow lifecycle suite also checks that settled payments and review ratings are visible in marketplace dashboards and recommendations.

The existing marketplace smoke script exercises the seeded API over HTTP.

## Deployment limits

Payments are simulated (5% commission); seed data and verification documents are fictional. This is a local academic demo. The prior dependency audit reported 16 advisories (7 high, 9 moderate); dependency versions were not changed during integration. Before public deployment, update dependencies and rerun the tests, review privacy and production security, and validate the target PostgreSQL 16 environment.
