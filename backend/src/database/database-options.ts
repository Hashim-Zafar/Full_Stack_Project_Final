import { DataSourceOptions } from 'typeorm';
import { ENTITIES } from './entities';
import { InitialSchema1760000000000 } from './migrations/1760000000000-InitialSchema';

import { PlatformApplications1760000001000 } from './migrations/1760000001000-PlatformApplications';
import { EmployeesAndAssignment1760000002000 } from './migrations/1760000002000-EmployeesAndAssignment';

export function databaseOptions(): DataSourceOptions {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required');
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    migrations: [
      InitialSchema1760000000000,
      PlatformApplications1760000001000,
      EmployeesAndAssignment1760000002000,
    ],
    synchronize: false,
    migrationsRun: false,
  };
}
