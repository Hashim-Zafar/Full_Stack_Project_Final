import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PaymentStatus } from '../../../common/enums';
import { Payment } from '../../../database/entities';
import { CustomerHistoryQuery } from '../dto/customer-history.query';

type SpendingGroup = { id: string | null; name: string; totalAmount: number; bookingCount: number };
type RawSpend = {
  month: string;
  categoryId: string;
  categoryName: string;
  familyMemberId: string | null;
  familyName: string | null;
  total: string;
  count: string;
};
@Injectable()
export class CustomerSpendingService {
  constructor(private readonly db: DataSource) {}
  async analytics(customerId: string, q: CustomerHistoryQuery) {
    const rows = await this.query(customerId, q)
      .innerJoin('r.service', 's')
      .innerJoin('s.category', 'c')
      .leftJoin('family_members', 'f', 'f.id=r.family_member_id AND f.customer_id=r.customer_id')
      .select("to_char(p.settled_at AT TIME ZONE 'Asia/Karachi','YYYY-MM')", 'month')
      .addSelect('c.id', 'categoryId')
      .addSelect('c.name', 'categoryName')
      .addSelect('r.family_member_id', 'familyMemberId')
      .addSelect('f.name', 'familyName')
      .addSelect('SUM(p.total_amount)', 'total')
      .addSelect('COUNT(*)', 'count')
      .groupBy('1,2,3,4,5')
      .orderBy('1', 'ASC')
      .getRawMany<RawSpend>();
    const category = new Map<string, SpendingGroup>(),
      family = new Map<string, SpendingGroup>(),
      monthly = new Map<string, SpendingGroup>();
    let totalAmount = 0,
      bookingCount = 0;
    for (const row of rows) {
      const amount = Number(row.total),
        count = Number(row.count);
      totalAmount += amount;
      bookingCount += count;
      this.add(category, row.categoryId, row.categoryName, amount, count);
      this.add(
        family,
        row.familyMemberId,
        row.familyName ?? 'Self / other recipient',
        amount,
        count,
      );
      this.add(monthly, row.month, row.month, amount, count);
    }
    return {
      currency: 'PKR',
      amountUnit: 'minor',
      totalAmount,
      bookingCount,
      byCategory: [...category.values()].sort((a, b) => b.totalAmount - a.totalAmount),
      byFamily: [...family.values()].sort((a, b) => b.totalAmount - a.totalAmount),
      monthly: [...monthly.values()]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(({ id, totalAmount, bookingCount }) => ({
          month: id,
          totalAmount,
          bookingCount,
        })),
    };
  }
  async payments(customerId: string, q: CustomerHistoryQuery) {
    const query = this.query(customerId, q);
    const total = await query.getCount();
    const items = await query
      .innerJoin('r.service', 's')
      .innerJoin('r.provider', 'provider')
      .innerJoin('provider.user', 'u')
      .select('p.id', 'id')
      .addSelect('r.id', 'requestId')
      .addSelect('r.familyMemberId', 'familyMemberId')
      .addSelect('r.recipientName', 'recipientName')
      .addSelect('s.name', 'serviceName')
      .addSelect('provider.id', 'providerId')
      .addSelect('COALESCE(provider.businessName,u.name)', 'providerName')
      .addSelect('p.totalAmount', 'totalAmount')
      .addSelect('p.settledAt', 'settledAt')
      .orderBy('p.settledAt', 'DESC')
      .addOrderBy('p.id', 'DESC')
      .offset((q.page - 1) * q.limit)
      .limit(q.limit)
      .getRawMany();
    return { items, total, page: q.page, limit: q.limit, currency: 'PKR', amountUnit: 'minor' };
  }
  private query(customerId: string, q: CustomerHistoryQuery) {
    if (q.from && q.to && new Date(q.from) >= new Date(q.to))
      throw new BadRequestException('from must be before to');
    const query = this.db
      .getRepository(Payment)
      .createQueryBuilder('p')
      .innerJoin('p.request', 'r')
      .where('r.customerId = :customerId', { customerId })
      .andWhere('p.status = :settled', { settled: PaymentStatus.SETTLED })
      .andWhere('p.settledAt IS NOT NULL');
    if (q.from) query.andWhere('p.settledAt >= :from', { from: new Date(q.from) });
    if (q.to) query.andWhere('p.settledAt < :to', { to: new Date(q.to) });
    if (q.familyMemberId)
      query.andWhere('r.familyMemberId = :familyId', { familyId: q.familyMemberId });
    return query;
  }
  private add(
    map: Map<string, SpendingGroup>,
    id: string | null,
    name: string,
    amount: number,
    count: number,
  ) {
    const key = id ?? 'other';
    const group = map.get(key) ?? { id, name, totalAmount: 0, bookingCount: 0 };
    group.totalAmount += amount;
    group.bookingCount += count;
    map.set(key, group);
  }
}
