# V2 schema foundation handoff

The shared declarations required by [v2-upgrade-contract.md](v2-upgrade-contract.md) are implemented. This is a schema-only foundation: no new application, employee, assignment, or email endpoints are implemented yet. The legacy marketplace still behaves as before after migration. Implement feature branches from this foundation commit; do not duplicate the migrations.

## Entity exports

All entities are exported from `backend/src/database/entities/index.ts` and registered in ENTITIES:
- `ProviderApplication`, `ProviderApplicationDocument`, `EmailOutbox`
- `ProviderEmployee`, `EmployeeService`, `EmployeeAvailability`, `EmployeeTimeOff`

Common enums are exported from `backend/src/common/enums/index.ts`:
- `ProviderBusinessType` (INDEPENDENT, TEAM)
- `ProviderApplicationStatus` (PENDING, APPROVED, REJECTED)
- `ProviderEmployeeStatus` (ACTIVE, INACTIVE)
- `EmailOutboxStatus` (PENDING, PROCESSING, SENT, FAILED, SKIPPED)
- `DemoDocumentType` (DEMO_ID, DEMO_CERTIFICATE, DEMO_EXPERIENCE)

Application service and working-hour snapshot interfaces are in `backend/src/database/types/provider-application-snapshot.ts`. Read those declarations, not copied versions. ProviderProfile adds businessType, businessName and businessAddress; ServiceRequest adds assignedEmployeeId and assignedEmployee.

## Persistence rules

- Approval updates application state, linked provider/user IDs, review metadata and clears its passwordHash in the same operation; rejection requires nonempty decisionNote. A rejected applicant can reapply. Application passwordHash and application document filePath use TypeORM select:false; explicitly addSelect for internal approval/download only; never serialize them.
- Cross-provider assignment is blocked by a composite database FK (provider_id,assigned_employee_id), while the ORM joins by the globally unique employee ID. The migration is the constraint source of truth; do not enable synchronize or create a weaker extra FK.
- DB checks enforce enums, nonempty snapshot arrays, valid coordinates/ranges, final decision state, employee inactive/online consistency, date ordering, unique pending email, unique employee-service and unique email event key. Domain-level checks (skills, active service offerings, overlapping hours/time off, capacity, email uniqueness across users/applications, authentication and ownership) still belong in the agreed business services, with locks and transactions. Do not mistake schema checks for completed workflows.
- Migrations are additive: `PlatformApplications1760000001000` then `EmployeesAndAssignment1760000002000`. Existing profiles default INDEPENDENT. Existing requests retain their previous values and a null assignedEmployeeId. Never edit the original migration. Reverting the new migrations deletes their new data; do not run migration:revert against a populated demo/production DB for testing.

## Test the schema

```sh
cd backend
npm ci
npm run build
npm run lint
```

Create two NEW, empty local disposable PostgreSQL databases ending in `_test`, e.g. `v2_fresh_test` and `v2_upgrade_test`. Substitute the local test role/password below. The smoke script deliberately rejects remote URLs and existing tables. It applies migrations, validates representative constraints, rolls back/reapplies only the two new migrations, and leaves fictional fixture rows in the test database.

```sh
V2_SCHEMA_TEST_DATABASE_URL=postgresql://marketplace:marketplace_dev@localhost:5432/v2_fresh_test node test/v2-schema-smoke.mjs fresh
V2_SCHEMA_TEST_DATABASE_URL=postgresql://marketplace:marketplace_dev@localhost:5432/v2_upgrade_test node test/v2-schema-smoke.mjs upgrade
```

Existing workflow integration tests use a separate disposable `marketplace_test` database with TEST_DATABASE_URL; those tests drop its public schema. NEVER use the user's actual Supabase demo database for these checks.

Do not run the V2 migration against the user's demo Supabase until both feature implementations are integrated and tested. No new environment variables are needed for this schema-only commit.
