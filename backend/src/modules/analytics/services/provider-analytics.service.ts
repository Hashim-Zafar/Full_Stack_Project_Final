import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PaymentStatus, RequestStatus } from '../../../common/enums';
import { Payment, Review, ServiceRequest } from '../../../database/entities';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { AnalyticsQueryDto } from '../dto/analytics-query.dto';
import { roundTo2, toMoneyTotals, toNumber, toStatusCounts } from '../helpers/analytics.helper';
import { applyDateRange, selectMoneyTotals } from '../helpers/query-builder.helper';
import { ProviderAnalytics, RawMoneyRow } from '../types/analytics-report';

/** A provider's own dashboard figures, aggregated from stored requests, payments and reviews. */
@Injectable()
export class ProviderAnalyticsService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
  ) {}

  async forProviderUser(userId: string, query: AnalyticsQueryDto): Promise<ProviderAnalytics> {
    const providerId = await this.access.getProviderProfileId(userId);

    const statusRows = await applyDateRange(
      this.db
        .getRepository(ServiceRequest)
        .createQueryBuilder('request')
        .select('request.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .where('request.provider_id = :providerId', { providerId }),
      'request.created_at',
      query,
    )
      .groupBy('request.status')
      .getRawMany<{ status: string; count: string }>();
    const requestsByStatus = toStatusCounts(statusRows);

    const money = await applyDateRange(
      selectMoneyTotals(this.db.getRepository(Payment).createQueryBuilder('payment'))
        .innerJoin('payment.request', 'request')
        .where('request.provider_id = :providerId', { providerId })
        .andWhere('payment.status = :settled', { settled: PaymentStatus.SETTLED }),
      'payment.settled_at',
      query,
    ).getRawOne<RawMoneyRow>();

    const rating = await this.db
      .getRepository(Review)
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .addSelect('COUNT(*)', 'count')
      .where('review.provider_id = :providerId', { providerId })
      .getRawOne<{ average: string | null; count: string }>();

    return {
      providerId,
      requestsByStatus,
      totalRequests: Object.values(requestsByStatus).reduce((sum, n) => sum + n, 0),
      completedJobs:
        (requestsByStatus[RequestStatus.COMPLETED] ?? 0) +
        (requestsByStatus[RequestStatus.SETTLED] ?? 0),
      settlements: toMoneyTotals(money),
      averageRating: rating?.average ? roundTo2(Number(rating.average)) : null,
      reviewCount: toNumber(rating?.count),
    };
  }
}
