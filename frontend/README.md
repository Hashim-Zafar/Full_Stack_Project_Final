# Haazir customer frontend

React, TypeScript and Vite implementation of the five supplied customer prototypes: discovery, provider profile, booking wizard, booking history and booking details. Login, registration, account/saved addresses and notifications support these flows. Provider and administrator dashboards and the public marketing landing page are outside this phase.

## Run locally

Start the backend using the root README (migrate and seed a fresh demo database), then:

```sh
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:5173 and sign in with customer@example.test and the local DEMO_SEED_PASSWORD. Open Swagger at http://localhost:3000/api/docs for provider-side demonstration actions until its frontend is built. Use only fictional identities and locations for demo data.

```sh
npm run build
```

## Structure

- `src/app`: routes, shared layout and role gates.
- `src/api`: typed REST client and resource hook.
- `src/features`: feature-specific pages and components.
- `src/components`: shared UI, saved-address and map controls.
- `src/types`, `src/utils`: API response types and common formatting.
- `src/styles`: Obsidian and Lime styling; bundled licensed prototype fonts.

JWTs and the search-location draft are stored in browser session storage for this local demo; private location details are not included in frontend navigation URLs. The backend enforces authorization and booking rules. Pakistan time is used for appointment input and display; payments are simulated. Leaflet map tiles need internet access; coordinates can be entered directly when tiles are unavailable. Public provider details do not expose weekly hours; the API checks scheduling eligibility when searching. No live GPS tracking is implemented.

Provider/admin portal routes are not implemented; their login is supported but directs to account settings. For the customer demo, authenticate as the seeded customer.
