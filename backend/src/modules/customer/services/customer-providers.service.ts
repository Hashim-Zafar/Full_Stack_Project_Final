import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PageQuery } from '../../../common/dto/page.query';
import { FavoriteProvider, ServiceRequest } from '../../../database/entities';
import { DiscoveryQuery } from '../../discovery/dto/discovery.query';
import { DiscoveryService } from '../../discovery/services/discovery.service';

@Injectable()
export class CustomerProvidersService {
  constructor(
    private readonly db: DataSource,
    private readonly discovery: DiscoveryService,
  ) {}
  async list(customerId: string, q: PageQuery) {
    const [rows, total] = await this.db.getRepository(FavoriteProvider).findAndCount({
      where: { customerId },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
    const providers = await this.publicProviders(rows.map((row) => row.providerId));
    return {
      items: rows.map((row) => ({
        providerId: row.providerId,
        savedAt: row.createdAt,
        provider: providers.get(row.providerId) ?? null,
      })),
      total,
      page: q.page,
      limit: q.limit,
    };
  }
  async add(customerId: string, providerId: string) {
    await this.discovery.get(providerId);
    await this.db
      .getRepository(FavoriteProvider)
      .createQueryBuilder()
      .insert()
      .values({ customerId, providerId })
      .orIgnore()
      .execute();
    return { providerId, favorite: true };
  }
  async remove(customerId: string, providerId: string) {
    await this.db.getRepository(FavoriteProvider).delete({ customerId, providerId });
    return { providerId, favorite: false };
  }
  async recent(customerId: string, q: PageQuery) {
    const query = this.db
      .getRepository(ServiceRequest)
      .createQueryBuilder('r')
      .where('r.customerId = :customerId', { customerId });
    const totalRow = await query
      .clone()
      .select('COUNT(DISTINCT r.providerId)', 'total')
      .getRawOne<{ total: string }>();
    const rows = await query
      .select('r.providerId', 'providerId')
      .addSelect('MAX(r.createdAt)', 'lastBookedAt')
      .groupBy('r.providerId')
      .orderBy('MAX(r.createdAt)', 'DESC')
      .addOrderBy('r.providerId', 'ASC')
      .offset((q.page - 1) * q.limit)
      .limit(q.limit)
      .getRawMany<{ providerId: string; lastBookedAt: Date }>();
    const providers = await this.publicProviders(rows.map((row) => row.providerId));
    return {
      items: rows.map((row) => ({ ...row, provider: providers.get(row.providerId) ?? null })),
      total: Number(totalRow?.total ?? 0),
      page: q.page,
      limit: q.limit,
    };
  }
  private async publicProviders(ids: string[]) {
    const rows = await this.discovery.candidates(new DiscoveryQuery(), undefined, ids);
    return new Map(rows.map((row) => [row.id, row]));
  }
}
