# Marketplace review / regression pass

This is a standalone audit of backend/marketplace-core, before combined integration. No workflow files, entity schemas, migrations or dependency versions changed.

## Fixed issues
- Pricing: budget checks, price sorting and recommendation scoring now include inspection fee in addition to estimated service amount. Cast fee to bigint before summation to prevent integer overflow. Unknown prices remain labelled as estimates.
- Ranking: absolute distance determines proximity score, so increasing service radius cannot inflate match score. Radius still limits eligible providers.
- Availability: adjacent weekly shifts count as continuous coverage; second-level overrun rejected; provider eligibility and discovery share the same weekly coverage helper. Discovery no longer recommends a provider for immediate help while an overdue scheduled job is still active.
- Discovery: distance sort needs coordinates; scheduled date requires explicit ISO timezone and future timestamp. Single-coordinate updates refused for provider and saved address.
- Verification: rejected documents cannot be used as approval evidence; rejected verification invalidates previously approved/pending documents; suspended account cannot be approved. Admin document lookup returns 404 if provider does not exist; cap demo files at ten per provider.
- Concurrency: serialize provider-account suspension using the same provider-first lock order as provider mutations. Recheck active account in locked provider mutations. Lock user/address/catalog records during updates to reduce lost updates.
- Audit: offering mutations now record audit rows in their transaction.
- Input: trim names and addresses before validation, reject blank text; login refuses bcrypt passwords longer than 72 bytes; validate JWT subject format and header shape. Reject known JWT/example seed password placeholders and bind to loopback by default (HOST may explicitly override for controlled local testing).
- Health: database readiness now reports 503 if query fails.
- Admin analytics: count online marketable providers only, add city demand, current-state completion percentage and average first acceptance response time.
- Swagger: file upload body explicitly describes multipart file and demo document type.

## Results
- npm run build: passed
- npm run lint: passed
- npm test: 17 unit tests, 6 suites, passed.
- 58 HTTP API checks passed on embedded PostgreSQL using migrated/seeded test DB.
- With a fictional settled request fixture, dashboard response-time (5 min), city demand, commission (5000 minor units), earnings (95000), gross (100000), completion rate, and monthly aggregation available from actual data. No production data used.

## Dependency findings / deployment limitation
npm audit --omit=dev on the current shared lockfile reported 16 advisories (7 high, 9 moderate, 0 critical), affecting packages in the NestJS/Express and TypeORM dependency graph. Most high-severity advisories require major upgrades according to npm audit. Do not deploy public Internet-facing service on the current lockfile. Keep backend on loopback for the academic demo, and plan a dependency upgrade and full integration re-test together after both branches are merged. No npm audit fix --force was run while the other developer is using the foundation.
Set an actual random JWT_SECRET and local DEMO_SEED_PASSWORD; placeholders are no longer accepted. JWT/account guards check active state on each request; permanent token revocation, login throttling, malware scanning, private production object storage and geocoded boundary enforcement are future production work. Search still loads matching rows in-memory and the score is a heuristic, not trained model. Swagger schemas for every JSON DTO are not exhaustively annotated; API contract docs are authoritative.

## Integration decisions from Claude's workflow report
- No system-account migration/scheduled sweeper needed for the lab. Stale requests expire on attempted acceptance or manual admin action. Can add automated expiry later.
- Direct AuditLog writes by workflow are acceptable inside the same transaction; AuditService is now globally available as an optional shared service.
- REQUEST_UPLOADS_DIR added to .env.example. Keep workflow request-attachment store separate from private demo verification.
- Revisions resume paused-from state; rejected revision preserves prior approved quotation and waits for explicit resume. This is acceptable.
- Disputes intentionally have no automatic settlement/refund. Admin can record resolution. UI must communicate final state clearly.
- Important: workflow's BookingConflictService currently treats an active overdue scheduled appointment as no longer occupying its original time window. Marketplace recommendations conservatively block it; integration must make the final acceptance logic conservative too and add regression tests. Immediate-job windows should share acceptedAt/overrun logic between recommendation and acceptance. A scheduled active appointment must not allow overlapping immediate work while it is unfinished. Integration team should resolve this before merging a verified release.
- Claude's integration tests explicitly drop/recreate the public schema of TEST_DATABASE_URL. Run them ONLY against a disposable test database, not the seeded demo database.

This review does not certify transaction workflow or merged backend. Run combined tests and actual multi-role lifecycle after integration.
