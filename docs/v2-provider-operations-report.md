# Haazir V2 — Provider Operations: Backend Handoff Report

Branch: `feature/provider-operations` (from foundation `5f70407`). Not merged to `main`.
Scope: backend only. Frontend work has not started and waits for integration sign-off.

## 1. What was built

| Area | Where |
| --- | --- |
| Shared capacity rule | `backend/src/modules/provider-capacity/` (new, `@Global`) |
| Staff, schedules, leave, business type, calendar | `backend/src/modules/provider-employees/` (new) |
| Employee-aware accept + reassignment | `backend/src/modules/requests/` |
| Discovery / recommendations | `backend/src/modules/discovery/` (recommendations reuse `DiscoveryService.candidates`) |
| Team online rule | `providers/services/provider-profile.service.ts` (`setOnline`) |
| Analytics | `analytics/services/provider-analytics.service.ts` |

No entity, enum or migration was changed. No schema change was needed.

## 2. Endpoints

All `providers/me/*` routes are `PROVIDER` only and scoped to the caller's own profile. A foreign or
unknown employee id always returns **404 "Employee not found"**.

### Staff (TEAM providers)

| Method & path | Body / query | Notes |
| --- | --- | --- |
| `GET /api/providers/me/employees` | `?status=ACTIVE\|INACTIVE&page&limit` | Paginated `{items,total,page,limit}`; each item has `serviceIds`, `activeJobCount`, `phone` (provider-only) |
| `POST /api/providers/me/employees` | `{name, phone?, serviceIds[≥1], workingHours[≥1]}` | Atomic. Skills must be services the provider offers (400). Starts `ACTIVE`, `isAvailableNow:false`. Independent providers get 409 |
| `GET /api/providers/me/employees/:id` | — | Detail: `services`, `workingHours` (HH:mm), current/future `timeOff`, up to 10 `upcomingJobs` |
| `PATCH /api/providers/me/employees/:id` | `{name?, phone?, status?, isAvailableNow?, serviceIds?}` | `serviceIds` replaces the set. 409 when: deactivating with active jobs; removing a skill used by an active job; inactive + available. Deactivation auto-clears `isAvailableNow`. No delete |
| `PUT /api/providers/me/employees/:id/availability` | `{slots[≥1]}` | 409 if the new hours no longer cover an accepted future scheduled job |
| `GET /api/providers/me/employees/:id/time-off` | — | `{items}` current and future |
| `POST /api/providers/me/employees/:id/time-off` | `{startsAt, endsAt, reason?}` explicit timezone | ≤ 90 days, starts ≤ 365 days ahead, must end in future. 409 on overlap with other leave or with assigned work |
| `DELETE /api/providers/me/employees/:id/time-off/:timeOffId` | — | `{deleted:true}`; 404 if not this employee's |

### Business, calendar, active jobs

| Method & path | Body / query | Notes |
| --- | --- | --- |
| `PATCH /api/providers/me/business` | `{businessType:'TEAM', businessName, businessAddress?}` | One-way upgrade. 409 if any `REQUESTED` or active job exists; sets provider offline. Already TEAM → edits name/address. `INDEPENDENT` on a team → 409 (no downgrade) |
| `GET /api/providers/me/calendar` | `?from&to` (explicit timezone, ≤ 62 days) `&employeeId?` | `{items:[{requestId, assignedEmployeeId, assignedEmployeeName, status, requestType, start, end, serviceName, recipientName}]}`. Active + COMPLETED + SETTLED. Immediate jobs start at their accepted time |
| `GET /api/providers/me/active-jobs` | `?employeeId?` | Same item shape, ACCEPTED…IN_PROGRESS, earliest first |

### Requests (changed)

