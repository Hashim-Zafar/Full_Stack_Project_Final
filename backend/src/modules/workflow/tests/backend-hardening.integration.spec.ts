import request from 'supertest';
import { ProviderBusinessType, ProviderEmployeeStatus } from '../../../common/enums';
import {
  EmployeeAvailability,
  EmployeeService,
  ProviderEmployee,
  ProviderProfile,
  ServiceRequest,
} from '../../../database/entities';
import { apiFor, karachiTime, requestBody } from './support/workflow-client';
import { createWorkflowTestApp, WorkflowTestContext } from './support/workflow-test-app';

const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeWithDb('backend consistency and auth hardening', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;
  beforeAll(async () => {
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
  });
  afterAll(async () => ctx?.app.close());
  const booked = async (
    day: number,
    providerId: string,
    employeeId?: string,
    user: 'provider' | 'busyProvider' = 'provider',
  ) => {
    const id = (
      await api('customer')
        .post('/requests')
        .send(
          requestBody(ctx.fixtures, {
            providerId,
            requestType: 'SCHEDULED',
            scheduledAt: karachiTime(day, 10),
          }),
        )
        .expect(201)
    ).body.id;
    await api(user)
      .post('/requests/' + id + '/accept')
      .send(employeeId ? { employeeId } : {})
      .expect(200);
    return id as string;
  };
  const depart = (id: string, user: 'provider' | 'busyProvider' = 'provider') =>
    api(user)
      .patch('/requests/' + id + '/status')
      .send({ status: 'EN_ROUTE' });
  it('prevents concurrent departures for the same independent worker even if originally nonoverlapping', async () => {
    const provider = ctx.fixtures.providers.provider.id;
    const first = await booked(1, provider),
      second = await booked(2, provider);
    const results = await Promise.all([depart(first), depart(second)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const jobs = await ctx.db.getRepository(ServiceRequest).findBy({ providerId: provider });
    expect(jobs.filter((j) => j.status === 'EN_ROUTE')).toHaveLength(1);
  });
  it('allows two different employees to depart concurrently and switches team offline after last on-call employee switches off', async () => {
    const providerId = ctx.fixtures.providers.busyProvider.id;
    await ctx.db
      .getRepository(ProviderProfile)
      .update(providerId, {
        businessType: ProviderBusinessType.TEAM,
        businessName: 'Fictional Test Team',
      });
    const employees = [];
    for (const name of ['Demo First', 'Demo Second']) {
      const e = await ctx.db
        .getRepository(ProviderEmployee)
        .save({ providerId, name, status: ProviderEmployeeStatus.ACTIVE, isAvailableNow: true });
      employees.push(e);
      await ctx.db
        .getRepository(EmployeeService)
        .save({ employeeId: e.id, serviceId: ctx.fixtures.service.id });
      await ctx.db
        .getRepository(EmployeeAvailability)
        .save(
          Array.from({ length: 7 }, (_, dayOfWeek) => ({
            employeeId: e.id,
            dayOfWeek,
            startTime: '00:00',
            endTime: '23:59',
          })),
        );
    }
    const a = await booked(1, providerId, employees[0].id, 'busyProvider');
    const b = await booked(1, providerId, employees[1].id, 'busyProvider');
    const results = await Promise.all([depart(a, 'busyProvider'), depart(b, 'busyProvider')]);
    expect(results.map((r) => r.status)).toEqual([200, 200]);
    const toggle = (id: string) =>
      api('busyProvider')
        .patch('/providers/me/employees/' + id)
        .send({ isAvailableNow: false })
        .expect(200);
    await toggle(employees[0].id);
    expect(
      (await ctx.db.getRepository(ProviderProfile).findOneByOrFail({ id: providerId })).isOnline,
    ).toBe(true);
    await toggle(employees[1].id);
    expect(
      (await ctx.db.getRepository(ProviderProfile).findOneByOrFail({ id: providerId })).isOnline,
    ).toBe(false);
  });
  it('throttles excessive login attempts while leaving other routes available', async () => {
    const server = ctx.app.getHttpServer();
    for (let i = 0; i < 30; i++)
      await request(server)
        .post('/api/auth/login')
        .send({ email: 'not-found@example.test', password: 'fake-password' })
        .expect(401);
    await request(server)
      .post('/api/auth/login')
      .send({ email: 'not-found@example.test', password: 'fake-password' })
      .expect(429);
    await api('customer').get('/auth/me').expect(200);
  });
});
