import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PaymentStatus } from '../../../common/enums';
import { Dispute, Payment, ServiceRequest } from '../../../database/entities';
import { ANALYTICS_TIMEZONE, TOP_PROVIDER_LIMIT } from '../constants/analytics.constants';
import { AnalyticsQueryDto } from '../dto/analytics-query.dto';
import { toMoneyTotals, toNumber, toStatusCounts } from '../helpers/analytics.helper';
import { applyDateRange, selectMoneyTotals } from '../helpers/query-builder.helper';
import { AdminTransactionAnalytics, RawMoneyRow } from '../types/analytics-report';

/** Platform-wide transaction figures for administrators. Amounts are PKR minor units. */
@Injectable()
export class AdminTransactionAnalyticsService {
  constructor(private readonly db: DataSource) {}

  async report(query: AnalyticsQueryDto): Promise<AdminTransactionAnalytics> {
    const [totalsRow, monthlyRows, topRows, requestRows, disputeRows] = await Promise.all([
      this.settled(query).getRawOne<RawMoneyRow>(),
      this.settled(query)
        .addSelect(
          `to_char(date_trunc('month', payment.settled_at AT TIME ZONE :tz), 'YYYY-MM')`,
          'month',
        )
        .setParameter('tz', ANALYTICS_TIMEZONE)
        .groupBy('month')
        .orderBy('month', 'ASC')
        .getRawMany<RawMoneyRow & { month: string }>(),
      this.settled(query)
        .innerJoin('payment.request', 'request')
        .innerJoin('request.provider', 'provider')
        .innerJoin('provider.user', 'providerUser')
        .addSelect('provider.id', 'providerId')
        .addSelect('providerUser.name', 'providerName')
        .groupBy('provider.id')
        .addGroupBy('providerUser.name')
        .orderBy('"providerEarnings"', 'DESC')
        .limit(TOP_PROVIDER_LIMIT)
        .getRawMany<RawMoneyRow & { providerId: string; providerName: string }>(),
      this.countByStatus(ServiceRequest, 'request', query),
      this.countByStatus(Dispute, 'dispute', query),
    ]);

    const totals = toMoneyTotals(totalsRow);
    return {
      totals: {
        ...totals,
        averageTicket: totals.settledPayments
          ? Math.round(totals.grossAmount / totals.settledPayments)
          : 0,
      },
      monthly: monthlyRows.map((row) => ({ month: row.month, ...toMoneyTotals(row) })),
      topProviders: topRows.map((row) => ({
        providerId: row.providerId,
        providerName: row.providerName,
        settledPayments: toNumber(row.settledPayments),
        providerEarnings: toNumber(row.providerEarnings),
      })),
      requestsByStatus: toStatusCounts(requestRows),
      disputesByStatus: toStatusCounts(disputeRows),
    };
  }

  private settled(query: AnalyticsQueryDto) {
    const qb = selectMoneyTotals(
      this.db.getRepository(Payment).createQueryBuilder('payment'),
    ).where('payment.status = :settled', { settled: PaymentStatus.SETTLED });
    return applyDateRange(qb, 'payment.settled_at', query);
  }

  private countByStatus(
    entity: typeof ServiceRequest | typeof Dispute,
    alias: string,
    query: AnalyticsQueryDto,
  ) {
    const qb = this.db
      .getRepository(entity)
      .createQueryBuilder(alias)
      .select(`${alias}.status`, 'status')
      .addSelect('COUNT(*)', 'count')
      .where('1 = 1');
    return applyDateRange(qb, `${alias}.created_at`, query)
      .groupBy(`${alias}.status`)
      .getRawMany<{ status: string; count: string }>();
  }
}
