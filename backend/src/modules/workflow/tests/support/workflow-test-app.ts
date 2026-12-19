import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { DataSource } from 'typeorm';
import { AppModule } from '../../../../app.module';
import { databaseOptions } from '../../../../database/database-options';
import { seedWorkflowFixtures, WorkflowFixtures } from './workflow-fixtures';

export interface WorkflowTestContext {
  app: INestApplication;
  db: DataSource;
  fixtures: WorkflowFixtures;
  tokens: Record<keyof WorkflowFixtures['users'], string>;
}

/**
 * Boots the real AppModule against a disposable PostgreSQL database named by
 * TEST_DATABASE_URL. The public schema is dropped and rebuilt from the shared migration.
 */
export async function createWorkflowTestApp(): Promise<WorkflowTestContext> {
  const testUrl = process.env.TEST_DATABASE_URL;
  if (!testUrl || !new URL(testUrl).pathname.endsWith('_test')) {
    throw new Error(
      'TEST_DATABASE_URL must point to a disposable database ending in _test; this suite drops its public schema',
    );
  }
  process.env.DATABASE_URL = testUrl;
  process.env.EMAIL_ENABLED = 'false'; // never contact Resend from automated tests
  process.env.BOOKING_REMINDERS_ENABLED = 'false';
  process.env.JWT_SECRET ??= 'integration-test-secret-with-at-least-32-chars';
  process.env.REQUEST_UPLOADS_DIR = mkdtempSync(join(tmpdir(), 'workflow-uploads-'));

  const setup = new DataSource(databaseOptions());
  await setup.initialize();
  await setup.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await setup.runMigrations();
  await setup.destroy();

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  await app.init();

  const db = app.get(DataSource);
  const fixtures = await seedWorkflowFixtures(db);
  const jwt = app.get(JwtService);
  const entries = await Promise.all(
    Object.entries(fixtures.users).map(
      async ([key, user]) => [key, await jwt.signAsync({ sub: user.id })] as const,
    ),
  );
  return {
    app,
    db,
    fixtures,
    tokens: Object.fromEntries(entries) as WorkflowTestContext['tokens'],
  };
}
