import { UserRole } from '../../../common/enums';
import { ServiceRequest, User } from '../../../database/entities';
import { AssignedEmployeeView, PersonSummary, RequestView } from '../types/request-view';

const person = (user: User | undefined | null): PersonSummary | null =>
  user ? { id: user.id, name: user.name, phone: user.phone } : null;

/** Shapes a request for participants, exposing only names and phones of the people involved. */
export function toRequestView(request: ServiceRequest, viewerRole: UserRole): RequestView {
  const customerView = viewerRole === UserRole.CUSTOMER;
  return {
    id: request.id,
    status: request.status,
    requestType: request.requestType,
    scheduledAt: request.scheduledAt,
    durationMinutes: request.durationMinutes,
    description: request.description,
    recipientName: request.recipientName,
    recipientPhone: request.recipientPhone,
    serviceAddress: request.serviceAddress,
    city: request.city,
    latitude: request.latitude,
    longitude: request.longitude,
    addressId: request.addressId,
    completionConfirmedAt: request.completionConfirmedAt,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    customer: person(request.customer),
    provider: request.provider
      ? { id: request.provider.id, user: person(request.provider.user) }
      : null,
    service: request.service ? { id: request.service.id, name: request.service.name } : null,
    ...(customerView
      ? { familyMemberId: request.familyMemberId }
      : { assignedEmployeeId: request.assignedEmployeeId }),
    assignedEmployee: employeeView(request, customerView),
  };
}

function employeeView(request: ServiceRequest, customerView: boolean): AssignedEmployeeView | null {
  const employee = request.assignedEmployee;
  if (!employee) return null;
  if (customerView) return { firstName: employee.name.trim().split(/\s+/)[0] };
  return { id: employee.id, name: employee.name };
}

/** Mutation endpoints keep the existing scalar response shape without exposing staff IDs to customers. */
export function toRequestMutationView(request: ServiceRequest, viewerRole: UserRole) {
  const view: Partial<ServiceRequest> = { ...request };
  delete view.reminderSentAt;
  if (viewerRole !== UserRole.CUSTOMER) delete view.familyMemberId;
  if (viewerRole === UserRole.CUSTOMER) {
    delete view.assignedEmployeeId;
    delete view.assignedEmployee;
  }
  return view;
}
