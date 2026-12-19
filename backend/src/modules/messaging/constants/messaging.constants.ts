import { RequestStatus } from '../../../common/enums';

export const MAX_MESSAGE_LENGTH = 2000;

/** Conversations close once a request ends without work being agreed. */
export const MESSAGING_CLOSED_STATUSES: readonly RequestStatus[] = [
  RequestStatus.REJECTED,
  RequestStatus.CANCELLED,
  RequestStatus.EXPIRED,
];
