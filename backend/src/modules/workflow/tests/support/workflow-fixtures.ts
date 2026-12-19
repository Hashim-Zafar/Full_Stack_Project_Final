import { DataSource } from 'typeorm';
import { City, UserRole, VerificationStatus } from '../../../../common/enums';
import {
  Address,
  ProviderAvailability,
  ProviderProfile,
  ProviderService,
  Service,
  ServiceCategory,
  User,
} from '../../../../database/entities';

/** Fictional people and places for integration tests only. */
export interface WorkflowFixtures {
  users: Record<
    'customer' | 'otherCustomer' | 'provider' | 'busyProvider' | 'pendingProvider' | 'admin',
    User
  >;
  providers: Record<'provider' | 'busyProvider' | 'pendingProvider', ProviderProfile>;
  service: Service;
  address: Address;
}

export const ISLAMABAD_POINT = { latitude: 33.69, longitude: 73.04 };

export async function seedWorkflowFixtures(db: DataSource): Promise<WorkflowFixtures> {
  const users = db.getRepository(User);
  const makeUser = (email: string, name: string, role: UserRole) =>
    users.save(
      users.create({ email, name, role, passwordHash: 'not-used-in-tests', phone: '0300-0000000' }),
    );

  const customer = await makeUser('customer@test.example', 'Ayesha Test', UserRole.CUSTOMER);
  const otherCustomer = await makeUser('other@test.example', 'Bilal Test', UserRole.CUSTOMER);
  const admin = await makeUser('admin@test.example', 'Admin Test', UserRole.ADMIN);
  const providerUser = await makeUser('plumber@test.example', 'Plumber Test', UserRole.PROVIDER);
  const busyUser = await makeUser('busy@test.example', 'Busy Plumber', UserRole.PROVIDER);
  const pendingUser = await makeUser('pending@test.example', 'Pending Plumber', UserRole.PROVIDER);

  const category = await db.getRepository(ServiceCategory).save({ name: 'Household maintenance' });
  const service = await db
    .getRepository(Service)
    .save({ name: 'Plumbing', categoryId: category.id });

  const profiles = db.getRepository(ProviderProfile);
  const makeProvider = async (userId: string, verificationStatus: VerificationStatus) => {
    const profile = await profiles.save(
      profiles.create({
        userId,
        verificationStatus,
        isOnline: true,
        city: City.ISLAMABAD,
        ...ISLAMABAD_POINT,
      }),
    );
    await db
      .getRepository(ProviderService)
      .save({ providerId: profile.id, serviceId: service.id, inspectionFee: 50_000 });
    for (let day = 0; day < 7; day++)
      await db
        .getRepository(ProviderAvailability)
        .save({ providerId: profile.id, dayOfWeek: day, startTime: '00:00', endTime: '23:59' });
    return profile;
  };

  const address = await db.getRepository(Address).save({
    customerId: customer.id,
    label: 'Parents home',
    address: 'House 1, Street 2, F-7, Islamabad',
    city: City.ISLAMABAD,
    ...ISLAMABAD_POINT,
  });

  return {
    users: {
      customer,
      otherCustomer,
      provider: providerUser,
      busyProvider: busyUser,
      pendingProvider: pendingUser,
      admin,
    },
    providers: {
      provider: await makeProvider(providerUser.id, VerificationStatus.APPROVED),
      busyProvider: await makeProvider(busyUser.id, VerificationStatus.APPROVED),
      pendingProvider: await makeProvider(pendingUser.id, VerificationStatus.PENDING),
    },
    service,
    address,
  };
}
