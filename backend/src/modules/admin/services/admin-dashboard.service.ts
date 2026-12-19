import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  AccountStatus,
  PaymentStatus,
  RequestStatus,
  UserRole,
  VerificationStatus,
} from '../../../common/enums';
import { Payment, ProviderProfile, ServiceRequest, User } from '../../../database/entities';

@Injectable()
export class AdminDashboardService {
  constructor(private readonly db: DataSource) {}
  async get() {
    const users = this.db.getRepository(User),
      providers = this.db.getRepository(ProviderProfile),
      requests = this.db.getRepository(ServiceRequest),
      payments = this.db.getRepository(Payment);
    const [
      customers,
      providerAccounts,
      approved,
      pending,
      online,
      requestRows,
      financial,
      popular,
      monthly,
    ] = await Promise.all([
      users.countBy({ role: UserRole.CUSTOMER, accountStatus: AccountStatus.ACTIVE }),
      users.countBy({ role: UserRole.PROVIDER, accountStatus: AccountStatus.ACTIVE }),
      providers.countBy({
        verificationStatus: VerificationStatus.APPROVED,
        user: { accountStatus: AccountStatus.ACTIVE },
      }),
      providers.countBy({ verificationStatus: VerificationStatus.PENDING }),
      providers.countBy({
        isOnline: true,
        verificationStatus: VerificationStatus.APPROVED,
        user: { accountStatus: AccountStatus.ACTIVE },
      }),
      requests
        .createQueryBuilder('r')
        .select('r.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('r.status')
        .getRawMany<{ status: RequestStatus; count: string }>(),
      payments
        .createQueryBuilder('p')
        .select('COALESCE(SUM(p.totalAmount),0)', 'gross')
        .addSelect('COALESCE(SUM(p.commissionAmount),0)', 'commission')
        .addSelect('COALESCE(SUM(p.providerEarnings),0)', 'earnings')
        .where('p.status = :status', { status: PaymentStatus.SETTLED })
        .getRawOne<{ gross: string; commission: string; earnings: string }>(),
      requests
        .createQueryBuilder('r')
        .innerJoin('r.service', 's')
        .select('s.id', 'serviceId')
        .addSelect('s.name', 'name')
        .addSelect('COUNT(*)', 'count')
        .groupBy('s.id')
        .addGroupBy('s.name')
        .orderBy('COUNT(*)', 'DESC')
        .limit(10)
        .getRawMany<{ serviceId: string; name: string; count: string }>(),
      payments
        .createQueryBuilder('p')
        .select("to_char(p.settled_at AT TIME ZONE 'Asia/Karachi','YYYY-MM')", 'month')
        .addSelect('SUM(p.commissionAmount)', 'commission')
        .addSelect('SUM(p.totalAmount)', 'gross')
        .where('p.status = :status AND p.settled_at IS NOT NULL', { status: PaymentStatus.SETTLED })
        .groupBy('1')
        .orderBy('1', 'DESC')
        .limit(12)
        .getRawMany<{ month: string; commission: string; gross: string }>(),
    ]);
    const requestCounts = Object.fromEntries(
      Object.values(RequestStatus).map((status) => [status, 0]),
    );
    for (const row of requestRows) requestCounts[row.status] = Number(row.count);
    return {
      customers,
      providerAccounts,
      approvedProviders: approved,
      pendingProviders: pending,
      onlineProviders: online,
      totalRequests: Object.values(requestCounts).reduce((a, b) => a + b, 0),
      requestCounts,
      settledGross: Number(financial?.gross ?? 0),
      commission: Number(financial?.commission ?? 0),
      providerEarnings: Number(financial?.earnings ?? 0),
      popularServices: popular.map((p) => ({ ...p, count: Number(p.count) })),
      monthly: monthly.reverse().map((row) => ({
        month: row.month,
        commission: Number(row.commission),
        gross: Number(row.gross),
      })),
      currency: 'PKR',
      amountUnit: 'minor',
    };
  }
}
