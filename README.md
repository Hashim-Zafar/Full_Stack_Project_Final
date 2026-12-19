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

## Parallel development
Read AGENTS.md, docs/project-contract.md, docs/database.md and docs/claude-handoff.md. Branch backend/marketplace-core is for ChatGPT; backend/service-workflow is for Claude. Shared foundation is on main. Only backend for now. Foundation includes authentication, schema, provider eligibility and health; remaining domain functionality is intentionally not implemented yet.
