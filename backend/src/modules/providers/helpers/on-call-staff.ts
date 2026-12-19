import { EntityManager } from 'typeorm';
import { ProviderEmployeeStatus } from '../../../common/enums';
import { EmployeeService, ProviderService } from '../../../database/entities';

/** Checks only the manual on-call switches and active offerings, not appointment capacity. */
export async function hasOnCallStaff(manager: EntityManager, providerId: string) {
  return manager
    .getRepository(EmployeeService)
    .createQueryBuilder('skill')
    .innerJoin('skill.employee', 'employee')
    .innerJoin(
      ProviderService,
      'offer',
      'offer.providerId = employee.providerId AND offer.serviceId = skill.serviceId',
    )
    .innerJoin('offer.service', 'service')
    .innerJoin('service.category', 'category')
    .where('employee.providerId = :providerId', { providerId })
    .andWhere('employee.status = :status', { status: ProviderEmployeeStatus.ACTIVE })
    .andWhere(
      'employee.isAvailableNow = true AND service.isActive = true AND category.isActive = true',
    )
    .getExists();
}
