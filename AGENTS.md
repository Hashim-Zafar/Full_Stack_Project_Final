# Shared development instructions

Backend first. Do not implement frontend until API integration is complete.

## V2 active contract

Read [docs/v2-upgrade-contract.md](docs/v2-upgrade-contract.md) first. It supersedes conflicting v1 ownership/API/schema rules for this upgrade. The coordinated schema-only foundation is implemented; read [docs/v2-schema-foundation.md](docs/v2-schema-foundation.md) for the entity exports and migration instructions. Start both feature branches from the main commit containing that foundation; backend first, keep changes scoped, no independent merges to main. Original v1 constraints remain where not overridden.

## Original backend ownership
- ChatGPT: shared foundation, database entities/migrations, auth, users, providers, service catalog, addresses, availability, discovery, recommendations, uploads infrastructure, admin/audit. Branch: backend/marketplace-core.
- Claude: service requests, quotations, payments, messaging, notifications, reviews, disputes and transaction analytics. Branch: backend/service-workflow.
- Claude owns backend/src/modules/workflow/workflow.module.ts and may add modules under backend/src/modules/{requests,quotations,payments,messaging,notifications,reviews,disputes,analytics}. ChatGPT owns marketplace.module.ts and its modules.
- Do not edit another owner's files or shared entities, dependencies, migrations, app.module.ts, or auth contracts without coordination. Request shared changes in a note first. The initial backend integration has been authorized and completed on main. Future work should use feature branches based on main; coordinate shared changes before merging.
- Use existing entity classes from backend/src/database/entities; do not create duplicate entities. TypeOrmModule.forFeature([...]) as needed; DataSource is globally available.

## Style
- TypeScript strict mode; named exports; meaningful names; kebab-case filenames; no unnecessary any.
- Thin controllers, services by business responsibility, validated DTOs in dto/, types/interfaces in types/, enums in enums/, constants in constants/, pure functions in helpers/, tests beside modules or tests/. Use entities only from shared database directory.
- Aim for 50–120 lines per controller and 80–200 per business service; review over 250. Do not artificially fragment simple modules. Migration SQL is exempt where needed.
- Reuse shared guards, services and types. No circular dependencies, fake endpoint logic, real identity documents or real payments. Do not hardcode fixtures in business logic.
- Enforce role and resource ownership and transaction invariants; use transactions and locks for concurrent changes.
- Run npm run build, npm run lint, npm test in backend/. Format changed TypeScript with Prettier. Keep .env, local uploads and node_modules out of git.
- See docs/project-contract.md, docs/database.md and docs/claude-handoff.md before implementing.
