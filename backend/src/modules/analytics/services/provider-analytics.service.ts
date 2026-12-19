import { Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { PaymentStatus, ProviderEmployeeStatus, RequestStatus } from '../../../common/enums';
import {
  Payment,
  ProviderEmployee,
  ProviderProfile,
  Review,
  ServiceRequest,
} from '../../../database/entities';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { AnalyticsQueryDto } from '../dto/analytics-query.dto';
import { roundTo2, toMoneyTotals, toNumber, toStatusCounts } from '../helpers/analytics.helper';
import { applyDateRange, selectMoneyTotals } from '../helpers/query-builder.helper';
import { EmployeeJobStats, ProviderAnalytics, RawMoneyRow } from '../types/analytics-report';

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

    const profile = await this.db
      .getRepository(ProviderProfile)
      .findOneByOrFail({ id: providerId });
    const perEmployee = await this.employeeStats(providerId, query);
    // Current workload, independent of the requested date range.
    const activeJobsCount = await this.db.getRepository(ServiceRequest).countBy({
      providerId,
      status: In([...ACTIVE_JOB_STATUSES]),
    });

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
      businessType: profile.businessType,
      activeJobsCount,
      employeeCount: perEmployee.length,
      activeEmployeeCount: perEmployee.filter((e) => e.status === ProviderEmployeeStatus.ACTIVE)
        .length,
      perEmployee,
    };
  }

  /**
   * Active counts are current (no date filter); completed counts honour the date range,
   * like requestsByStatus. Independent providers simply get an empty list.
   */
  private async employeeStats(
    providerId: string,
    query: AnalyticsQueryDto,
  ): Promise<EmployeeJobStats[]> {
    const employees = await this.db
      .getRepository(ProviderEmployee)
      .find({ where: { providerId }, order: { createdAt: 'ASC', id: 'ASC' } });
    if (!employees.length) return [];
    const active = await this.db
      .getRepository(ServiceRequest)
      .createQueryBuilder('request')
      .select('request.assigned_employee_id', 'employeeId')
      .addSelect('COUNT(*)', 'count')
      .where('request.provider_id = :providerId', { providerId })
      .andWhere('request.assigned_employee_id IS NOT NULL')
      .andWhere('request.status IN (:...statuses)', { statuses: [...ACTIVE_JOB_STATUSES] })
      .groupBy('request.assigned_employee_id')
      .getRawMany<{ employeeId: string; count: string }>();
    const completed = await applyDateRange(
      this.db
        .getRepository(ServiceRequest)
        .createQueryBuilder('request')
        .select('request.assigned_employee_id', 'employeeId')
        .addSelect('COUNT(*)', 'count')
        .where('request.provider_id = :providerId', { providerId })
        .andWhere('request.assigned_employee_id IS NOT NULL')
        .andWhere('request.status IN (:...done)', {
          done: [RequestStatus.COMPLETED, RequestStatus.SETTLED],
        }),
      'request.created_at',
      query,
    )
      .groupBy('request.assigned_employee_id')
      .getRawMany<{ employeeId: string; count: string }>();
    const countFor = (rows: { employeeId: string; count: string }[], id: string) =>
      toNumber(rows.find((row) => row.employeeId === id)?.count);
    return employees.map((employee) => ({
      employeeId: employee.id,
      name: employee.name,
      status: employee.status,
      activeJobs: countFor(active, employee.id),
      completedJobs: countFor(completed, employee.id),
    }));
  }
}