| Method & path | Change |
| --- | --- |
| `POST /api/requests/:id/accept` | Optional body `{employeeId?}`. TEAM → required (400 if missing). INDEPENDENT → must be absent (400). The old no-body call still works for independents |
| `PATCH /api/requests/:id/assignment` | **New.** `{employeeId}`. TEAM provider only, status `ACCEPTED` only (409 once EN_ROUTE). Customers 403. Audited as `REQUEST_EMPLOYEE_REASSIGNED` with before/after ids |
| `GET /api/requests`, `GET /api/requests/:id` | Provider/admin: `assignedEmployeeId` + `assignedEmployee:{id,name}`. Customer: `assignedEmployee:{firstName}` only, no id, never a phone. `?employeeId=` filter for provider/admin; 400 for customers |
| `POST /api/requests` | Now runs the full capacity check (see §4) |

### Other response changes

- `GET /api/providers` and `/api/providers/:id`, recommendations: each provider gains `businessType` and `businessName`. No staff data.
- `PATCH /api/providers/me/availability-status {isOnline:true}`: a TEAM provider needs at least one ACTIVE employee who is `isAvailableNow` and skilled in an active offered service (409 otherwise).
- `GET /api/provider/analytics` gains `businessType`, `activeJobsCount` (current, not date-filtered), `employeeCount`, `activeEmployeeCount`, `perEmployee:[{employeeId,name,status,activeJobs,completedJobs}]`. No income split.

### New 409 messages (stable, safe to show)

`Provider has no active staff for this service`, `No employee is available during this time`,
`Employee is inactive`, `Employee does not offer this service`, `Employee is not available for immediate work`,
`Outside the employee working hours`, `Employee has time off during this time`,
`Employee already has a booking during this time`. Existing messages (`Provider is offline`,
`Outside provider working hours`, `Provider already has a booking during this time`) are unchanged.

## 3. Architectural decisions

1. **One capacity rule.** `evaluateProviderCapacity(provider, query, acceptedTimes)` is a pure function.
   `CapacitySnapshotService.load(providerIds, now, manager)` loads everything in a fixed number of queries
   (batched for discovery, inside the locked transaction for accept/reassign).
   `ProviderCapacityService.evaluate/assertAvailable` adds the bookability checks (offering, approval,
   account, active service/category) and maps reasons to HTTP errors. `ProviderEligibilityService` keeps
   its V1 signature and delegates, so nothing else had to change.
2. **Rules.**
   - Immediate work: provider online switch; for TEAM, an ACTIVE, skilled, on-call employee without leave or a
     clashing job. Weekly hours are not checked for immediate work (V1 on-call behaviour kept).
   - Scheduled work: provider weekly hours, and for TEAM the employee's weekly hours, no leave, no clash.
   - Conflicts are per employee for TEAM and per provider for INDEPENDENT, using the existing
     `hasBookingConflict` (half-open intervals, overdue jobs stay busy, immediate-vs-immediate blocked).
   - A TEAM provider is listed in discovery only if at least one active employee has the skill, even with no time asked.
3. **Locking.** Every accept, reassignment and every staff/schedule/leave/business write takes
   `pessimistic_write` on the provider profile row first, then the request row, then the employee row.
   Serialising per provider makes "check then write" safe: tests prove two employees can take the same slot
   while six concurrent accepts for one employee produce exactly one success. Because the provider lock
   already serialises the accept, the employee row is not locked again during accept; staff mutations do lock it.
4. **Twin cities.** With `latitude/longitude`, distance and `serviceRadiusKm` decide and `city` is ignored;
   `city` filters only coordinate-less searches.
5. **Privacy.** Employee phone numbers are returned only by `providers/me/employees*`. They are never in
   request, discovery, calendar or audit payloads (the audit stores `phoneChanged:true` only).

## 4. Behaviour changes to review

- **Request creation now checks capacity.** V1 only checked eligibility at creation, so a customer could create a request for a
  busy time and get a 409 only on accept. Now creation returns 409 at once, matching discovery.
  Three V1 integration tests were updated for this:
  - `workflow-guards`: overlap now 409 at creation.
  - `integration-audit-probe`: overdue job now 409 at creation.
  - `workflow-lifecycle`: the messaging test now books a later slot.
  REQUESTED requests still do not reserve time, so many customers can request the same slot; acceptance decides.
