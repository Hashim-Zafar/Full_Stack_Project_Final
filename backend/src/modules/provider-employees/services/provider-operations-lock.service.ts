import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { AccountStatus, ProviderBusinessType } from '../../../common/enums';
import { ProviderEmployee, ProviderProfile, User } from '../../../database/entities';

/**
 * Every staff, schedule and business change locks the provider profile row first — the same
 * row acceptance and reassignment lock — so a booking can never slip between a check and a write.
 */
@Injectable()
export class ProviderOperationsLockService {
  async lockOwnProvider(manager: EntityManager, userId: string): Promise<ProviderProfile> {
    const profile = await manager.getRepository(ProviderProfile).findOne({
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!profile) throw new NotFoundException('Provider profile not found');
    const user = await manager.getRepository(User).findOneBy({ id: userId });
    if (user?.accountStatus !== AccountStatus.ACTIVE)
      throw new ConflictException('Provider account unavailable');
    return profile;
  }

  async lockTeamProvider(manager: EntityManager, userId: string): Promise<ProviderProfile> {
    const profile = await this.lockOwnProvider(manager, userId);
    if (profile.businessType !== ProviderBusinessType.TEAM)
      throw new ConflictException('Upgrade to a team business to manage employees');
    return profile;
  }

  /** Foreign or missing employees look identical (404), so ids can't be probed. */
  async lockEmployee(
    manager: EntityManager,
    providerId: string,
    employeeId: string,
  ): Promise<ProviderEmployee> {
    const employee = await manager.getRepository(ProviderEmployee).findOne({
      where: { id: employeeId, providerId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async ownProviderId(manager: EntityManager, userId: string): Promise<ProviderProfile> {
    const profile = await manager.getRepository(ProviderProfile).findOneBy({ userId });
    if (!profile) throw new NotFoundException('Provider profile not found');
    return profile;
  }
}
