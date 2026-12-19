# Backend hardening while frontend-v2 is underway

Base: integrated backend 26c8a86. No frontend changes, new API routes, entity changes, npm dependencies, or migrations.

## Fixes

1. **Departure capacity:** previously accepting non-overlapping scheduled appointments did not prevent a worker from marking both EN_ROUTE early. Status updates to EN_ROUTE now take the provider lock before the request lock, recheck the assigned worker's actual occupancy, and return 409 if another started job or accepted time window would conflict. Immediate or late departures use a fresh duration estimate; early scheduled departures keep the original booked end as a minimum. Different employees remain independent. Already booked jobs can proceed even if the provider manually goes offline.
2. **Team online status:** turning off/deactivating the last qualified on-call employee now puts the provider offline in the same transaction. A shared check is used on the Go Online endpoint. Switching a worker back on call does not automatically go online; the provider chooses to go online again.
3. **Auth abuse protection:** login and registration now have bounded process-local IP-based request limits: 30 login attempts per 5 minutes, 10 registrations per 15 minutes. Excess requests return HTTP 429. Existing roles and token formats unchanged. For deployment behind a proxy or with multiple replicas, configure trusted proxy and shared rate limiting (do not blindly trust arbitrary forwarded headers).

4. **Midnight regression fixture:** the existing overlapping-booking test now selects a same-day 15-minute window even near midnight in Asia/Karachi; the original busy-provider assertion remains unchanged. This prevents a false failure caused by weekly hours rather than booking conflict.

## Frontend notes

- Handle 409 on departure and reload job state if another booking has occupied the worker.
- After changing employee availability, reload the provider profile so the online switch stays accurate.
- Handle 429 from login/signup with the server's message. Existing API shapes remain unchanged.

## Remaining demo/production distinctions

- Unanswered requests are expired upon attempted acceptance (or admin action), not via an automatic expiry scheduler; stale REQUESTED records may remain visible until acted on.
- Availability is a manual switch, not GPS tracking. Actual job overruns/arrival times are not estimated by a routing service. Calendar uses booked windows.
- Public application and authentication rate limiting is process-local; no production-grade distributed limiter or email ownership verification.
- Email uses an outbox, fake transport tests and sanitized retry logs; actual Resend delivery still needs a verified sender and controlled inbox. No real email was sent during audit.
- The document upload service is intended for fictional demonstration documents, not storing real identity records.
- Payment settlement is a simulation. No actual payment gateway was added.
- PostgreSQL driver logs a query concurrency deprecation warning during transactions; existing calls pass with installed dependencies. Revisit before upgrading to pg 9.
- Frontend and full browser end-to-end demo remain awaiting Claude's branch.
