import { RequestStatus, RequestType } from '../../../common/enums';
import { canTransition, isResponseWindowClosed, resumeStatusFor } from './request-status.helper';

const S = RequestStatus;

describe('request lifecycle rules', () => {
  it.each([
    [S.REQUESTED, S.ACCEPTED],
    [S.INSPECTING, S.QUOTATION_PENDING],
    [S.QUOTATION_PENDING, S.INSPECTING],
    [S.IN_PROGRESS, S.QUOTATION_PENDING],
    [S.COMPLETED, S.SETTLED],
    [S.SETTLED, S.DISPUTED],
  ])('allows %s -> %s', (from, to) => expect(canTransition(from, to)).toBe(true));

  it.each([
    [S.REQUESTED, S.IN_PROGRESS],
    [S.IN_PROGRESS, S.CANCELLED],
    [S.COMPLETED, S.IN_PROGRESS],
    [S.CANCELLED, S.ACCEPTED],
    [S.DISPUTED, S.SETTLED],
  ])('blocks %s -> %s', (from, to) => expect(canTransition(from, to)).toBe(false));

  it('resumes paused work in the status it was paused from', () => {
    expect(resumeStatusFor(S.IN_PROGRESS)).toBe(S.IN_PROGRESS);
    expect(resumeStatusFor(S.CONFIRMED)).toBe(S.CONFIRMED);
    expect(resumeStatusFor(S.INSPECTING)).toBe(S.CONFIRMED);
  });

  describe('response window', () => {
    const now = new Date('2027-01-10T10:00:00Z');

    it('closes an immediate request after 30 minutes', () => {
      const base = { requestType: RequestType.IMMEDIATE, scheduledAt: null };
      expect(
        isResponseWindowClosed({ ...base, createdAt: new Date('2027-01-10T09:45:00Z') }, now),
      ).toBe(false);
      expect(
        isResponseWindowClosed({ ...base, createdAt: new Date('2027-01-10T09:30:00Z') }, now),
      ).toBe(true);
    });

    it('closes a scheduled request once its start time passes', () => {
      const base = {
        requestType: RequestType.SCHEDULED,
        createdAt: new Date('2027-01-01T00:00:00Z'),
      };
      expect(
        isResponseWindowClosed({ ...base, scheduledAt: new Date('2027-01-10T11:00:00Z') }, now),
      ).toBe(false);
      expect(
        isResponseWindowClosed({ ...base, scheduledAt: new Date('2027-01-10T10:00:00Z') }, now),
      ).toBe(true);
    });
  });
});
