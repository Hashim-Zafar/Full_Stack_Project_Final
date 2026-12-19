import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  AccountStatus,
  City,
  PaymentStatus,
  ProviderApplicationStatus,
  RequestStatus,
  UserRole,
  VerificationStatus,
} from '../../../common/enums';
import {
  Payment,
  ProviderApplication,
  ProviderProfile,
  ProviderService,
  ServiceRequest,
  User,
} from '../../../database/entities';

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
      pendingApplications,
      online,
      requestRows,
      financial,
      popular,
      monthly,
      cityRows,
      responseTime,
    ] = await Promise.all([
      users.countBy({ role: UserRole.CUSTOMER, accountStatus: AccountStatus.ACTIVE }),
      users.countBy({ role: UserRole.PROVIDER, accountStatus: AccountStatus.ACTIVE }),
      providers.countBy({
        verificationStatus: VerificationStatus.APPROVED,
        user: { accountStatus: AccountStatus.ACTIVE },
      }),
      providers.countBy({ verificationStatus: VerificationStatus.PENDING }),
      this.db
        .getRepository(ProviderApplication)
        .countBy({ status: ProviderApplicationStatus.PENDING }),
      providers
        .createQueryBuilder('provider')
        .innerJoin('provider.user', 'account')
        .innerJoin(ProviderService, 'offer', 'offer.providerId = provider.id')
        .innerJoin('offer.service', 'service')
        .innerJoin('service.category', 'category')
        .where(
          'provider.isOnline = true AND provider.verificationStatus = :approved AND account.accountStatus = :active',
          { approved: VerificationStatus.APPROVED, active: AccountStatus.ACTIVE },
        )
        .andWhere('service.isActive = true AND category.isActive = true')
        .getCount(),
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
      requests
        .createQueryBuilder('r')
        .select('r.city', 'city')
        .addSelect('COUNT(*)', 'count')
        .groupBy('r.city')
        .getRawMany<{ city: City; count: string }>(),
      // Only accepted requests with actual transition history count toward the response-time metric.
      this.db.query<{ average: string | null }[]>(
        `
        SELECT AVG(EXTRACT(EPOCH FROM (accepted.first_accepted - r.created_at))/60) AS average
        FROM service_requests r
        JOIN (SELECT request_id, MIN(created_at) AS first_accepted
              FROM request_status_history WHERE new_status = $1 GROUP BY request_id) accepted
          ON accepted.request_id = r.id
        WHERE accepted.first_accepted >= r.created_at
      `,
        [RequestStatus.ACCEPTED],
      ),
    ]);
    const requestCounts = Object.fromEntries(
      Object.values(RequestStatus).map((status) => [status, 0]),
    );
    for (const row of requestRows) requestCounts[row.status] = Number(row.count);
    const totalRequests = Object.values(requestCounts).reduce((a, b) => a + b, 0);
    const cityDemand = Object.fromEntries(Object.values(City).map((city) => [city, 0]));
    for (const row of cityRows) cityDemand[row.city] = Number(row.count);
    const average = responseTime[0]?.average;
    return {
      customers,
      providerAccounts,
      approvedProviders: approved,
      pendingProviders: pending,
      pendingApplications,
      onlineProviders: online,
      totalRequests,
      cityDemand,
      averageResponseMinutes: average == null ? null : Number(Number(average).toFixed(2)),
      completionRate:
        totalRequests === 0
          ? null
          : Number(
              (((requestCounts.COMPLETED + requestCounts.SETTLED) / totalRequests) * 100).toFixed(
                2,
              ),
            ),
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
