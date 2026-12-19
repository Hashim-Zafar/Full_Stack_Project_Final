import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { FamilyMember, ServiceRequest } from '../../../database/entities';
import { DiscoveryQuery } from '../../discovery/dto/discovery.query';
import { DiscoveryService } from '../../discovery/services/discovery.service';

@Injectable()
export class CustomerRebookingService {
  constructor(
    private readonly db: DataSource,
    private readonly discovery: DiscoveryService,
  ) {}
  /** Draft only; the customer must review address, problem, price and select a new time. */
  async draft(customerId: string, id: string) {
    const request = await this.db.getRepository(ServiceRequest).findOneBy({ id, customerId });
    if (!request) throw new NotFoundException('Booking not found');
    const family = request.familyMemberId
      ? await this.db
          .getRepository(FamilyMember)
          .findOneBy({ id: request.familyMemberId, customerId, archivedAt: IsNull() })
      : null;
    const candidates = await this.discovery.candidates(new DiscoveryQuery(), request.providerId);
    const provider =
      candidates.find((p) => p.offerings.some((o) => o.serviceId === request.serviceId)) ?? null;
    return {
      sourceRequestId: id,
      provider,
      providerAvailable: !!provider,
      recipientNeedsReview: !!request.familyMemberId && !family,
      draft: {
        providerId: request.providerId,
        serviceId: request.serviceId,
        familyMemberId: family?.id ?? null,
        recipientName: family?.name ?? request.recipientName,
        recipientPhone: family ? family.phone : request.recipientPhone,
        serviceAddress: family?.address ?? request.serviceAddress,
        city: family?.city ?? request.city,
        latitude: family?.latitude ?? request.latitude,
        longitude: family?.longitude ?? request.longitude,
        description: request.description,
        durationMinutes: request.durationMinutes,
      },
    };
  }
}
