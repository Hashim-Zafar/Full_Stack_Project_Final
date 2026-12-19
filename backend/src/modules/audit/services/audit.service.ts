import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AuditLog } from '../../../database/entities';
import { PageQuery } from '../../../common/dto/page.query';

@Injectable()
export class AuditService {
  constructor(private readonly db: DataSource) {}

  async record(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string,
    details: Record<string, unknown> | null = null,
    manager: EntityManager = this.db.manager,
  ) {
    await manager.getRepository(AuditLog).save({ actorId, action, entityType, entityId, details });
  }

  async list(query: PageQuery) {
    const { page, limit } = query;
    const [items, total] = await this.db.getRepository(AuditLog).findAndCount({
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
}
