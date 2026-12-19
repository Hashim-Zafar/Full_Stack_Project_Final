import { RequestStatus } from '../enums';

export const DEFAULT_DURATION_MINUTES = 60;
export const MIN_DURATION_MINUTES = 15;
export const MAX_DURATION_MINUTES = 480;
export const MAX_SCHEDULE_AHEAD_DAYS = 60;
export const ACTIVE_JOB_STATUSES: readonly RequestStatus[] = [
  RequestStatus.ACCEPTED,
  RequestStatus.EN_ROUTE,
  RequestStatus.INSPECTING,
  RequestStatus.QUOTATION_PENDING,
  RequestStatus.CONFIRMED,
  RequestStatus.IN_PROGRESS,
];
