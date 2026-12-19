import { EntityManager } from 'typeorm';
import {
  City,
  ProviderBusinessType,
  ProviderEmployeeStatus,
  UserRole,
  VerificationStatus,
} from '../../../common/enums';
import {
  EmployeeAvailability,
  EmployeeService,
  ProviderAvailability,
  ProviderEmployee,
  ProviderProfile,
  ProviderService,
  Service,
  User,
} from '../../entities';

/** Create a fictional team once. Never reset existing team settings, staff or credentials. */
export async function seedDemoTeam(manager: EntityManager, passwordHash: string) {
  const users = manager.getRepository(User);
  const email = 'team@example.test';
  if (await users.existsBy({ email })) return;
  const plumbing = await manager.getRepository(Service).findOneByOrFail({ name: 'Plumbing' });
  const electrical = await manager
    .getRepository(Service)
    .findOneByOrFail({ name: 'Electrical work' });
  const user = await users.save({
    email,
    name: 'Demo team manager',
    role: UserRole.PROVIDER,
    passwordHash,
  });
  const profile = await manager.save(ProviderProfile, {
    userId: user.id,
    businessType: ProviderBusinessType.TEAM,
    businessName: 'Demo Twin Cities Repairs',
    businessAddress: 'Fictional business address',
    description: 'Fictional team for the classroom demonstration',
    city: City.ISLAMABAD,
    latitude: 33.69,
    longitude: 73.04,
    serviceRadiusKm: 25,
    verificationStatus: VerificationStatus.APPROVED,
    isOnline: true,
  });
  const hours = Array.from({ length: 7 }, (_, dayOfWeek) => ({
    dayOfWeek,
    startTime: '08:00',
    endTime: '20:00',
  }));
  await manager.save(
    ProviderAvailability,
    hours.map((h) => ({ ...h, providerId: profile.id })),
  );
  await manager.save(
    ProviderService,
    [plumbing, electrical].map((s) => ({
      providerId: profile.id,
      serviceId: s.id,
      inspectionFee: 50000,
    })),
  );
  const staff = [
    { name: 'Demo Plumber One', services: [plumbing.id] },
    { name: 'Demo Plumber Two', services: [plumbing.id] },
    { name: 'Demo Electrician', services: [electrical.id] },
  ];
  for (const member of staff) {
    const employee = await manager.save(ProviderEmployee, {
      providerId: profile.id,
      name: member.name,
      status: ProviderEmployeeStatus.ACTIVE,
      isAvailableNow: true,
    });
    await manager.save(
      EmployeeService,
      member.services.map((serviceId) => ({ employeeId: employee.id, serviceId })),
    );
    await manager.save(
      EmployeeAvailability,
      hours.map((h) => ({ ...h, employeeId: employee.id })),
    );
  }
}
