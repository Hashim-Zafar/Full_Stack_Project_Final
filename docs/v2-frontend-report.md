# Haazir V2 — Frontend Implementation Report

Branch: `feature/frontend-v2` (from `main` @ 26c8a86). Not merged. The backend was not modified.

## 1. Summary

The frontend was rebuilt into a modular structure:
- 147 source files; the largest is 172 lines.
- Three protected portals plus the public site and onboarding.
- Every screen calls the real API. There are no mock data, placeholder statistics or dead buttons.
- The old `src` was replaced. Every V1 workflow that is still relevant was ported: booking lifecycle, quotations, simulated payment, reviews, disputes, attachments, messages, catalog, verification and audit.

## 2. Completed features

### Authentication and onboarding

- **Sign-in and sign-up.**
  - One sign-in page for all roles, with role-based landing and deep-link return within the user's own area.
  - Customer-only registration.
  - Signed-in users are redirected away from the guest pages.
  - A 401 on an expired token signs the user out.
- **7-step provider application** (`POST /provider-applications`, multipart):
  1. Account.
  2. Business type: independent or team, with a business name for teams.
  3. Location: map, geolocation or coordinates, plus service radius.
  4. Services, with an inspection fee and an optional price range for each.
  5. Weekly hours.
  6. Fictional documents: a demo ID is required, two others are optional; PDF, JPEG or PNG up to 5 MB, plus a "these are fictional" confirmation.
  7. Review with edit links.
  - Each step is validated, and the API rules are re-checked before submit.
- **After submitting:** a confirmation and pending-approval screen. Applicants cannot sign in until approved. Once approved, they sign in normally and start offline.
- **Role routes:** `/provider/*` and `/admin/*` are guarded and lazy-loaded, so customers never download them.

### Customer portal

- **Discovery:**
  - Filters: service, category, text search, when (any time, now, or scheduled with duration), location (saved address, city, map pin or GPS), maximum distance, minimum rating, budget and online-only.
  - Sorting: best match, nearest, top rated or lowest price.
  - Signed-in customers who pick a service get the personalised `/recommendations` ranking and see the match score.
  - Guests can browse too.
- **Provider profile:** team or independent badge, service radius, offerings with prices, and reviews.
- **Booking wizard:**
  1. For me or for someone else, with the recipient's name and phone.
  2. Saved place or a new one, with an option to save it as an address.
  3. Problem description, immediate or scheduled time, and optional photos uploaded as PROBLEM attachments.
  4. Review.
  - A capacity 409 is explained and sends the customer back to the timing step.
- **Saved addresses:** create, edit and delete, with a map.
- **Booking history:** status tabs and pagination.
- **Booking detail:**
  - Dark hero with a progress tracker and an assigned technician card that shows the first name only.
  - Messages (polling), photos, quotation history with approve or reject (with reason), activity timeline.
  - A "next step" panel: confirm completion, simulated payment with the 5% commission shown, cancel with reason, report a problem (dispute), and a review.
  - Payment summary and dispute decisions.
- **Notifications:** inbox with unread and all, mark read or mark all read, deep links, and a badge in the nav. Account page: name and phone.
- **Phones:** a bottom tab bar on small screens.

### Provider portal

Independent providers never see team features: there is no Team nav, `/provider/team` redirects, and there is no employee picker.

- **Dashboard:** real earnings and commission, active jobs, new requests, on-call staff (team) or rating (independent), the next two days' schedule, a team-at-a-glance strip, and alerts for unverified, offline or no-staff states.
- **Top-bar online switch:** a team cannot go online without on-call staff (server rule; the message is shown as a toast).
- **Incoming requests:** accept or decline. For teams, the accept dialog asks for an employee and lists active, skilled staff, with on-call and workload hints. The server makes the final capacity decision.
- **Jobs:**
  - Tabs: in progress, upcoming, awaiting payment, completed and all history.
  - Team providers can filter by employee.
  - Job detail has lifecycle controls (on the way, inspect, start, complete, resume, cancel, dispute), a quotation editor with revisions, messages, before/after photos and payment.
  - Team providers can reassign a job while it is ACCEPTED. After that the control closes, with an explanation.
- **Team:**
  - Directory with stats and an active/inactive filter.
  - Add employee: name, private phone, skills limited to the provider's offerings, and hours.
  - Employee page: on-call switch, deactivate or reactivate (blocked while the employee has jobs), skills, weekly hours (blocked if they would leave an accepted job uncovered), time off (add or remove; overlaps rejected), upcoming jobs, and contact details.
- **Calendar:** week view in Pakistan time, with an employee filter and today highlighted. It stacks on mobile.
- **Services and pricing:** add from the catalog, and edit the inspection fee and price range (client check that minimum ≤ maximum). Removing a service is blocked while it has active jobs (server message shown).
- **Business settings:**
  - Profile: description, experience and radius.
  - Location: map.
  - Business hours.
  - Upgrade from independent to team: one-way, confirmed, refused while there is open work. Teams can edit their name and address.
  - Verification: status, manager note, and upload or download of demo documents.
- **Earnings and analytics:** 30, 90, 365 days or all time. Shows earnings, gross, the 5% commission split, rating, requests by status, and per-employee active and completed jobs for teams.

