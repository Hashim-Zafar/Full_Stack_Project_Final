# Haazir frontend

React, TypeScript and Vite application with the Obsidian & Lime design system and real NestJS REST API integration.

## Run locally

Start the backend using the root README (migrate and seed a fresh demo database), then:

```sh
npm ci
cp .env.example .env
npm run dev
```

Open http://localhost:5173. Use the configured local DEMO_SEED_PASSWORD for each fictional account:

| Role | Account | Home |
| --- | --- | --- |
| Customer | customer@example.test | /discover |
| Provider | plumber@example.test (or electrician@example.test / mechanic@example.test) | /provider |
| Admin | admin@example.test | /admin |

Use separate browser profiles or independent windows with separate session storage to demonstrate both sides of a booking. No admin self-registration is allowed.

```sh
npm run build
```

## Features

- Public landing with live service catalog and approved provider listings.
- Customer: discovery, provider profile, family/self booking, scheduling, saved addresses, messages, attachments, quotation decisions, confirmation, simulated settlement, review and disputes.
- Provider: dashboard, earnings, availability toggle, jobs, quotation creation/revision, progress updates, evidence uploads, profile, demonstration-document submission, offerings, weekly working hours.
- Admin: dashboard, verification, account suspension/reactivation, dynamic catalog management, booking inspection, dispute decisions, audit logs.
- Shared authentication, account settings, notifications and role-aware navigation.

## Structure

- `src/app`: routes, shared layouts and role gates.
- `src/api`: typed REST client, resource, collection and mutation hooks.
- `src/features`: feature-specific pages and components.
- `src/components`: reusable UI, map and document controls.
- `src/types`, `src/utils`: API response types and common formatting.
- `src/styles`: Obsidian and Lime styling; bundled licensed prototype fonts.

JWTs and the search-location draft are stored in browser session storage for this local demo; private location details are not included in navigation URLs. The backend enforces authorization and booking rules. Pakistan time is used for appointment input and display. All payments and verification documents are fictional/demo-only. The location picker uses MapLibre GL with OpenFreeMap-hosted OpenStreetMap data (no key required). Maps need internet and WebGL support; browser geolocation and manual coordinates remain available if loading fails. The backend checks scheduling eligibility but public provider profiles do not expose weekly hours. Status and notification refreshes are REST-based rather than live GPS or WebSocket updates. Dispute decisions are recorded, not real refunds.

For the university demonstration, use only fictional identities, documents, and addresses.
