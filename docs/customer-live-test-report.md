# Customer acceptance test — real frontend, NestJS and PostgreSQL

Tested on a temporary PostgreSQL database, migrated and seeded with fictional
accounts. The browser used the real API (no intercepted/mock responses).
Email delivery was disabled and all recipients used reserved fictional domains.
No production/Supabase data, real payments or live email were used.

## Results
- All 124 automated backend tests across 21 suites passed, including scheduled
  reminder creation and deduplication.
- Frontend production build passed (existing lazy MapLibre size warning).
- 11 browser acceptance scenarios passed:
  1. Customer, provider and administrator login; initial customer dashboard.
  2. Family profile create, update and persistence after refresh.
  3. Discovery at the family location; distance, budget and rating filters;
     add preferred provider.
  4. Booking wizard creates a scheduled request with the selected family member.
  5. Provider acceptance; overlapping request rejected with HTTP 409.
  6. Acceptance notification; provider progress, quote submission, customer
     approval, completion, confirmation and simulated settlement. PKR 1,200
     total, PKR 60 commission, PKR 1,140 provider earnings.
  7. Spending totals/grouping, month and family filters, downloaded printable
     HTML receipt with matching line items and amount.
  8. Recently booked provider and rebooking with a new scheduled date.
  9. Archiving preserves both bookings; removing favourite persists.
  10. Second customer denied access to other customer's booking, receipt and
      rebooking draft; spending isolated.
  11. Mobile dashboard at 390px viewport; no page-width overflow.

The email outbox recorded expected events for new requests (including manager),
acceptance, progress, quotation submission/approval, completion confirmation and
settlement. All rows were intentionally marked SKIPPED; actual Resend delivery
was not tested.

## Defect found and repaired
Family navigation state was lost when discovery updated its URL query string.
Consequently, the recipient reverted to the logged-in customer. Search state now
preserves router navigation state, including the selected family profile, and
booking-to-provider back links retain the selection. Re-ran the entire browser
journey successfully against newly seeded PostgreSQL after the correction.

Remaining verification: user's own Supabase connection and live Resend delivery,
production external map tiles. No code changes to provider/admin modules.
