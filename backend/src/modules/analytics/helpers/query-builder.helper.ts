import { BadRequestException } from '@nestjs/common';
import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { AnalyticsQueryDto } from '../dto/analytics-query.dto';

/** Restricts a query to [from, to) on the given timestamp column. */
export function applyDateRange<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  column: string,
  query: AnalyticsQueryDto,
): SelectQueryBuilder<T> {
  if (query.from && query.to && new Date(query.from) >= new Date(query.to))
    throw new BadRequestException('"from" must be earlier than "to"');
  if (query.from) qb.andWhere(`${column} >= :from`, { from: new Date(query.from) });
  if (query.to) qb.andWhere(`${column} < :to`, { to: new Date(query.to) });
  return qb;
}

/** Shared SUM/COUNT selection over settled payments aliased as "payment". */
export function selectMoneyTotals<T extends ObjectLiteral>(qb: SelectQueryBuilder<T>) {
  return qb
    .select('COUNT(payment.id)', 'settledPayments')
    .addSelect('COALESCE(SUM(payment.total_amount), 0)', 'grossAmount')
    .addSelect('COALESCE(SUM(payment.commission_amount), 0)', 'commissionAmount')
    .addSelect('COALESCE(SUM(payment.provider_earnings), 0)', 'providerEarnings');
}
