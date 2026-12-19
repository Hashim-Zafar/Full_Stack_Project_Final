import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ProviderProfile, ProviderService, Service } from '../../../database/entities';
import { PageQuery } from '../../../common/dto/page.query';
import { rethrowDatabaseConflict } from '../../../common/helpers/db-conflict';
import { CreateProviderOfferingDto, UpdateProviderOfferingDto } from '../dto/provider-offering.dto';
import { ProviderProfileService } from './provider-profile.service';

@Injectable()
export class ProviderOfferingsService {
  constructor(
    private readonly db: DataSource,
    private readonly profiles: ProviderProfileService,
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
        return manager.getRepository(ProviderService).save({ ...dto, providerId: profile.id });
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
      return repo.save(item);
    });
  }
  async remove(userId: string, id: string) {
    return this.db.transaction(async (manager) => {
      const profile = await this.profiles.getByUser(userId, manager, true);
      const result = await manager
        .getRepository(ProviderService)
        .delete({ id, providerId: profile.id });
      if (!result.affected) throw new NotFoundException('Offering not found');
      if (!(await manager.getRepository(ProviderService).existsBy({ providerId: profile.id }))) {
        await manager.getRepository(ProviderProfile).update(profile.id, { isOnline: false });
      }
      return { deleted: true };
    });
  }
  private validatePrice(min?: number | null, max?: number | null) {
    if (min != null && max != null && min > max)
      throw new BadRequestException('minPrice cannot exceed maxPrice');
  }
}
