import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ProviderProfile, ServiceRequest } from '../../../database/entities';

/**
 * Central place for "who may touch this request" rules, reused by every workflow module.
 * Non-participants get 404 so request IDs do not leak; participants in the wrong role get 403.
 */
@Injectable()
export class RequestAccessService {
  constructor(private readonly db: DataSource) {}

  async getProviderProfileId(userId: string, manager: EntityManager = this.db.manager) {
    const profile = await manager
      .getRepository(ProviderProfile)
      .findOne({ where: { userId }, select: { id: true } });
    if (!profile) throw new ForbiddenException('Provider profile not found');
    return profile.id;
  }

  async getProviderUserId(providerId: string, manager: EntityManager = this.db.manager) {
    const profile = await manager
      .getRepository(ProviderProfile)
      .findOne({ where: { id: providerId }, select: { id: true, userId: true } });
    if (!profile) throw new NotFoundException('Provider not found');
    return profile.userId;
  }

  /** Reads a request the user participates in (admins included when allowed). */
  async findForUser(
    user: AuthenticatedUser,
    requestId: string,
    options: { allowAdmin?: boolean; manager?: EntityManager } = {},
  ): Promise<ServiceRequest> {
    const manager = options.manager ?? this.db.manager;
    const request = await manager.getRepository(ServiceRequest).findOneBy({ id: requestId });
    if (!request) throw new NotFoundException('Service request not found');
    await this.assertParticipant(user, request, manager, options.allowAdmin ?? true);
    return request;
  }

  /** Locks the request row (SELECT ... FOR UPDATE) for the rest of the transaction. */
  async lockRequest(manager: EntityManager, requestId: string): Promise<ServiceRequest> {
    const request = await manager
      .getRepository(ServiceRequest)
      .findOne({ where: { id: requestId }, lock: { mode: 'pessimistic_write' } });
    if (!request) throw new NotFoundException('Service request not found');
    return request;
  }

  async lockForParticipant(
    manager: EntityManager,
    user: AuthenticatedUser,
    requestId: string,
    allowAdmin = false,
  ): Promise<ServiceRequest> {
    const request = await this.lockRequest(manager, requestId);
    await this.assertParticipant(user, request, manager, allowAdmin);
    return request;
  }

  async assertParticipant(
    user: AuthenticatedUser,
    request: ServiceRequest,
    manager: EntityManager,
    allowAdmin: boolean,
  ): Promise<void> {
    if (user.role === UserRole.ADMIN && allowAdmin) return;
    if (user.role === UserRole.CUSTOMER && request.customerId === user.id) return;
    if (
      user.role === UserRole.PROVIDER &&
      request.providerId === (await this.getProviderProfileId(user.id, manager))
    )
      return;
    throw new NotFoundException('Service request not found');
  }

  assertCustomerOwner(user: AuthenticatedUser, request: ServiceRequest): void {
    if (user.role !== UserRole.CUSTOMER || request.customerId !== user.id)
      throw new ForbiddenException('Only the requesting customer can perform this action');
  }

  async assertAssignedProvider(
    user: AuthenticatedUser,
    request: ServiceRequest,
    manager: EntityManager,
  ): Promise<void> {
    if (
      user.role !== UserRole.PROVIDER ||
      request.providerId !== (await this.getProviderProfileId(user.id, manager))
    )
      throw new ForbiddenException('Only the assigned provider can perform this action');
  }

  /** The user ID on the other side of the conversation from the acting participant. */
  async getCounterpartUserId(
    user: AuthenticatedUser,
    request: ServiceRequest,
    manager: EntityManager,
  ): Promise<string> {
    if (user.id === request.customerId) return this.getProviderUserId(request.providerId, manager);
    return request.customerId;
  }
}
