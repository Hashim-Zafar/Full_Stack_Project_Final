import { RequestStatus } from '../../../common/enums';

export const MIN_RATING = 1;
export const MAX_RATING = 5;
export const MAX_REVIEW_COMMENT_LENGTH = 1000;

/** COMPLETED additionally requires the customer's completion confirmation. */
export const REVIEWABLE_STATUSES: readonly RequestStatus[] = [
  RequestStatus.COMPLETED,
  RequestStatus.SETTLED,
];
