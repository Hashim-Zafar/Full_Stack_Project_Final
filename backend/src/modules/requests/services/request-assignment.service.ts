import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ProviderBusinessType, RequestStatus, RequestType } from '../../../common/enums';
import { immediateAcceptedTimes } from '../../../common/helpers/accepted-times';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ProviderProfile, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { AuditService } from '../../audit/services/audit.service';
import { ProviderCapacityService } from '../../provider-capacity/services/provider-capacity.service';
import { RequestAccessService } from './request-access.service';

/** Changing the assigned employee of an ACCEPTED team job, before anyone sets off. */
@Injectable()
export class RequestAssignmentService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly capacity: ProviderCapacityService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async reassign(user: AuthenticatedUser, requestId: string, employeeId: string) {
    const providerId = await this.access.getProviderProfileId(user.id);
    return this.db.transaction(async (manager) => {
      // Same lock order as acceptance: provider profile, then request.
      const provider = await manager
        .getRepository(ProviderProfile)
        .findOneOrFail({ where: { id: providerId }, lock: { mode: 'pessimistic_write' } });
      const request = await this.access.lockForParticipant(manager, user, requestId);
      await this.access.assertAssignedProvider(user, request, manager);
      if (provider.businessType !== ProviderBusinessType.TEAM)
        throw new ConflictException('Only team providers assign employees');
      if (request.status !== RequestStatus.ACCEPTED)
        throw new ConflictException('Employees can only be changed before work begins (ACCEPTED)');
      if (request.assignedEmployeeId === employeeId) return request;

      const now = new Date();
      // Immediate jobs keep their original accepted time; nothing is moved into the past.
      const acceptedAt =
        request.requestType === RequestType.IMMEDIATE
          ? (await immediateAcceptedTimes(manager, [request])).get(request.id)
          : undefined;
      await this.capacity.assertAvailable(
        {
          providerId,
          serviceId: request.serviceId,
          requestType: request.requestType,
          start: request.scheduledAt ?? acceptedAt ?? now,
          durationMinutes: request.durationMinutes,
          excludeRequestId: request.id,
          employeeId,
          now,
        },
        manager,
      );
      // Also check current capacity for immediate reassignment: the original estimate may be overdue.
      if (request.requestType === RequestType.IMMEDIATE && acceptedAt && acceptedAt < now)
        await this.capacity.assertAvailable(
          {
            providerId,
            serviceId: request.serviceId,
            requestType: request.requestType,
            start: now,
            durationMinutes: request.durationMinutes,
            excludeRequestId: request.id,
            employeeId,
            now,
          },
          manager,
        );
      const previousEmployeeId = request.assignedEmployeeId;
      request.assignedEmployeeId = employeeId;
      await manager
        .getRepository(ServiceRequest)
        .update(request.id, { assignedEmployeeId: employeeId });
      await this.audit.record(
        user.id,
        'REQUEST_EMPLOYEE_REASSIGNED',
        'ServiceRequest',
        request.id,
        { previousEmployeeId, employeeId },
        manager,
      );
      await this.notifications.notify(manager, {
        userId: request.customerId,
        requestId: request.id,
        type: NotificationType.REQUEST_EMPLOYEE_CHANGED,
        message: 'Your provider has assigned a different service professional',
      });
      return request;
    });
  }
}
