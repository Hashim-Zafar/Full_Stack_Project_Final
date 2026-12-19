import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { ProviderBusinessType, ProviderEmployeeStatus } from '../../../common/enums';
import {
  EmployeeService,
  ProviderEmployee,
  ProviderProfile,
  ProviderService,
  Service,
  ServiceRequest,
} from '../../../database/entities';
import { PageQuery } from '../../../common/dto/page.query';
import { rethrowDatabaseConflict } from '../../../common/helpers/db-conflict';
import { CreateProviderOfferingDto, UpdateProviderOfferingDto } from '../dto/provider-offering.dto';
import { AuditService } from '../../audit/services/audit.service';
import { ProviderProfileService } from './provider-profile.service';

@Injectable()
export class ProviderOfferingsService {
  constructor(
    private readonly db: DataSource,
    private readonly profiles: ProviderProfileService,
    private readonly audit: AuditService,
  ) {}
  async list(userId: string, query: PageQuery) {
    const profile = await this.profiles.getByUser(userId);
    const { page, limit } = query;
    const [items, total] = await this.db.getRepository(ProviderService).findAndCount({
      where: { providerId: profile.id },
      relations: { service: { category: true } },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
  async create(userId: string, dto: CreateProviderOfferingDto) {
    this.validatePrice(dto.minPrice, dto.maxPrice);
    try {
      return await this.db.transaction(async (manager) => {
        const profile = await this.profiles.getByUser(userId, manager, true);
        const service = await manager
          .getRepository(Service)
          .findOne({ where: { id: dto.serviceId }, relations: { category: true } });
        if (!service?.isActive || !service.category.isActive)
          throw new ConflictException('Active service required');
        const item = await manager
          .getRepository(ProviderService)
          .save({ ...dto, providerId: profile.id });
        await this.audit.record(
          userId,
          'PROVIDER_OFFERING_CREATED',
          'ProviderService',
          item.id,
          null,
          manager,
        );
        return item;
      });
    } catch (error) {
      rethrowDatabaseConflict(error);
    }
  }
  async update(userId: string, id: string, dto: UpdateProviderOfferingDto) {
    return this.db.transaction(async (manager) => {
      const profile = await this.profiles.getByUser(userId, manager, true);
      const repo = manager.getRepository(ProviderService);
      const item = await repo.findOneBy({ id, providerId: profile.id });
      if (!item) throw new NotFoundException('Offering not found');
      Object.assign(item, dto);
      this.validatePrice(item.minPrice, item.maxPrice);
      const saved = await repo.save(item);
      await this.audit.record(
        userId,
        'PROVIDER_OFFERING_UPDATED',
        'ProviderService',
        id,
        null,
        manager,
      );
      return saved;
    });
  }
  async remove(userId: string, id: string) {
    return this.db.transaction(async (manager) => {
      const profile = await this.profiles.getByUser(userId, manager, true);
      const offerings = manager.getRepository(ProviderService);
      const offering = await offerings.findOneBy({ id, providerId: profile.id });
      if (!offering) throw new NotFoundException('Offering not found');
      if (
        await manager.getRepository(ServiceRequest).existsBy({
          providerId: profile.id,
          serviceId: offering.serviceId,
          status: In([...ACTIVE_JOB_STATUSES]),
        })
      )
        throw new ConflictException('Finish accepted jobs before removing this service');
      const employees = await manager
        .getRepository(ProviderEmployee)
        .findBy({ providerId: profile.id });
      if (employees.length)
        await manager.getRepository(EmployeeService).delete({
          employeeId: In(employees.map((e) => e.id)),
          serviceId: offering.serviceId,
        });
      await offerings.delete(id);
      const remaining = await offerings.find({
        where: { providerId: profile.id },
        relations: { service: { category: true } },
      });
      const activeIds = remaining
        .filter((o) => o.service.isActive && o.service.category.isActive)
        .map((o) => o.serviceId);
      let canStayOnline = activeIds.length > 0;
      if (canStayOnline && profile.businessType === ProviderBusinessType.TEAM) {
        const onCallIds = employees
          .filter((e) => e.status === ProviderEmployeeStatus.ACTIVE && e.isAvailableNow)
          .map((e) => e.id);
        canStayOnline =
          onCallIds.length > 0 &&
          (await manager.getRepository(EmployeeService).existsBy({
            employeeId: In(onCallIds),
            serviceId: In(activeIds),
          }));
      }
      if (!canStayOnline) {
        await manager.getRepository(ProviderProfile).update(profile.id, { isOnline: false });
      }
      await this.audit.record(
        userId,
        'PROVIDER_OFFERING_REMOVED',
        'ProviderService',
        id,
        null,
        manager,
      );
      return { deleted: true };
    });
  }
  private validatePrice(min?: number | null, max?: number | null) {
    if (min != null && max != null && min > max)
      throw new BadRequestException('minPrice cannot exceed maxPrice');
  }
}
