# Haazir frontend (V2)

React 18 + TypeScript + Vite, connected to the NestJS API. The Obsidian & Lime design system is in `src/styles`.

## Run locally

Start the backend first (see the root README: migrate, `seed:demo`, start). Then run:

```sh
npm ci
cp .env.example .env   # only VITE_API_BASE_URL; never put secrets in VITE_ variables
npm run dev            # http://localhost:5173
npm run build          # type-check + production bundle
```

Every demo account signs in with your local `DEMO_SEED_PASSWORD`:

| Portal | Account | Home |
| --- | --- | --- |
| Customer | customer@example.test | /customer |
| Independent provider | plumber@example.test, electrician@example.test, mechanic@example.test | /provider |
| Team provider | team@example.test | /provider |
| Platform manager | admin@example.test | /admin |

New providers apply at `/apply`. They can sign in only after a platform manager approves them at `/admin/applications`.

## Structure

- **`src/app`**: the router, role guards, and the lazy provider and admin route bundles.
- **`src/layouts`**: the site, auth and portal shells.
- **`src/api`**: the fetch client and protected file download.
- **`src/hooks`**: data hooks (`useResource`, `usePaged`, `useAllPages`, `useAction`, …).
- **`src/components/ui`**: shared primitives. These include the card, badge, alert, modal, confirm dialog, field, tabs, stats and pager.
- **`src/components/location`** and **`src/components/schedule`**: the MapLibre picker, saved places, and the weekly hours editor and summary.
- **`src/features`**: auth, apply, home, customer, chatbot, requests (the shared booking detail), provider, admin, notifications and account.
- **`src/types`**, **`src/constants`**, **`src/utils`**, **`src/validation`**: API types, enums and labels, formatting and Pakistan-time helpers, and client-side checks that mirror the API rules.

## Notes

- **Sessions and money.** JWTs live in session storage. Money is in PKR minor units. All schedules use Pakistan time (UTC+05:00).
- **Maps.** Maps use OpenFreeMap tiles. If the tiles can't load, you can still type coordinates or use your browser location.
- **Live updates.** Refreshes use REST polling: the unread count every 45 s and chat every 15 s while the tab is visible. There are no websockets.
- **Demo data.** Payments are simulated, and documents and people are fictional.

Customer workspace: overview, family profiles, saved providers, spending and receipts, rebooking, and the authenticated Haazir support widget. See `docs/chatbot.md`.

### Address autofill
“Use my location” requires browser permission and normally HTTPS or localhost. When an address field is visible, coordinates are sent to a Photon reverse-geocoding endpoint (OpenStreetMap data) only on this explicit action; the user can correct the returned address. The public Photon demo endpoint is suitable for limited demo traffic, not guaranteed production availability. Set `VITE_REVERSE_GEOCODER_URL` to your own Photon-compatible endpoint for production. If lookup fails, the pin is still set and the user can enter their address manually.
