import { CapacityReason } from '../enums/capacity-reason.enum';

const R = CapacityReason;

/** Client-facing 409 messages. Kept stable: the frontend shows them verbatim. */
export const CAPACITY_MESSAGES: Readonly<Record<CapacityReason, string>> = {
  [R.OFFLINE]: 'Provider is offline',
  [R.OUTSIDE_HOURS]: 'Outside provider working hours',
  [R.PROVIDER_BUSY]: 'Provider already has a booking during this time',
  [R.NO_QUALIFIED_STAFF]: 'Provider has no active staff for this service',
  [R.NO_EMPLOYEE_AVAILABLE]: 'No employee is available during this time',
  [R.EMPLOYEE_NOT_FOUND]: 'Employee not found',
  [R.EMPLOYEE_INACTIVE]: 'Employee is inactive',
  [R.EMPLOYEE_NOT_QUALIFIED]: 'Employee does not offer this service',
  [R.EMPLOYEE_NOT_ON_CALL]: 'Employee is not available for immediate work',
  [R.EMPLOYEE_OUTSIDE_HOURS]: 'Outside the employee working hours',
  [R.EMPLOYEE_ON_LEAVE]: 'Employee has time off during this time',
  [R.EMPLOYEE_BUSY]: 'Employee already has a booking during this time',
};
