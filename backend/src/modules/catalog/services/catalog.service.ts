import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Service, ServiceCategory } from '../../../database/entities';
import { PageQuery } from '../../../common/dto/page.query';
import { rethrowDatabaseConflict } from '../../../common/helpers/db-conflict';
import { AuditService } from '../../audit/services/audit.service';
import {
  CreateCategoryDto,
  CreateServiceDto,
  UpdateCategoryDto,
  UpdateServiceDto,
} from '../dto/catalog.dto';
import { ServiceListQuery } from '../dto/service-list.query';

@Injectable()
export class CatalogService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}

  async categories(query: PageQuery, includeInactive = false) {
    const { page, limit } = query;
    const [items, total] = await this.db.getRepository(ServiceCategory).findAndCount({
      where: includeInactive ? {} : { isActive: true },
      order: { name: 'ASC', id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
  async services(query: ServiceListQuery, includeInactive = false) {
    const { page, limit, categoryId } = query;
    const qb = this.db
      .getRepository(Service)
      .createQueryBuilder('service')
      .innerJoinAndSelect('service.category', 'category');
    if (!includeInactive) qb.where('service.isActive = true AND category.isActive = true');
    if (categoryId) qb.andWhere('service.categoryId = :categoryId', { categoryId });
    const [items, total] = await qb
      .orderBy('service.name', 'ASC')
      .addOrderBy('service.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return { items, total, page, limit };
  }
  async createCategory(actor: string, dto: CreateCategoryDto) {
    try {
      return await this.db.transaction(async (manager) => {
        const item = await manager.getRepository(ServiceCategory).save(dto);
        await this.audit.record(
          actor,
          'CATEGORY_CREATED',
          'ServiceCategory',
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
  async updateCategory(actor: string, id: string, dto: UpdateCategoryDto) {
    try {
      return await this.db.transaction(async (manager) => {
        const repo = manager.getRepository(ServiceCategory);
        const item = await repo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
        if (!item) throw new NotFoundException('Category not found');
        await repo.save(Object.assign(item, dto));
        await this.audit.record(
          actor,
          'CATEGORY_UPDATED',
          'ServiceCategory',
          id,
          { isActive: item.isActive },
          manager,
        );
        return item;
      });
    } catch (error) {
      rethrowDatabaseConflict(error);
    }
  }
  async createService(actor: string, dto: CreateServiceDto) {
    try {
      return await this.db.transaction(async (manager) => {
        const category = await manager
          .getRepository(ServiceCategory)
          .findOneBy({ id: dto.categoryId });
        if (!category?.isActive) throw new ConflictException('Active category required');
        const item = await manager.getRepository(Service).save(dto);
        await this.audit.record(actor, 'SERVICE_CREATED', 'Service', item.id, null, manager);
        return item;
      });
    } catch (error) {
      rethrowDatabaseConflict(error);
    }
  }
  async updateService(actor: string, id: string, dto: UpdateServiceDto) {
    try {
      return await this.db.transaction(async (manager) => {
        const repo = manager.getRepository(Service);
        const item = await repo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
        if (!item) throw new NotFoundException('Service not found');
        if (dto.categoryId || dto.isActive === true) {
          const category = await manager
            .getRepository(ServiceCategory)
            .findOneBy({ id: dto.categoryId ?? item.categoryId });
          if (!category?.isActive) throw new ConflictException('Active category required');
        }
        await repo.save(Object.assign(item, dto));
        await this.audit.record(
          actor,
          'SERVICE_UPDATED',
          'Service',
          id,
          { isActive: item.isActive },
          manager,
        );
        return item;
      });
    } catch (error) {
      rethrowDatabaseConflict(error);
    }
  }
}
