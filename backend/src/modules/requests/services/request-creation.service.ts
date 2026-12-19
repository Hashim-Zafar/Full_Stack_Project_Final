import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { RequestStatus, RequestType } from '../../../common/enums';
import { Address, FamilyMember, ProviderProfile, ServiceRequest } from '../../../database/entities';
import { parseFutureSchedule } from '../../../common/helpers/schedule';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { ProviderCapacityService } from '../../provider-capacity/services/provider-capacity.service';
import { DEFAULT_DURATION_MINUTES } from '../constants/request-defaults.constants';
import { CreateRequestDto } from '../dto/create-request.dto';
import { isWithinServiceRadius } from '../helpers/geo-distance.helper';
import { RequestStatusService } from './request-status.service';

@Injectable()
export class RequestCreationService {
  constructor(
    private readonly db: DataSource,
    private readonly capacity: ProviderCapacityService,
    private readonly statuses: RequestStatusService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(customerId: string, dto: CreateRequestDto): Promise<ServiceRequest> {
    const scheduledAt = this.resolveSchedule(dto, new Date());
    const durationMinutes = dto.durationMinutes ?? DEFAULT_DURATION_MINUTES;

    return this.db.transaction(async (manager) => {
      const family = dto.familyMemberId
        ? await manager.getRepository(FamilyMember).findOne({
            where: { id: dto.familyMemberId, customerId, archivedAt: IsNull() },
            lock: { mode: 'pessimistic_read' },
          })
        : null;
      if (dto.familyMemberId && !family) throw new NotFoundException('Family member not found');
      if (dto.addressId) {
        const owned = await manager
          .getRepository(Address)
          .existsBy({ id: dto.addressId, customerId });
        if (!owned) throw new NotFoundException('Saved address not found');
      }
      const provider = await manager
        .getRepository(ProviderProfile)
        .findOne({ where: { id: dto.providerId }, lock: { mode: 'pessimistic_write' } });
      if (!provider) throw new NotFoundException('Provider not found');

      // Same capacity rule as discovery. Nothing is reserved yet: acceptance re-checks the
      // window under the provider lock and is the moment an employee/time slot is taken.
      await this.capacity.assertAvailable(
        {
          providerId: dto.providerId,
          serviceId: dto.serviceId,
          requestType: dto.requestType,
          start: scheduledAt,
          durationMinutes,
        },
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
          familyMemberId: family?.id ?? null,
          recipientName: family?.name ?? dto.recipientName.trim(),
          recipientPhone: family ? family.phone : dto.recipientPhone?.trim() || null,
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
    if (!dto.scheduledAt) throw new BadRequestException('scheduledAt is required');
    return parseFutureSchedule(dto.scheduledAt, now);
  }
}