### Platform manager portal

- **Overview:** commission, provider earnings, bookings, completion rate, average response time, customers, approved and online providers, pending applications, monthly commission, bookings by status, city demand and popular services. Sidebar counters show pending applications and open disputes.
- **Applications:**
  - Filter by status.
  - Detail page: all applicant data, services with catalog names, hours, a location map, and protected document download through the API (the JWT is never put in a URL).
  - Approve with an optional note, or reject with a required reason.
- **Providers:** filter by verification status and change it (approve, suspend, reject or pending) with a note. Workspace documents open in a dialog.
- **Accounts:** customers, providers, managers or everyone, filtered by active or suspended, with suspend and reactivate (a manager cannot act on their own account).
- **Catalog:** categories and services; create, edit and enable/disable switches.
- **Bookings:** every booking with a status filter. Detail is read-only, with an "expire stale request" action.
- **Disputes:** open, resolved, rejected or all. Decisions are recorded as resolve or reject, with a written resolution.
- **Transactions:** totals, monthly gross versus commission, top providers and disputes by status, for a chosen period.
- **Email delivery:** status tabs, attempts, sanitized error, accepted message ID, and retry for failed emails (disabled outside the 23-hour window).
- **Audit log:** paginated, with expandable details.

## 3. Testing

All tests ran against a local disposable database (`haazir_dev`) and the compiled backend, never Supabase.

- **Production build:** `npm run build` (`tsc --noEmit` plus `vite build`) passes. Portals are split into lazy chunks. MapLibre (1 MB) loads only when a map is opened.
- **Browser end-to-end tests** (Playwright with Chrome, desktop 1366 px plus phone 390 px). All checks passed, with no console or page errors.
  1. **Application:**
     - Wizard validation, document requirement, submit and confirmation.
     - A pending applicant cannot sign in.
  2. **Approval:**
     - The manager downloads the document; reject is disabled until a reason is entered; approve.
     - The new team provider signs in and starts offline.
     - Going online is refused without staff. After adding an employee and setting them on call, it succeeds.
  3. **Full team booking lifecycle:**
     - Customer discovers (scheduled, plumbing) and books for someone else at a newly saved address, then sends a message.
     - Team accept requires an employee. Accepted with Plumber One, then reassigned to Plumber Two. Reassign closes once the job is on the way.
     - Inspection, then a two-line quotation (Rs 3,100).
     - The customer sees only the technician's first name.
     - Approve, start, complete, confirm, pay: the payment shows Rs 155 commission.
     - Review submitted. Provider earnings show Rs 2,945.
  4. **Independent provider and admin:**
     - No Team nav; the team route redirects; accept has no picker.
     - Upgrading to team is refused while work is open.
     - Customer opens a dispute during work; the manager records a decision.
     - Suspension hides the provider from discovery.
     - Catalog disable hides the service publicly, and re-enabling restores it.
     - Audit details expand.
  5. **Responsive:** no horizontal overflow on customer, provider and admin pages at 390 px. Drawer navigation, mobile filters and the bottom tab bar all work.
  6. **Edge cases:**
     - Address create, edit and delete; mark all notifications read; account save; customer cancels with a reason.
     - API guards are shown inside dialogs: time off clashing with a job, deactivating an employee who has jobs, removing a service with active jobs.
     - Price-range validation, price update, completed-jobs tab, employee filter, and saving business hours.

## 4. Limitations

- **Map tiles:** OpenFreeMap tiles were blocked in the test sandbox. The fallback (alert, GPS, typed coordinates) was exercised; with internet access the map renders as before.
- **Live updates:** REST polling only; no websockets.
- **Reviews:** the frontend cannot tell whether the customer already reviewed a booking, because there is no GET endpoint. The review form stays visible and the API's duplicate error is shown.
- **Audit log:** shows actor IDs rather than names, because the endpoint returns IDs only.
- **Booking hero for teams:** shows the account holder's name, not the business name, because request payloads do not include the business name.
- **Employee capacity:** the employee picker shows skills, on-call status and workload. Exact capacity (hours, leave, clashes) is decided only by the server at accept.

## 5. Issues for ChatGPT (backend)

1. **Re-approving a suspended provider who has no documents.** `PATCH /admin/providers/:id/verification` with `APPROVED` fails with "A demonstration document is required for approval" when the provider has no workspace documents. Seeded providers have none, and V2 providers' documents live on the application, so a suspended provider cannot be re-approved. The provider must upload a document, or the rule should also accept the approved application's documents. During testing the dev database was fixed directly (local only).
2. **Business name in requests.** Add `provider.businessName` and `provider.businessType` to request views, so customers see the team name instead of the manager's name.
3. **Review status.** Expose whether a request already has a review: a `reviewed` flag on the request view, or `GET /requests/:id/review`.
4. **Actor names in the audit log.** Return an actor name or email with audit entries.
5. **Application documents for providers.** Optionally, let providers see their application documents in the workspace (`GET /providers/me/documents` currently returns only post-approval uploads).

## 6. Running

See `frontend/README.md`. Backend `CORS_ORIGIN` must include `http://localhost:5173`. Only `VITE_API_BASE_URL` is read by the frontend.
