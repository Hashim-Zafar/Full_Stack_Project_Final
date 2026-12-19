import { City, RequestStatus, RequestType } from '../../../common/enums';

export interface PersonSummary {
  id: string;
  name: string;
  phone: string | null;
}

/** Provider/admin see the employee record; customers only a first name (no id, no phone). */
export type AssignedEmployeeView = { id: string; name: string } | { firstName: string };

export interface RequestView {
  id: string;
  status: RequestStatus;
  requestType: RequestType;
  scheduledAt: Date | null;
  durationMinutes: number;
  description: string;
  recipientName: string;
  recipientPhone: string | null;
  serviceAddress: string;
  city: City;
  latitude: number;
  longitude: number;
  addressId: string | null;
  completionConfirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  customer: PersonSummary | null;
  provider: { id: string; user: PersonSummary | null } | null;
  service: { id: string; name: string } | null;
  familyMemberId?: string | null;
  assignedEmployeeId?: string | null;
  assignedEmployee: AssignedEmployeeView | null;
}
