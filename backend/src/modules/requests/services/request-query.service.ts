import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource, FindOptionsWhere } from 'typeorm';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ServiceRequest } from '../../../database/entities';
import { toPage, toSkip } from '../../workflow/shared/helpers/pagination.helper';
import { PaginatedResult } from '../../workflow/shared/types/paginated-result';
import { RequestQueryDto } from '../dto/request-query.dto';
import { toRequestView } from '../helpers/request-view.helper';
import { RequestView } from '../types/request-view';
import { RequestAccessService } from './request-access.service';
import { RequestStatusService } from './request-status.service';

const VIEW_RELATIONS = {
  customer: true,
  provider: { user: true },
  service: true,
  assignedEmployee: true,
} as const;

@Injectable()
export class RequestQueryService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
  ) {}

  /** Customers see their own requests, providers their assigned ones, admins everything. */
  async list(
    user: AuthenticatedUser,
    query: RequestQueryDto,
  ): Promise<PaginatedResult<RequestView>> {
    const where: FindOptionsWhere<ServiceRequest> = query.status ? { status: query.status } : {};
    if (user.role === UserRole.CUSTOMER) where.customerId = user.id;
    if (user.role === UserRole.PROVIDER)
      where.providerId = await this.access.getProviderProfileId(user.id);
    if (query.familyMemberId) {
      if (user.role !== UserRole.CUSTOMER)
        throw new BadRequestException('Family filter is customer-only');
      where.familyMemberId = query.familyMemberId;
    }
    if (query.employeeId) {
      if (user.role === UserRole.CUSTOMER)
        throw new BadRequestException('employeeId filter is not available to customers');
      where.assignedEmployeeId = query.employeeId;
    }

    const [items, total] = await this.db.getRepository(ServiceRequest).findAndCount({
      where,
      relations: VIEW_RELATIONS,
      order: { createdAt: 'DESC' },
      skip: toSkip(query),
      take: query.limit,
    });
    return toPage(
      items.map((item) => toRequestView(item, user.role)),
      total,
      query,
    );
  }

  async getDetails(user: AuthenticatedUser, requestId: string) {
    await this.access.findForUser(user, requestId);
    const request = await this.db
      .getRepository(ServiceRequest)
      .findOneOrFail({ where: { id: requestId }, relations: VIEW_RELATIONS });
    const history = await this.statuses.history(this.db.manager, requestId);
    return { ...toRequestView(request, user.role), history };
  }
}
