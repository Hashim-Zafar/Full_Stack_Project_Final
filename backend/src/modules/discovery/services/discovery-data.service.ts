import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { AccountStatus, RequestStatus, VerificationStatus } from '../../../common/enums';
import { ProviderService, Review, ServiceRequest } from '../../../database/entities';
import { DiscoveryQuery } from '../dto/discovery.query';

@Injectable()
export class DiscoveryDataService {
  constructor(private readonly db: DataSource) {}
  async offerings(query: DiscoveryQuery, providerId?: string, providerIds?: string[]) {
    const qb = this.db
      .getRepository(ProviderService)
      .createQueryBuilder('offer')
      .innerJoinAndSelect('offer.provider', 'provider')
      .innerJoinAndSelect('provider.user', 'account')
      .innerJoinAndSelect('offer.service', 'service')
      .innerJoinAndSelect('service.category', 'category')
      .where('provider.verificationStatus = :verified', { verified: VerificationStatus.APPROVED })
      .andWhere('account.accountStatus = :active', { active: AccountStatus.ACTIVE })
      .andWhere('service.isActive = true AND category.isActive = true');
    if (providerIds) {
      if (!providerIds.length) return [];
      qb.andWhere('provider.id IN (:...providerIds)', { providerIds });
    }
    if (providerId) qb.andWhere('provider.id = :providerId', { providerId });
    // Twin cities: with coordinates, distance + service radius decide (in DiscoveryService);
    // city equality is only a fallback filter for searches without coordinates.
    const hasPoint = query.latitude !== undefined && query.longitude !== undefined;
    if (query.city && !hasPoint) qb.andWhere('provider.city = :city', { city: query.city });
    if (query.serviceId) qb.andWhere('service.id = :serviceId', { serviceId: query.serviceId });
    if (query.categoryId)
      qb.andWhere('category.id = :categoryId', { categoryId: query.categoryId });
    if (query.search?.trim())
      qb.andWhere(
        '(account.name ILIKE :term OR provider.description ILIKE :term OR service.name ILIKE :term OR category.name ILIKE :term)',
        { term: '%' + query.search.trim() + '%' },
      );
    if (query.budget !== undefined)
      qb.andWhere('CAST(offer.inspectionFee AS bigint) + COALESCE(offer.minPrice, 0) <= :budget', {
        budget: query.budget,
      });
    if (query.onlineOnly) qb.andWhere('provider.isOnline = true');
    return qb.getMany();
  }
  async completedCounts(ids: string[]) {
    if (!ids.length) return new Map<string, number>();
    const rows = await this.db
      .getRepository(ServiceRequest)
      .createQueryBuilder('job')
      .select('job.providerId', 'id')
      .addSelect('COUNT(*)', 'count')
      .where('job.providerId IN (:...ids)', { ids })
      .andWhere('job.status IN (:...statuses)', {
        statuses: [RequestStatus.COMPLETED, RequestStatus.SETTLED],
      })
      .groupBy('job.providerId')
      .getRawMany<{ id: string; count: string }>();
    return new Map(rows.map((row) => [row.id, Number(row.count)]));
  }
  async ratings(ids: string[]) {
    if (!ids.length) return new Map<string, { rating: number; count: number }>();
    const rows = await this.db
      .getRepository(Review)
      .createQueryBuilder('review')
      .select('review.providerId', 'providerId')
      .addSelect('AVG(review.rating)', 'rating')
      .addSelect('COUNT(*)', 'count')
      .where('review.providerId IN (:...ids)', { ids })
      .groupBy('review.providerId')
      .getRawMany<{ providerId: string; rating: string; count: string }>();
    return new Map(
      rows.map((row) => [row.providerId, { rating: Number(row.rating), count: Number(row.count) }]),
    );
  }
  async history(customerId: string) {
    return this.db.getRepository(ServiceRequest).find({
      where: { customerId, status: In([RequestStatus.COMPLETED, RequestStatus.SETTLED]) },
      select: { providerId: true, serviceId: true },
      take: 100,
      order: { updatedAt: 'DESC' },
    });
  }
}
