import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AccountStatus, RequestType, VerificationStatus } from '../../../common/enums';
import { ProviderService } from '../../../database/entities';
import { CAPACITY_MESSAGES } from '../constants/capacity-messages.constants';
import { CapacityReason } from '../enums/capacity-reason.enum';
import { evaluateProviderCapacity } from '../helpers/evaluate-capacity.helper';
import { CapacityParams, CapacityResult } from '../types/capacity.types';
import { CapacitySnapshotService } from './capacity-snapshot.service';

/**
 * One-provider capacity check for request creation, acceptance and reassignment.
 * Callers that reserve capacity must hold the provider profile row lock in `manager`.
 */
@Injectable()
export class ProviderCapacityService {
  constructor(
    private readonly db: DataSource,
    private readonly snapshots: CapacitySnapshotService,
  ) {}

  async evaluate(
    params: CapacityParams,
    manager: EntityManager = this.db.manager,
  ): Promise<CapacityResult> {
    await this.assertBookable(params.providerId, params.serviceId, manager);
    const now = params.now ?? new Date();
    const start = this.resolveStart(params, now);
    const snapshot = await this.snapshots.load([params.providerId], now, manager);
    const provider = snapshot.providers.get(params.providerId);
    if (!provider) throw new NotFoundException('Provider not found');
    return evaluateProviderCapacity(
      provider,
      {
        serviceId: params.serviceId,
        requestType: params.requestType,
        start,
        durationMinutes: params.durationMinutes,
        now,
        excludeRequestId: params.excludeRequestId,
        employeeId: params.employeeId,
      },
      snapshot.acceptedTimes,
    );
  }

  /** Like evaluate, but turns an unavailable result into the matching HTTP error. */
  async assertAvailable(
    params: CapacityParams,
    manager: EntityManager = this.db.manager,
  ): Promise<CapacityResult> {
    const outcome = await this.evaluate(params, manager);
    if (outcome.available) return outcome;
    const reason = outcome.reason as CapacityReason;
    if (reason === CapacityReason.EMPLOYEE_NOT_FOUND)
      throw new NotFoundException(CAPACITY_MESSAGES[reason]);
    throw new ConflictException(CAPACITY_MESSAGES[reason]);
  }

  /** Verified provider, active account, offered and active service/category. */
  private async assertBookable(providerId: string, serviceId: string, manager: EntityManager) {
    const offering = await manager.getRepository(ProviderService).findOne({
      where: { providerId, serviceId },
      relations: { provider: { user: true }, service: { category: true } },
    });
    if (!offering) throw new NotFoundException('Provider does not offer this service');
    const { provider, service } = offering;
    if (
      provider.verificationStatus !== VerificationStatus.APPROVED ||
      provider.user.accountStatus !== AccountStatus.ACTIVE ||
      !service.isActive ||
      !service.category.isActive
    )
      throw new ConflictException('Provider or service unavailable');
  }

  private resolveStart(params: CapacityParams, now: Date): Date {
    const { durationMinutes } = params;
    if (!Number.isInteger(durationMinutes) || durationMinutes < 15 || durationMinutes > 480)
      throw new ConflictException('Invalid scheduled time or duration');
    if (params.requestType === RequestType.IMMEDIATE) return params.start ?? now;
    if (!params.start || !Number.isFinite(params.start.getTime()))
      throw new ConflictException('Invalid scheduled time or duration');
    return params.start;
  }
}
