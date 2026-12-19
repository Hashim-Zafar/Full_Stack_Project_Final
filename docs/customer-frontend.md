# Customer portal frontend
The customer workspace starts at /customer after sign-in. Existing /discover,
/providers/:id, /book/:id and /bookings routes remain supported.

New routes:
- /customer: customer overview with live counts and recent/upcoming bookings.
- /customer/family: family profile CRUD, permission checkbox, location and historical bookings.
- /customer/saved: favourites and recently booked providers.
- /customer/spending: settled amounts, monthly chart, category and recipient breakdown,
  inclusive Pakistan-date filters, paginated payment history and authenticated HTML receipts.
- /bookings/:id/rebook: fetches a new editable draft and checks provider listing before
  returning to the existing booking wizard; new time and confirmation required.

Provider cards and profile pages show favourite controls and completed-job counts.
The booking wizard includes saved family recipients; the recipient name and phone
come from the selected profile, but the service address can be adjusted.
The existing provider and admin routes remain separate and unchanged.
No new runtime dependencies, credentials or migrations beyond the customer backend
migration are required. Run backend migrations before starting the app.

From frontend: npm run build for TypeScript and production bundle verification;
npm run dev for local development. The existing MapLibre map is lazy-loaded.

## Verification
Production TypeScript/Vite build passed. Chromium smoke testing with intercepted
API contract responses exercised the dashboard, family profile creation, saved
provider toggling, payment receipt download, rebooking submission and mobile
layout without horizontal page overflow. This does not replace testing with a
live Supabase/Resend configuration; the frontend has no hardcoded demo data.
