import {
  ProviderBusinessType,
  ProviderEmployeeStatus,
  RequestStatus,
  RequestType,
} from '../../../common/enums';
import { ServiceRequest } from '../../../database/entities';
import { CapacityReason } from '../enums/capacity-reason.enum';
import {
  CapacityQuery,
  EmployeeCapacityProfile,
  ProviderCapacityProfile,
} from '../types/capacity.types';
import { evaluateProviderCapacity, hasQualifiedStaff } from './evaluate-capacity.helper';

const SERVICE = 'svc-plumbing';
const ALL_WEEK = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '00:00',
  endTime: '23:59',
}));
/** Monday 2027-01-04 10:00 Asia/Karachi. */
const MONDAY_10 = new Date('2027-01-04T05:00:00Z');
const NOW = new Date('2027-01-03T05:00:00Z');

const employee = (id: string, overrides: Partial<EmployeeCapacityProfile> = {}) => ({
  id,
  status: ProviderEmployeeStatus.ACTIVE,
  isAvailableNow: true,
  serviceIds: new Set([SERVICE]),
  slots: ALL_WEEK,
  timeOff: [],
  ...overrides,
});

const job = (overrides: Partial<ServiceRequest>): ServiceRequest =>
  ({
    id: 'job-1',
    requestType: RequestType.SCHEDULED,
    scheduledAt: MONDAY_10,
    createdAt: NOW,
    durationMinutes: 60,
    status: RequestStatus.ACCEPTED,
    assignedEmployeeId: null,
    ...overrides,
  }) as ServiceRequest;

const provider = (overrides: Partial<ProviderCapacityProfile> = {}): ProviderCapacityProfile => ({
  id: 'p1',
  businessType: ProviderBusinessType.TEAM,
  isOnline: true,
  hours: ALL_WEEK,
  activeJobs: [],
  employees: [employee('e1'), employee('e2')],
  ...overrides,
});

const scheduled = (overrides: Partial<CapacityQuery> = {}): CapacityQuery => ({
  serviceId: SERVICE,
  requestType: RequestType.SCHEDULED,
  start: MONDAY_10,
  durationMinutes: 60,
  now: NOW,
  ...overrides,
});

const evaluate = (p: ProviderCapacityProfile, q: CapacityQuery) =>
  evaluateProviderCapacity(p, q, new Map());

describe('evaluateProviderCapacity', () => {
  describe('independent providers (v1 behaviour)', () => {
    const solo = (o: Partial<ProviderCapacityProfile> = {}) =>
      provider({ businessType: ProviderBusinessType.INDEPENDENT, employees: [], ...o });

    it('is available with no conflicts and returns no employees', () => {
      expect(evaluate(solo(), scheduled())).toEqual({
        available: true,
        mode: 'SELF',
        employeeIds: [],
        reason: null,
      });
    });
    it('blocks overlapping work for the whole provider', () => {
      expect(evaluate(solo({ activeJobs: [job({})] }), scheduled()).reason).toBe(
        CapacityReason.PROVIDER_BUSY,
      );
    });
    it('ignores the request being re-evaluated', () => {
      expect(
        evaluate(solo({ activeJobs: [job({})] }), scheduled({ excludeRequestId: 'job-1' }))
          .available,
      ).toBe(true);
    });
    it('needs the online switch for immediate work, not weekly hours', () => {
      const q = scheduled({ requestType: RequestType.IMMEDIATE, start: NOW });
      expect(evaluate(solo({ isOnline: false }), q).reason).toBe(CapacityReason.OFFLINE);
      expect(evaluate(solo({ hours: [] }), q).available).toBe(true);
    });
    it('needs provider hours for scheduled work', () => {
      expect(evaluate(solo({ hours: [] }), scheduled()).reason).toBe(CapacityReason.OUTSIDE_HOURS);
    });
  });

  describe('team providers', () => {
    it('lists every free qualified employee', () => {
      expect(evaluate(provider(), scheduled()).employeeIds).toEqual(['e1', 'e2']);
    });
    it('lets a second employee take overlapping work', () => {
      const result = evaluate(
        provider({ activeJobs: [job({ assignedEmployeeId: 'e1' })] }),
        scheduled(),
      );
      expect(result.available).toBe(true);
      expect(result.employeeIds).toEqual(['e2']);
    });
    it('is busy once every employee is booked', () => {
      const jobs = [
        job({ id: 'a', assignedEmployeeId: 'e1' }),
        job({ id: 'b', assignedEmployeeId: 'e2' }),
      ];
      expect(evaluate(provider({ activeJobs: jobs }), scheduled()).reason).toBe(
        CapacityReason.NO_EMPLOYEE_AVAILABLE,
      );
    });
    it('reports a specific blocker for a chosen employee', () => {
      const p = provider({
        employees: [
          employee('inactive', { status: ProviderEmployeeStatus.INACTIVE, isAvailableNow: false }),
          employee('unskilled', { serviceIds: new Set(['other']) }),
          employee('nights', { slots: [{ dayOfWeek: 1, startTime: '20:00', endTime: '23:00' }] }),
          employee('leave', {
            timeOff: [
              {
                start: new Date(MONDAY_10.getTime() - 3_600_000),
                end: new Date(MONDAY_10.getTime() + 600_000),
              },
            ],
          }),
          employee('offcall', { isAvailableNow: false }),
        ],
      });
      const reason = (employeeId: string, q: Partial<CapacityQuery> = {}) =>
        evaluate(p, scheduled({ employeeId, ...q })).reason;
      expect(reason('inactive')).toBe(CapacityReason.EMPLOYEE_INACTIVE);
      expect(reason('unskilled')).toBe(CapacityReason.EMPLOYEE_NOT_QUALIFIED);
      expect(reason('nights')).toBe(CapacityReason.EMPLOYEE_OUTSIDE_HOURS);
      expect(reason('leave')).toBe(CapacityReason.EMPLOYEE_ON_LEAVE);
      expect(reason('offcall')).toBeNull();
      expect(reason('offcall', { requestType: RequestType.IMMEDIATE, start: NOW })).toBe(
        CapacityReason.EMPLOYEE_NOT_ON_CALL,
      );
      expect(reason('missing')).toBe(CapacityReason.EMPLOYEE_NOT_FOUND);
    });
    it('treats leave as half-open, so work can start when leave ends', () => {
      const p = provider({
        employees: [employee('e1', { timeOff: [{ start: NOW, end: MONDAY_10 }] })],
      });
      expect(evaluate(p, scheduled()).available).toBe(true);
    });
    it('distinguishes "no qualified staff" from "everyone busy"', () => {
      const p = provider({ employees: [employee('e1', { serviceIds: new Set(['other']) })] });
      expect(evaluate(p, scheduled()).reason).toBe(CapacityReason.NO_QUALIFIED_STAFF);
      expect(hasQualifiedStaff(p, SERVICE)).toBe(false);
    });
    it('still needs the business-level online switch for immediate work', () => {
      const q = scheduled({ requestType: RequestType.IMMEDIATE, start: NOW });
      expect(evaluate(provider({ isOnline: false }), q).reason).toBe(CapacityReason.OFFLINE);
    });
    it('keeps immediate work per employee (one immediate job each)', () => {
      const q = scheduled({ requestType: RequestType.IMMEDIATE, start: NOW });
      const running = job({
        requestType: RequestType.IMMEDIATE,
        scheduledAt: null,
        assignedEmployeeId: 'e1',
      });
      expect(evaluate(provider({ activeJobs: [running] }), q).employeeIds).toEqual(['e2']);
    });
  });
});
