import { ServiceRequest, User } from '../../../database/entities';
import { PersonSummary, RequestView } from '../types/request-view';

const person = (user: User | undefined | null): PersonSummary | null =>
  user ? { id: user.id, name: user.name, phone: user.phone } : null;

/** Shapes a request for participants, exposing only names and phones of the people involved. */
export function toRequestView(request: ServiceRequest): RequestView {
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
  };
}
