import { RequestStatus, RequestType } from '../../../common/enums';
import {
  IMMEDIATE_RESPONSE_WINDOW_MINUTES,
  REQUEST_TRANSITIONS,
} from '../constants/request-transitions.constants';

export function canTransition(from: RequestStatus, to: RequestStatus): boolean {
  return REQUEST_TRANSITIONS[from].includes(to);
}

/** A REQUESTED job is stale when its scheduled start passed or an immediate one went unanswered. */
export function isResponseWindowClosed(
  request: { requestType: RequestType; scheduledAt: Date | null; createdAt: Date },
  now: Date,
): boolean {
  if (request.requestType === RequestType.SCHEDULED) {
    return request.scheduledAt !== null && request.scheduledAt.getTime() <= now.getTime();
  }
  const deadline = request.createdAt.getTime() + IMMEDIATE_RESPONSE_WINDOW_MINUTES * 60_000;
  return deadline <= now.getTime();
}

/** Work resumes in IN_PROGRESS only when the pause happened during work; otherwise CONFIRMED. */
export function resumeStatusFor(pausedFrom: RequestStatus | null): RequestStatus {
  return pausedFrom === RequestStatus.IN_PROGRESS
    ? RequestStatus.IN_PROGRESS
    : RequestStatus.CONFIRMED;
}
