import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RequestStatus, RequestType } from '../../../common/enums';
import { Address, ProviderProfile, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { ProviderEligibilityService } from '../../providers/services/provider-eligibility.service';
import {
  DEFAULT_DURATION_MINUTES,
  MAX_SCHEDULE_AHEAD_DAYS,
} from '../constants/request-defaults.constants';
import { CreateRequestDto } from '../dto/create-request.dto';
import { isWithinServiceRadius } from '../helpers/geo-distance.helper';
import { RequestStatusService } from './request-status.service';

@Injectable()
export class RequestCreationService {
  constructor(
    private readonly db: DataSource,
    private readonly eligibility: ProviderEligibilityService,
    private readonly statuses: RequestStatusService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(customerId: string, dto: CreateRequestDto): Promise<ServiceRequest> {
    const scheduledAt = this.resolveSchedule(dto, new Date());
    const durationMinutes = dto.durationMinutes ?? DEFAULT_DURATION_MINUTES;

    return this.db.transaction(async (manager) => {
      if (dto.addressId) {
        const owned = await manager
          .getRepository(Address)
          .existsBy({ id: dto.addressId, customerId });
        if (!owned) throw new NotFoundException('Saved address not found');
      }
      const provider = await manager
        .getRepository(ProviderProfile)
        .findOneBy({ id: dto.providerId });
      if (!provider) throw new NotFoundException('Provider not found');

      // Early feedback for the customer; acceptance re-checks everything under a lock.
      await this.eligibility.assertCanAcceptRequest(
        dto.providerId,
        dto.serviceId,
        scheduledAt ?? undefined,
        durationMinutes,
        manager,
      );
      if (!isWithinServiceRadius(provider, dto))
        throw new UnprocessableEntityException(
          'Service address is outside the provider service area',
        );

      const repository = manager.getRepository(ServiceRequest);
      const request = await repository.save(
        repository.create({
          customerId,
          providerId: dto.providerId,
          serviceId: dto.serviceId,
          addressId: dto.addressId ?? null,
          recipientName: dto.recipientName.trim(),
          recipientPhone: dto.recipientPhone?.trim() || null,
          serviceAddress: dto.serviceAddress.trim(),
          city: dto.city,
          latitude: dto.latitude,
          longitude: dto.longitude,
          description: dto.description.trim(),
          requestType: dto.requestType,
          scheduledAt,
          durationMinutes,
          status: RequestStatus.REQUESTED,
        }),
      );
      await this.statuses.recordCreated(manager, request, customerId);
      await this.notifications.notify(manager, {
        userId: provider.userId,
        requestId: request.id,
        type: NotificationType.REQUEST_CREATED,
        message: `New ${dto.requestType.toLowerCase()} service request received`,
      });
      return request;
    });
  }

  private resolveSchedule(dto: CreateRequestDto, now: Date): Date | null {
    if (dto.requestType === RequestType.IMMEDIATE) {
      if (dto.scheduledAt !== undefined)
        throw new BadRequestException('scheduledAt must be omitted for IMMEDIATE requests');
      return null;
    }
    const scheduledAt = new Date(dto.scheduledAt as string);
    if (scheduledAt.getTime() <= now.getTime())
      throw new BadRequestException('scheduledAt must be in the future');
    const latest = now.getTime() + MAX_SCHEDULE_AHEAD_DAYS * 24 * 60 * 60_000;
    if (scheduledAt.getTime() > latest)
      throw new BadRequestException(`scheduledAt must be within ${MAX_SCHEDULE_AHEAD_DAYS} days`);
    return scheduledAt;
  }
}