- `BookingConflictService` was removed (replaced by the capacity rule).

## 5. Test results (disposable local PostgreSQL 16 only — never Supabase)

| Check | Result |
| --- | --- |
| `npm run build` | pass |
| `npm run lint` (`--max-warnings=0`) | pass |
| `npm test` with `TEST_DATABASE_URL=…/marketplace_test` | **18 suites, 105 tests passed** (62 existing + 15 capacity unit + 28 provider-operations integration) |
| Provider-operations + workflow suites, 3 repeated runs | 45/45 each run (no concurrency flakes) |
| `test/v2-schema-smoke.mjs fresh` on new `v2_fresh_test` | pass (both phases) |
| `test/v2-schema-smoke.mjs upgrade` on new `v2_upgrade_test` | pass (both phases) |
| Compiled app boot against `v2_fresh_test` | 84 routes mapped incl. all new routes |

The integration suite covers:
- Upgrade rules.
- Roster validation.
- Foreign-employee 404.
- Online rule.
- Employee required/forbidden on accept.
- Two employees sharing a slot.
- The same-employee race (1 of 6).
- The immediate on-call switch.
- Employee hours.
- Customer/provider/admin views.
- The `employeeId` filter.
- No phone leakage.
- Reassignment (success, busy, unqualified, after EN_ROUTE, customer 403, audit row).
- The hours guard.
- Leave overlap and blocking.
- Skill removal and deactivation guards.
- Calendar range and timezone checks.
- Active jobs.
- Analytics.
- Twin-city discovery.

## 6. Limitations and follow-ups

1. **No reassignment notification.** `NotificationType` and email templates are owned by the other
   workstream, so the customer is not notified when the employee changes. Suggested: `REQUEST_EMPLOYEE_CHANGED`
   sent via the existing `NotificationsService.notify` (interface unchanged).
2. **Offering removal does not touch employee skills.** Removing a provider offering leaves `employee_services` rows;
   they are harmless because capacity requires the offering, but the frontend should hide them or the
   offering service could reject/clean up. Not changed because it is outside the agreed file scope.
3. **Provider-level hours edits** (`PUT /providers/me/availability`) still do not check accepted future jobs (V1 behaviour).
4. **Seed data.** `database/seeders/demo.ts` is shared and was not edited. The demo needs one TEAM provider with 2–3 employees
   (skills, hours, one on call) to show the feature; please coordinate who adds it.
5. Time off cannot be edited, only deleted and re-added.
6. `marketplace.module.ts` (shared composition) was edited only to import `ProviderCapacityModule` and `ProviderEmployeesModule`.

## 7. Frontend integration requirements

- **Types** (`frontend/src/types/api.ts`):
  - `ProviderResult` gets `businessType` and `businessName`.
  - `RequestView` gets `assignedEmployeeId?` and `assignedEmployee: {id,name} | {firstName} | null`.
  - `ProviderAnalytics` gets the new fields.
  - Add the Employee, EmployeeDetail, ScheduleItem and TimeOff types.
- **Accept flow:** for TEAM providers, show an employee picker before `POST /requests/:id/accept {employeeId}`.
  To pick candidates, call `GET /providers/me/employees?status=ACTIVE` and filter on the skill. The server is
  the final judge, so show its 409 message as returned.
- **Request detail (provider):** show a "Change employee" control while status is `ACCEPTED` → `PATCH /requests/:id/assignment`.
- **Customer request detail:** show `assignedEmployee.firstName` when present.
- **New provider pages:**
  - Staff list and detail, covering skills, hours, time off and the on-call toggle.
  - Business upgrade.
  - Calendar: always send ISO times with an offset, max 62 days.
  - Active jobs.
- **Going online:** a TEAM provider's "Go online" can 409 until an employee is on call. Surface the message.
- **Request creation:** creating a request can now 409 with a capacity message. Show it and suggest another time.
