# Marketplace core implementation

Branch: backend/marketplace-core. No changes to workflow module, shared entities, migrations or dependency lock. Follow-up audit hardens shared auth/startup internals without changing API signatures.

## Run
Use README setup (fresh PostgreSQL, migration, seed, npm run start:dev). Test build, lint and unit tests from backend/. With a running local seeded API, run DEMO_SEED_PASSWORD=<local seed password> node test/marketplace-smoke.mjs. This smoke test creates a fictional account and demo document; use a disposable DB. API_BASE defaults to http://localhost:3000/api.

## API reference
All paths use /api. Bearer tokens required except public categories, services and provider discovery. Standard list response {items,total,page,limit}. Prices are integer PKR minor units.

- GET/PATCH /users/me: {name?,phone?}; account role/email cannot be changed using this endpoint.
- GET/POST/PATCH/DELETE /addresses[/id]: customer-only; {label,address,city,latitude,longitude}. An address referenced by booking history cannot be deleted (409).
- GET /categories, /services?categoryId=...: public active catalog. GET /admin/categories, /admin/services: admin includes inactive. POST/PATCH /categories[/id] {name,description?,isActive? (patch only)}; /services additionally {categoryId}; DELETE is soft disable, preserving history.
- GET/PATCH /providers/me: provider profile {description?,experienceYears?,city?,latitude?,longitude?,serviceRadiusKm?}. Coordinates must be supplied as a pair if previously unset.
- GET/POST/PATCH/DELETE /providers/me/services[/id]: offering ID for update/delete; {serviceId (create),inspectionFee?,minPrice?,maxPrice?}. Optional prices may be null.
- GET/PUT /providers/me/availability: replace weekly local-time schedule with {slots:[{dayOfWeek:0–6,startTime:"09:00",endTime:"17:00"}]}. UTC+05:00. Only same-day slots supported; adjacent slots form continuous coverage, overlapping rejected. Existing accepted bookings retain their arrangement.
- PATCH /providers/me/availability-status {isOnline:boolean}: only approved providers with location and active service may go online.
- POST /providers/me/documents: multipart file and documentType DEMO_ID, DEMO_CERTIFICATE or DEMO_EXPERIENCE. 5 MB max, up to ten fictional verification documents per provider, basic signature validation for PDF/JPEG/PNG; fictional documents only. Upload returns metadata, not file path. New submissions move provider to pending and offline. GET /providers/me/documents, GET /admin/providers/:id/documents. GET /provider-documents/:id/download owner/admin only, attachment response. Files stored privately in UPLOAD_ROOT/verification (defaults to uploads/verification). Local demo implementation, not a production identity verification system or malware scanning service.
- GET /admin/providers?verificationStatus=PENDING, PATCH /admin/providers/:id/verification {verificationStatus,note?}. Approval requires at least one pending or approved document, active account and location; rejected documents cannot satisfy approval. Rejection/suspension requires reason. GET /admin/users?role=PROVIDER&accountStatus=ACTIVE, PATCH /admin/users/:id/status {accountStatus,note?}; admin accounts cannot be suspended using this route. User suspension revokes access because guard checks status on every request.
- GET /admin/dashboard, /admin/audit-logs: DB-derived count, status breakdown, settled payment sums, monthly commission/gross, popular services, city demand, current-state completion rate, average first-accept response minutes (null without history), and actor/action logs.
- GET /providers, GET /providers/:id: approved active providers with active offerings. Search parameters below. Return public name, offerings, rating/count, city and approximate service base (2 decimals), not email/phone/documents/private account. No live location tracking.

## Discovery and recommendation
GET /providers?search=plumb&serviceId=<uuid>&categoryId=<uuid>&city=ISLAMABAD&latitude=33.69&longitude=73.04&maxDistanceKm=10&budget=100000&minRating=4&onlineOnly=true&sort=distance&page=1&limit=20
All filters optional. sort: recommended (public defaults to rating), rating, distance, price. Distances are Haversine straight-line, not road ETAs. When supplied, both location coordinates are required and provider service radius enforced. Budget filters the sum of known minimum and inspection fee; estimates exclude inspection fee for scoring and are not final prices. Unknown quote prices remain candidates.

For immediate assistance use requestType=IMMEDIATE (online, no conflict); for scheduled use requestType=SCHEDULED&scheduledAt=<future ISO timestamp>&durationMinutes=60 (working hours and conflict checks). Availability is advisory; workflow must revalidate atomically on acceptance. Overdue unfinished jobs are conservatively treated as busy in recommendations.

GET /recommendations/providers: customer bearer token, same parameters; serviceId/latitude/longitude required. Defaults to immediate, or scheduled if date supplied. Exact service, verified provider, availability, budget and geography are hard eligibility filters. Explainable ranking of eligible candidates uses weighted content-based features:
- proximity 35% (1 / (1 + straight-line km / 5); service radius is an eligibility limit only)
- Bayesian-smoothed rating 30% (prior rating 3.5 and prior count 5)
- budget fit 15% (inspection fee plus estimated range within budget, partial known fit, unknown)
- repeat completed same-service bookings 10% (up to three visits)
- experience 10% (up to ten years)

Output contains score 0–100, component feature values, weights and algorithm version. Score is a heuristic ranking, not a probability or trained model. No paid inference. Unit tests use controlled fixtures to evaluate expected ordering, bounded scores and missing ratings. Larger-scale relevance evaluation would need labelled real-world examples. Search currently loads matching offerings and ranks in memory; appropriate for seeded lab dataset, not large-scale production.

## Integration
ChatGPT modules are registered through MarketplaceModule; Claude modules remain through WorkflowModule. Existing provider eligibility signature unchanged. The audit service is globally exported by AuditModule if transaction code later needs it. Do not duplicate shared providers or entities. No frontend or automatic dispatch.
