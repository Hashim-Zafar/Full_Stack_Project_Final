# Local service marketplace — Full Stack Project Final

University project for Islamabad and Rawalpindi: household maintenance and roadside assistance, including booking on behalf of family.

## Backend setup (Node.js 20+)
```bash
cd backend
npm ci
cp .env.example .env
# Edit JWT_SECRET and DEMO_SEED_PASSWORD; local-only values.
docker compose up -d
npm run migration:run
npm run seed:demo
npm run start:dev
```
If PostgreSQL is already installed, create a local database and configure DATABASE_URL instead of Docker. Wait for PostgreSQL to be ready before migrating.

API: http://localhost:3000/api
Swagger: http://localhost:3000/api/docs
Health: GET /api/health

The opt-in seed creates fictional accounts at admin@example.test, customer@example.test, plumber@example.test, electrician@example.test, mechanic@example.test with the password configured in DEMO_SEED_PASSWORD. It does not reset existing account passwords.

```bash
npm run build
npm run lint
npm test
```

## PostgreSQL integration tests

Create a separate disposable database named `marketplace_test` with the configured PostgreSQL user. These tests **drop and recreate its public schema**. Never point them at a database containing data you need.

```bash
TEST_DATABASE_URL=postgresql://marketplace:marketplace_dev@localhost:5432/marketplace_test npm test
```

Without TEST_DATABASE_URL, the database integration suites are skipped.

For the marketplace HTTP smoke test, run the seeded API and, in a separate terminal from backend/, run:

```bash
node --env-file=.env test/marketplace-smoke.mjs
```

Use a fresh demo database; the smoke script creates and modifies fictional accounts and records.

## Integrated backend

The marketplace and service workflow implementations are integrated on main. The original feature branches backend/marketplace-core and backend/service-workflow remain available for history. The complete role-based frontend is implemented in frontend/: public landing, customer bookings, provider operations, and administration. See AGENTS.md, docs/project-contract.md, docs/database.md, docs/marketplace-core.md, docs/claude-workflow-report.md, and docs/backend-integration.md for API and integration details. All payments and verification documents are for demonstration only.

## Frontend

See [frontend/README.md](frontend/README.md) for setup and scope. Run the backend first, then from frontend/ run `npm ci`, `cp .env.example .env`, and `npm run dev`. Open http://localhost:5173.
