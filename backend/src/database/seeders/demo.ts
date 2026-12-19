import 'reflect-metadata';
import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { City, UserRole, VerificationStatus } from '../../common/enums';
import {
  ProviderAvailability,
  ProviderProfile,
  ProviderService,
  Service,
  ServiceCategory,
  User,
} from '../entities';
import dataSource from '../data-source';
import { seedDemoTeam } from './helpers/seed-demo-team';

async function seed() {
  const password = process.env.DEMO_SEED_PASSWORD;
  if (
    !password ||
    password === 'replace-with-local-demo-password' ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    throw new Error('Set DEMO_SEED_PASSWORD (8–72 bytes) in your local .env');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      const users = manager.getRepository(User);
      const getUser = async (email: string, name: string, role: UserRole) => {
        const existing = await users.findOneBy({ email });
        if (existing) {
          if (existing.role !== role) throw new Error('Unexpected demo account role: ' + email);
          return existing;
        }
        return users.save({ email, name, role, passwordHash });
      };
      await getUser('admin@example.test', 'Demo administrator', UserRole.ADMIN);
      await getUser('customer@example.test', 'Demo customer', UserRole.CUSTOMER);
      const categoryRepo = manager.getRepository(ServiceCategory);
      const serviceRepo = manager.getRepository(Service);
      const providerRepo = manager.getRepository(ProviderProfile);
      const fixtures = [
        {
          email: 'plumber@example.test',
          name: 'Demo plumber',
          category: 'Household maintenance',
          service: 'Plumbing',
          city: City.ISLAMABAD,
          latitude: 33.69,
          longitude: 73.04,
        },
        {
          email: 'electrician@example.test',
          name: 'Demo electrician',
          category: 'Household maintenance',
          service: 'Electrical work',
          city: City.RAWALPINDI,
          latitude: 33.61,
          longitude: 73.07,
        },
        {
          email: 'mechanic@example.test',
          name: 'Demo mechanic',
          category: 'Roadside assistance',
          service: 'Car repair',
          city: City.RAWALPINDI,
          latitude: 33.65,
          longitude: 73.08,
        },
      ];
      for (const fixture of fixtures) {
        const user = await getUser(fixture.email, fixture.name, UserRole.PROVIDER);
        const category =
          (await categoryRepo.findOneBy({ name: fixture.category })) ??
          (await categoryRepo.save({ name: fixture.category }));
        const service =
          (await serviceRepo.findOneBy({ name: fixture.service, categoryId: category.id })) ??
          (await serviceRepo.save({ name: fixture.service, categoryId: category.id }));
        const provider =
          (await providerRepo.findOneBy({ userId: user.id })) ??
          (await providerRepo.save({
            userId: user.id,
            city: fixture.city,
            latitude: fixture.latitude,
            longitude: fixture.longitude,
            verificationStatus: VerificationStatus.APPROVED,
            isOnline: true,
            description: 'Fictional demonstration provider',
          }));
        const offerings = manager.getRepository(ProviderService);
        if (!(await offerings.findOneBy({ providerId: provider.id, serviceId: service.id }))) {
          await offerings.save({
            providerId: provider.id,
            serviceId: service.id,
            inspectionFee: 50000,
          });
        }
        const availability = manager.getRepository(ProviderAvailability);
        for (let day = 0; day < 7; day++) {
          if (!(await availability.findOneBy({ providerId: provider.id, dayOfWeek: day }))) {
            await availability.save({
              providerId: provider.id,
              dayOfWeek: day,
              startTime: '08:00',
              endTime: '20:00',
            });
          }
        }
      }
      await seedDemoTeam(manager, passwordHash);
    });
    console.log('Fictional demo fixtures ready. Login using DEMO_SEED_PASSWORD.');
  } finally {
    await dataSource.destroy();
  }
}
void seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
