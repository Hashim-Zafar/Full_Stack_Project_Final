# Haazir customer experience backend

All new routes are relative to /api and require a CUSTOMER bearer token. Existing provider and manager contracts remain intact. No frontend changes are included.

## API contract

| Method | Route | Response / body |
|---|---|---|
| GET | /customer/dashboard | activeBookings, pendingRequests, quotationsAwaitingApproval, familyCount, favoriteCount, unreadNotifications, upcoming, recent, totalSpent, monthSpent, currency, amountUnit |
| GET | /customer/family-members | items, total, page, limit (active only) |
| POST | /customer/family-members | FamilyMember body below; returns saved profile |
| PUT | /customer/family-members/:id | full FamilyMember body; returns updated profile |
| DELETE | /customer/family-members/:id | { deleted: true }; archives, preserving old bookings |
| GET | /customer/favorites | items: {providerId, savedAt, provider}; paginated |
| PUT | /customer/favorites/:providerId | {providerId, favorite: true}; idempotent |
| DELETE | /customer/favorites/:providerId | {providerId, favorite: false}; idempotent |
| GET | /customer/recent-providers | items: {providerId, lastBookedAt, provider}; paginated |
| GET | /customer/rebook/:requestId | sourceRequestId, provider, providerAvailable, recipientNeedsReview, draft |
| GET | /customer/spending | currency, amountUnit, totalAmount, bookingCount, byCategory, byFamily, monthly |
| GET | /customer/payments | paginated items: id, requestId, familyMemberId, recipientName, serviceName, providerId, providerName, totalAmount, settledAt |
| GET | /customer/invoices/:requestId | downloadable printable HTML receipt (authenticated blob) |

Family body: name, relationship, phone (optional), address, city (ISLAMABAD or RAWALPINDI), latitude, longitude, consentConfirmed (must be true; self-attested permission). On booking, prefill address/coordinates from the profile and send optional familyMemberId with the existing POST /requests body. The backend verifies ownership and snapshots name/phone; current location/address remains editable. GET /requests accepts familyMemberId for customer history. Archived contacts are excluded from new bookings; historical records retain recipient details and family association. Cross-account records are not accessible.

Favorites and recent providers contain the public discovery model; provider can be null if no longer publicly listed. Discovery results now include completedJobs (completed or settled bookings). Rebooking is a draft, NOT automatic booking: select a new time, check availability, review recipient and address, then submit POST /requests. providerAvailable only means the service is currently publicly listed by that provider, not that a time slot is available. If recipientNeedsReview is true, reconfirm recipient manually. No previous payment, quotation, or date is reused.

Spending/payments accept optional familyMemberId and ISO date-times with explicit timezone for from (inclusive) and to (exclusive). Analytics group by Pakistan time and count only settled simulated payments. byCategory and byFamily contain {id,name,totalAmount,bookingCount}; monthly contains {month,totalAmount,bookingCount}. Monetary amounts are integer minor units (100 = PKR 1). All lists support page and limit. Receipt is HTML designed for printing, not a tax invoice or actual proof of money transfer.

Appointment reminders: the server polls once a minute for accepted scheduled bookings due within one hour, sends one notification to each participant via transactional email outbox (APPOINTMENT_REMINDER). The existing EMAIL_ENABLED and Resend settings apply. BOOKING_REMINDERS_ENABLED=false disables polling; default enabled. Reminder processing needs the backend running before appointment time. Notifications are queued transactionally, not guaranteed instantaneous delivery.

## Running

From backend run `npm run migration:run`, then `npm run start:dev`. Migration 1760000003000 adds two tables and two columns; existing data is preserved. No new credentials or packages required. Do not run demo seed on a production database. Payment simulation remains unchanged.

## Frontend integration

Keep the Obsidian/Lime design and existing service-discovery/booking routes. Add a customer overview, family management, favorites/recent providers, booking-again action, spending/payment history, receipt downloads and reminder notification label. Add favorite toggles on provider cards, family selector on booking form, and family filter in booking history. Use existing API client and authentication. Handle empty, loading and error states, hidden providers, archived profiles, and 409 conflicts. No invented API routes, real payment integration or duplicate direct email calls.
