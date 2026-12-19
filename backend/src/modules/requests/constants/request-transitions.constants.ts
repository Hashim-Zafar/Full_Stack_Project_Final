import { RequestStatus } from '../../../common/enums';

const S = RequestStatus;

/** Complete lifecycle graph from docs/project-contract.md. Every status change is checked against it. */
export const REQUEST_TRANSITIONS: Readonly<Record<RequestStatus, readonly RequestStatus[]>> = {
  [S.REQUESTED]: [S.ACCEPTED, S.REJECTED, S.CANCELLED, S.EXPIRED],
  [S.ACCEPTED]: [S.EN_ROUTE, S.CANCELLED],
  [S.EN_ROUTE]: [S.INSPECTING, S.CANCELLED],
  [S.INSPECTING]: [S.QUOTATION_PENDING, S.CANCELLED],
  [S.QUOTATION_PENDING]: [S.CONFIRMED, S.IN_PROGRESS, S.INSPECTING, S.CANCELLED, S.DISPUTED],
  [S.CONFIRMED]: [S.IN_PROGRESS, S.QUOTATION_PENDING, S.CANCELLED],
  [S.IN_PROGRESS]: [S.QUOTATION_PENDING, S.COMPLETED, S.DISPUTED],
  [S.COMPLETED]: [S.SETTLED, S.DISPUTED],
  [S.SETTLED]: [S.DISPUTED],
  // DISPUTED is managed by administrators through the dispute record; it never auto-settles.
  [S.DISPUTED]: [],
  [S.REJECTED]: [],
  [S.CANCELLED]: [],
  [S.EXPIRED]: [],
};

/** Transitions a provider may request through PATCH /requests/:id/status. */
export const PROVIDER_STATUS_UPDATES: Readonly<
  Partial<Record<RequestStatus, readonly RequestStatus[]>>
> = {
  [S.ACCEPTED]: [S.EN_ROUTE],
  [S.EN_ROUTE]: [S.INSPECTING],
  [S.CONFIRMED]: [S.IN_PROGRESS],
  [S.IN_PROGRESS]: [S.COMPLETED],
  // Resuming authorised work after a rejected revision; further guarded in the service.
  [S.QUOTATION_PENDING]: [S.CONFIRMED, S.IN_PROGRESS],
};

/** Transitions an administrator may request through PATCH /requests/:id/status. */
export const ADMIN_STATUS_UPDATES: Readonly<
  Partial<Record<RequestStatus, readonly RequestStatus[]>>
> = {
  [S.REQUESTED]: [S.EXPIRED],
};

/** Jobs that occupy a provider's time and therefore block overlapping bookings. */
export const ACTIVE_JOB_STATUSES: readonly RequestStatus[] = [
  S.ACCEPTED,
  S.EN_ROUTE,
  S.INSPECTING,
  S.QUOTATION_PENDING,
  S.CONFIRMED,
  S.IN_PROGRESS,
];

/** Statuses where cancellation is still allowed (work has not started). */
export const CUSTOMER_CANCELLABLE_STATUSES: readonly RequestStatus[] = [
  S.REQUESTED,
  S.ACCEPTED,
  S.EN_ROUTE,
  S.INSPECTING,
  S.QUOTATION_PENDING,
  S.CONFIRMED,
];

/** Providers decline REQUESTED jobs through /reject, so they cancel only after accepting. */
export const PROVIDER_CANCELLABLE_STATUSES: readonly RequestStatus[] = [
  S.ACCEPTED,
  S.EN_ROUTE,
  S.INSPECTING,
  S.QUOTATION_PENDING,
  S.CONFIRMED,
];

export const TERMINAL_STATUSES: readonly RequestStatus[] = [S.REJECTED, S.CANCELLED, S.EXPIRED];

/** An unanswered immediate request becomes stale after this many minutes. */
export const IMMEDIATE_RESPONSE_WINDOW_MINUTES = 30;
