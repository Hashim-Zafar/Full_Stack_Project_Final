import { DisputeStatus, RequestStatus } from '../../../common/enums';

/** Disputes cover work that started; earlier problems are handled by cancellation. */
export const DISPUTABLE_STATUSES: readonly RequestStatus[] = [
  RequestStatus.QUOTATION_PENDING,
  RequestStatus.IN_PROGRESS,
  RequestStatus.COMPLETED,
  RequestStatus.SETTLED,
];

export const DISPUTE_FINAL_STATUSES = [DisputeStatus.RESOLVED, DisputeStatus.REJECTED] as const;
export type DisputeFinalStatus = (typeof DISPUTE_FINAL_STATUSES)[number];
