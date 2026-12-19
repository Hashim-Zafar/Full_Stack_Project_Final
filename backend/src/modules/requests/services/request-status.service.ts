import { ConflictException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { QuotationStatus, RequestStatus } from '../../../common/enums';
import { Quotation, RequestStatusHistory, ServiceRequest } from '../../../database/entities';
import { canTransition } from '../helpers/request-status.helper';

/** Applies lifecycle transitions and records history. Callers must hold the request row lock. */
@Injectable()
export class RequestStatusService {
  async transition(
    manager: EntityManager,
    request: ServiceRequest,
    to: RequestStatus,
    actorId: string,
    note?: string | null,
  ): Promise<void> {
    const from = request.status;
    if (!canTransition(from, to))
      throw new ConflictException(`Cannot change request status from ${from} to ${to}`);
    await manager.getRepository(ServiceRequest).update(request.id, { status: to });
    await manager.getRepository(RequestStatusHistory).insert({
      requestId: request.id,
      changedById: actorId,
      previousStatus: from,
      newStatus: to,
      note: note ?? null,
    });
    request.status = to;
  }

  /** History entry for a newly created request (no previous status). */
  async recordCreated(manager: EntityManager, request: ServiceRequest, actorId: string) {
    await manager.getRepository(RequestStatusHistory).insert({
      requestId: request.id,
      changedById: actorId,
      previousStatus: null,
      newStatus: request.status,
      note: null,
    });
  }

  /** The status the request was in when it last entered QUOTATION_PENDING. */
  async findPausedFromStatus(manager: EntityManager, requestId: string) {
    const entry = await manager.getRepository(RequestStatusHistory).findOne({
      where: { requestId, newStatus: RequestStatus.QUOTATION_PENDING },
      order: { createdAt: 'DESC' },
    });
    return entry?.previousStatus ?? null;
  }

  async findQuotation(manager: EntityManager, requestId: string, status: QuotationStatus) {
    return manager.getRepository(Quotation).findOneBy({ requestId, status });
  }

  async history(manager: EntityManager, requestId: string) {
    return manager
      .getRepository(RequestStatusHistory)
      .find({ where: { requestId }, order: { createdAt: 'ASC' } });
  }
}
