import { Injectable } from '@nestjs/common';
import { DataSource, In, IsNull, MoreThan } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { RequestStatus, RequestType } from '../../../common/enums';
import {
  FamilyMember,
  FavoriteProvider,
  Notification,
  ServiceRequest,
} from '../../../database/entities';
import { CustomerSpendingService } from './customer-spending.service';
@Injectable()
export class CustomerDashboardService {
  constructor(
    private readonly db: DataSource,
    private readonly spending: CustomerSpendingService,
  ) {}
  async get(customerId: string) {
    const requests = this.db.getRepository(ServiceRequest);
    const now = new Date(),
      local = new Date(now.getTime() + 5 * 3600000);
    const start = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - 5 * 3600000);
    const [
      activeBookings,
      pendingRequests,
      quotationsAwaitingApproval,
      familyCount,
      favoriteCount,
      unreadNotifications,
      upcoming,
      recent,
      lifetime,
      month,
    ] = await Promise.all([
      requests.countBy({ customerId, status: In([...ACTIVE_JOB_STATUSES]) }),
      requests.countBy({ customerId, status: RequestStatus.REQUESTED }),
      this.db.query<{ count: string }[]>(
        `SELECT COUNT(*) AS count FROM quotations q JOIN service_requests r ON r.id=q.request_id WHERE r.customer_id=$1 AND r.status='QUOTATION_PENDING' AND q.status='PENDING'`,
        [customerId],
      ),
      this.db.getRepository(FamilyMember).countBy({ customerId, archivedAt: IsNull() }),
      this.db.getRepository(FavoriteProvider).countBy({ customerId }),
      this.db.getRepository(Notification).countBy({ userId: customerId, readAt: IsNull() }),
      requests.find({
        where: {
          customerId,
          requestType: RequestType.SCHEDULED,
          scheduledAt: MoreThan(now),
          status: In([...ACTIVE_JOB_STATUSES]),
        },
        relations: { service: true },
        order: { scheduledAt: 'ASC', id: 'ASC' },
        take: 5,
      }),
      requests.find({
        where: { customerId },
        relations: { service: true },
        order: { createdAt: 'DESC', id: 'DESC' },
        take: 5,
      }),
      this.spending.analytics(customerId, { page: 1, limit: 20 }),
      this.spending.analytics(customerId, { page: 1, limit: 20, from: start.toISOString() }),
    ]);
    const summarize = (r: ServiceRequest) => ({
      id: r.id,
      status: r.status,
      serviceName: r.service.name,
      recipientName: r.recipientName,
      providerId: r.providerId,
      scheduledAt: r.scheduledAt,
      createdAt: r.createdAt,
      familyMemberId: r.familyMemberId,
    });
    return {
      activeBookings,
      pendingRequests,
      quotationsAwaitingApproval: Number(quotationsAwaitingApproval[0]?.count ?? 0),
      familyCount,
      favoriteCount,
      unreadNotifications,
      upcoming: upcoming.map(summarize),
      recent: recent.map(summarize),
      totalSpent: lifetime.totalAmount,
      monthSpent: month.totalAmount,
      currency: 'PKR',
      amountUnit: 'minor',
    };
  }
}
