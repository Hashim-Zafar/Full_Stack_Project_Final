# Shared project contract

## Product
Islamabad and Rawalpindi marketplace for household repairs and roadside assistance. Customer chooses a verified provider from location-aware recommendations; no automatic dispatch or continuous GPS. Support own/family recipient, immediate/scheduled requests, in-app communication, inspection, revised quotations, simulated payment, reviews and admin oversight. Admin verifies fictional demo documents. Commission 5% of full approved invoice including fees/materials. No real transfers.

## Conventions
- All API routes beneath /api. Responses JSON (no mandatory envelope), standard Nest exceptions (400/401/403/404/409). List endpoints accept page (default 1), limit (default 20, max 100); respond {items,total,page,limit}. Validate DTOs with class-validator. Avoid returning passwordHash or private documents.
- UUIDs, timestamps UTC ISO strings, timezone Asia/Karachi. Money safe nonnegative integer minor units (100 = PKR 1), bound to database integer limits; round commission using Math.round(totalAmount * 5 / 100), providerEarnings = totalAmount - commissionAmount. Status values uppercase from src/common/enums.
- providerId always ProviderProfile.id, customerId always User.id. CurrentUser() yields {id: User.id,role}; provider ownership resolved by ProviderProfile.userId. JWT Bearer with globally applied AccessGuard, @Roles(UserRole.X) per endpoint; @Public() only intentionally open. Object ownership must also be checked in services.
- Service requests snapshot recipientName, recipientPhone, serviceAddress, latitude/longitude and city. Optional addressId must belong to customer. Never expose private recipient data publicly.
- Core auth POST /auth/register {email,password,name,phone?,role:CUSTOMER|PROVIDER}, POST /auth/login {email,password}, GET /auth/me. Login/register return {accessToken,user}. Provider registration creates pending profile. Admin only seeded/internal.

## Workflow endpoints (Claude)
- POST /requests {providerId,serviceId,addressId?,recipientName,recipientPhone?,serviceAddress,city,latitude,longitude,description,requestType,scheduledAt?,durationMinutes?}. Customer only. scheduledAt required future ISO timestamp with explicit timezone, at most 60 days ahead, for SCHEDULED and absent for IMMEDIATE. durationMinutes defaults 60; range 15–480. Confirm provider eligibility, distance/service radius, saved address ownership.
- GET /requests, GET /requests/:id: scoped to customer or assigned provider; admin can inspect all. Pagination on lists.
- POST /requests/:id/accept, /reject: assigned provider, only REQUESTED. Accept atomically after checking eligibility and non-overlap. Lock provider profile row with pessimistic_write in same transaction, recheck request state under lock, then record status history + notification. Treat immediate job as mutually exclusive with another active immediate job. Scheduled intervals use [start,end); reject overlaps with accepted/active scheduled jobs. Consider immediate job expected duration when checking scheduled overlaps. Overdue active appointments continue blocking immediate acceptance until resolved; discovery and acceptance use the same conflict helper.
- PATCH /requests/:id/status {status,note?}: enforce explicit allowed transition map and actor. POST /requests/:id/cancel {reason?}: permitted prior to work; after work starts use dispute. Add status history to every transition.
- POST /requests/:id/attachments multipart file, attachmentType (PROBLEM/BEFORE/AFTER), limited size and content type; participants only; use safe filenames and private access rather than exposing filesystem paths.
- GET/POST /requests/:id/quotations; create {items:[{description,quantity,unitPrice}],note?}; assigned provider only; compute total and version server-side with locked request; one PENDING quote; retain all versions and prior approved quote until replacement approved.
- POST /quotations/:id/approve, /reject: customer owner only, locked request/quote. On approval supersede previous APPROVED quote before promoting new one, state CONFIRMED or IN_PROGRESS when resuming. Rejected initial quote returns to INSPECTING; rejected revision retains prior approved quote and resumes prior authorized work only after explicit state update. Store PENDING revision while work is paused. Quotation status PENDING/APPROVED/REJECTED/SUPERSEDED.
- POST /requests/:id/payments: customer only, final approved quote, completed job with completionConfirmedAt set by customer, simulated settlement only. Transaction lock request; one payment per request, idempotent retry; status SETTLED and request SETTLED. Server computes amounts, never trusts client totals.
- GET/POST /requests/:id/messages {content}, participants only; persist and generate notification. GET /notifications, PATCH /notifications/:id/read scoped to user.
- POST /requests/:id/review {rating,comment?}: customer owner, completed or settled, one per request. GET /providers/:id/reviews public only for approved providers with active accounts, no recipient private data.
- POST /requests/:id/disputes {reason}: participants, at most one; admin PATCH /admin/disputes/:id {status,resolution}; preserve history.
- GET /provider/analytics: provider's own counts, settled earnings; GET /admin/transaction-analytics admin only; aggregate from stored transactions. ChatGPT can consume this module via API during frontend integration, no new app.module edits.

## Lifecycle
REQUESTED -> ACCEPTED or REJECTED/CANCELLED/EXPIRED.
ACCEPTED -> EN_ROUTE or CANCELLED.
EN_ROUTE -> INSPECTING or CANCELLED.
INSPECTING -> QUOTATION_PENDING or CANCELLED.
QUOTATION_PENDING -> CONFIRMED (initial approval), IN_PROGRESS (approved revision), INSPECTING (initial rejection) or cancellation before work; disputed after work.
CONFIRMED -> IN_PROGRESS or QUOTATION_PENDING or CANCELLED.
IN_PROGRESS -> QUOTATION_PENDING (revised quotation, pause) or COMPLETED or DISPUTED.
COMPLETED -> SETTLED or DISPUTED.
SETTLED -> DISPUTED (if needed). DISPUTED is admin-managed, with recorded resolution; no automatic settlement or refund.
Terminal REJECTED/CANCELLED/EXPIRED. Record state history. Customer confirms completion via dedicated POST /requests/:id/confirm-completion (provider can mark completion only after approved work; customer confirmation required before payment by setting completionConfirmedAt exactly once under request lock).

## Marketplace endpoints (ChatGPT)
GET/PATCH /users/me; GET /providers, /providers/:id; PATCH /providers/me; POST /providers/me/documents; PATCH /providers/me/availability-status; GET/PUT /providers/me/availability; GET/POST/PATCH/DELETE /categories and /services; GET/POST/PATCH/DELETE /providers/me/services; GET/POST/PATCH/DELETE /addresses; GET /recommendations/providers; PATCH /admin/providers/:id/verification; GET /admin/users, /admin/audit-logs, /admin/dashboard. Public listing returns only approved active profiles and public information; admin-only verification. Rank by service match, distance, ratings and preference/budget/history. The two backend branches are now integrated; see backend-integration.md for the final integration notes.

## Integration interface
Inject ProviderEligibilityService from src/modules/providers/services/provider-eligibility.service.ts (global MarketplaceModule). Call assertCanAcceptRequest(providerId,serviceId,scheduledAt?,durationMinutes?,manager?) before acceptance. It validates approved active provider, active service/category, online for immediate or weekly hours for scheduled. Claude must separately enforce service distance, future schedule and conflicts with existing requests within a transaction. Do not import MarketplaceModule into WorkflowModule (already global).
WorkflowModule is Claude-owned composition root already imported by AppModule. Add new workflow modules there; ChatGPT adds marketplace modules to MarketplaceModule. Shared auth and DataSource ready.
