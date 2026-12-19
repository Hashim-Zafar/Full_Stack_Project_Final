import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import {
  City,
  ProviderEmployeeStatus,
  RequestStatus,
  UserRole,
  VerificationStatus,
} from '../../../common/enums';
import {
  AuditLog,
  Notification,
  EmailOutbox,
  EmployeeService,
  ProviderAvailability,
  ProviderProfile,
  ProviderService,
  Service,
  ServiceRequest,
  User,
} from '../../../database/entities';
import { apiFor, karachiTime, requestBody } from '../../workflow/tests/support/workflow-client';
import { ISLAMABAD_POINT } from '../../workflow/tests/support/workflow-fixtures';
import {
  createWorkflowTestApp,
  WorkflowTestContext,
} from '../../workflow/tests/support/workflow-test-app';

const ALL_WEEK = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '00:00',
  endTime: '23:59',
}));
const DAYTIME = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  startTime: '09:00',
  endTime: '17:00',
}));

/**
 * V2 provider operations against a disposable PostgreSQL database (TEST_DATABASE_URL, *_test).
 * Covers staff management, per-employee capacity, concurrency, reassignment and privacy.
 */
const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeWithDb('provider operations (PostgreSQL)', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;
  let team: ReturnType<typeof as>;
  let teamProfile: ProviderProfile;
  let electrical: Service;
  const staff: Record<'ali' | 'bilal' | 'chand', string> = { ali: '', bilal: '', chand: '' };

  /** Supertest client for an ad-hoc user that is not in the shared fixtures. */
  function as(token: string) {
    const server = () => ctx.app.getHttpServer();
    const auth = { Authorization: `Bearer ${token}` };
    return {
      get: (path: string) => request(server()).get(`/api${path}`).set(auth),
      post: (path: string) => request(server()).post(`/api${path}`).set(auth),
      patch: (path: string) => request(server()).patch(`/api${path}`).set(auth),
      put: (path: string) => request(server()).put(`/api${path}`).set(auth),
      delete: (path: string) => request(server()).delete(`/api${path}`).set(auth),
    };
  }

  const teamRequest = (overrides: Record<string, unknown> = {}) =>
    requestBody(ctx.fixtures, { providerId: teamProfile.id, ...overrides });
  const create = async (who: 'customer' | 'otherCustomer', body: Record<string, unknown>) =>
    (await api(who).post('/requests').send(body).expect(201)).body.id as string;
  const accept = (id: string, employeeId?: string) =>
    team.post(`/requests/${id}/accept`).send(employeeId ? { employeeId } : {});
  const scheduledAt = (days: number, hour: number) => ({
    requestType: 'SCHEDULED',
    scheduledAt: karachiTime(days, hour),
  });

  beforeAll(async () => {
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
    const user = await ctx.db.getRepository(User).save({
      email: 'team@test.example',
      name: 'Team Owner',
      role: UserRole.PROVIDER,
      passwordHash: 'not-used-in-tests',
    });
    teamProfile = await ctx.db.getRepository(ProviderProfile).save({
      userId: user.id,
      verificationStatus: VerificationStatus.APPROVED,
      isOnline: false,
      city: City.ISLAMABAD,
      ...ISLAMABAD_POINT,
    });
    electrical = await ctx.db
      .getRepository(Service)
      .save({ name: 'Electrical', categoryId: ctx.fixtures.service.categoryId });
    for (const serviceId of [ctx.fixtures.service.id, electrical.id])
      await ctx.db
        .getRepository(ProviderService)
        .save({ providerId: teamProfile.id, serviceId, inspectionFee: 50_000 });
    await ctx.db
      .getRepository(ProviderAvailability)
      .save(ALL_WEEK.map((slot) => ({ ...slot, providerId: teamProfile.id })));
    team = as(await ctx.app.get(JwtService).signAsync({ sub: user.id }));
  }, 60_000);

  afterAll(async () => {
    await ctx?.app.close();
  });

  describe('business type', () => {
    it('keeps independent providers away from staff endpoints until they upgrade', async () => {
      await team.post('/providers/me/employees').send({}).expect(400);
      await team
        .post('/providers/me/employees')
        .send({ name: 'Too Early', serviceIds: [ctx.fixtures.service.id], workingHours: ALL_WEEK })
        .expect(409);
    });

    it('needs a business name, upgrades one way and goes offline', async () => {
      await team.patch('/providers/me/business').send({ businessType: 'TEAM' }).expect(400);
      const res = await team
        .patch('/providers/me/business')
        .send({ businessType: 'TEAM', businessName: 'Fictional Fixers' })
        .expect(200);
      expect(res.body).toMatchObject({ businessType: 'TEAM', isOnline: false });
      await team.patch('/providers/me/business').send({ businessType: 'INDEPENDENT' }).expect(409);
    });

    it('refuses to upgrade while independent work is open', async () => {
      await create('customer', requestBody(ctx.fixtures));
      await api('provider')
        .patch('/providers/me/business')
        .send({ businessType: 'TEAM', businessName: 'Should Fail' })
        .expect(409);
    });
  });

  describe('roster', () => {
    it('validates skills and hours atomically', async () => {
      const base = {
        name: 'Nobody',
        serviceIds: [ctx.fixtures.service.id],
        workingHours: ALL_WEEK,
      };
      await team
        .post('/providers/me/employees')
        .send({ ...base, workingHours: [] })
        .expect(400);
      await team
        .post('/providers/me/employees')
        .send({ ...base, serviceIds: [] })
        .expect(400);
      const foreign = await ctx.db.getRepository(Service).save({
        name: 'Gardening',
        categoryId: ctx.fixtures.service.categoryId,
      });
      await team
        .post('/providers/me/employees')
        .send({ ...base, serviceIds: [foreign.id] })
        .expect(400);
      const list = await team.get('/providers/me/employees').expect(200);
      expect(list.body.total).toBe(0);
    });

    it('creates employees with skills and hours', async () => {
      const make = async (name: string, serviceIds: string[], workingHours = ALL_WEEK) =>
        (
          await team
            .post('/providers/me/employees')
            .send({ name, phone: '0300-1234567', serviceIds, workingHours })
            .expect(201)
        ).body;
      const ali = await make('Ali Khan', [ctx.fixtures.service.id]);
      expect(ali).toMatchObject({
        status: 'ACTIVE',
        isAvailableNow: false,
        services: [{ id: ctx.fixtures.service.id, name: 'Plumbing' }],
      });
      expect(ali.workingHours).toHaveLength(7);
      staff.ali = ali.id;
      staff.bilal = (await make('Bilal Ahmed', [ctx.fixtures.service.id])).id;
      staff.chand = (await make('Chand Bibi', [electrical.id], DAYTIME)).id;
      const list = await team.get('/providers/me/employees?status=ACTIVE').expect(200);
      expect(list.body.total).toBe(3);
    });

    it('hides other providers’ employees (404)', async () => {
      await api('busyProvider').get(`/providers/me/employees/${staff.ali}`).expect(404);
      await api('busyProvider')
        .patch(`/providers/me/employees/${staff.ali}`)
        .send({ name: 'Hijack' })
        .expect(404);
    });

    it('forbids an inactive employee from being available', async () => {
      await team
        .patch(`/providers/me/employees/${staff.chand}`)
        .send({ status: 'INACTIVE', isAvailableNow: true })
        .expect(409);
    });
  });

  describe('team online switch', () => {
    it('needs an active, qualified employee on call', async () => {
      await team.patch('/providers/me/availability-status').send({ isOnline: true }).expect(409);
      await team
        .patch(`/providers/me/employees/${staff.ali}`)
        .send({ isAvailableNow: true })
        .expect(200);
      await team.patch('/providers/me/availability-status').send({ isOnline: true }).expect(200);
    });
  });

  describe('acceptance with employees', () => {
    it('requires an employee for teams and refuses one for independents', async () => {
      const id = await create('customer', teamRequest(scheduledAt(1, 10)));
      await accept(id).expect(400);
      const solo = await create('customer', requestBody(ctx.fixtures, scheduledAt(1, 12)));
      await api('provider')
        .post(`/requests/${solo}/accept`)
        .send({ employeeId: staff.ali })
        .expect(400);
      await api('provider').post(`/requests/${solo}/accept`).expect(200);
      await accept(id, '00000000-0000-4000-8000-000000000000').expect(404);
      await accept(id, staff.chand).expect(409);
    });

    it('lets two employees take overlapping jobs at the same moment', async () => {
      const slot = scheduledAt(2, 10);
      const first = await create('customer', teamRequest(slot));
      const second = await create('otherCustomer', teamRequest(slot));
      const results = await Promise.all([accept(first, staff.ali), accept(second, staff.bilal)]);
      expect(results.map((r) => r.status)).toEqual([200, 200]);
      // Discovery, creation and acceptance now agree the plumbers are fully booked.
      const listed = await api('customer')
        .get(
          `/providers?serviceId=${ctx.fixtures.service.id}&latitude=33.69&longitude=73.04&requestType=SCHEDULED&scheduledAt=${encodeURIComponent(slot.scheduledAt)}`,
        )
        .expect(200);
      expect(listed.body.items.some((p: { id: string }) => p.id === teamProfile.id)).toBe(false);
      const blocked = await api('customer').post('/requests').send(teamRequest(slot)).expect(409);
      expect(blocked.body.message).toBe('No employee is available during this time');
    });

    it('lets exactly one of many concurrent accepts book the same employee', async () => {
      const slot = scheduledAt(3, 15);
      const ids: string[] = [];
      for (let i = 0; i < 6; i++)
        ids.push(await create(i % 2 ? 'otherCustomer' : 'customer', teamRequest(slot)));
      const results = await Promise.all(ids.map((id) => accept(id, staff.ali)));
      expect(results.filter((r) => r.status === 200)).toHaveLength(1);
      expect(results.filter((r) => r.status === 409)).toHaveLength(5);
      const accepted = await ctx.db
        .getRepository(ServiceRequest)
        .countBy({ assignedEmployeeId: staff.ali, status: RequestStatus.ACCEPTED });
      expect(accepted).toBeGreaterThanOrEqual(2);
    });

    it('uses the on-call switch for immediate work', async () => {
      const id = await create('customer', teamRequest());
      await accept(id, staff.bilal).expect(409);
      await accept(id, staff.ali).expect(200);
    });

    it('respects employee weekly hours for scheduled work', async () => {
      // Chand only works 09:00-17:00 and only does electrical work.
      const late = await api('customer')
        .post('/requests')
        .send(teamRequest({ ...scheduledAt(4, 19), serviceId: electrical.id }))
        .expect(409);
      expect(late.body.message).toBe('No employee is available during this time');
      const day = await create(
        'customer',
        teamRequest({ ...scheduledAt(4, 11), serviceId: electrical.id }),
      );
      await accept(day, staff.chand).expect(200);
    });
  });

  describe('views and privacy', () => {
    let jobId: string;
    beforeAll(async () => {
      jobId = await create('customer', teamRequest(scheduledAt(5, 10)));
      await accept(jobId, staff.bilal).expect(200);
    });

    it('shows customers only the first name', async () => {
      const res = await api('customer').get(`/requests/${jobId}`).expect(200);
      expect(res.body.assignedEmployee).toEqual({ firstName: 'Bilal' });
      expect(res.body.assignedEmployeeId).toBeUndefined();
      expect(JSON.stringify(res.body)).not.toContain('0300-1234567');
    });

    it('shows providers and admins the employee', async () => {
      const res = await team.get(`/requests/${jobId}`).expect(200);
      expect(res.body.assignedEmployee).toEqual({ id: staff.bilal, name: 'Bilal Ahmed' });
      expect(JSON.stringify(res.body)).not.toContain('0300-1234567');
      const admin = await api('admin').get(`/requests/${jobId}`).expect(200);
      expect(admin.body.assignedEmployeeId).toBe(staff.bilal);
    });

    it('filters request lists by employee for providers only', async () => {
      const res = await team.get(`/requests?employeeId=${staff.bilal}`).expect(200);
      expect(res.body.items.length).toBeGreaterThan(0);
      expect(
        res.body.items.every(
          (r: { assignedEmployeeId: string }) => r.assignedEmployeeId === staff.bilal,
        ),
      ).toBe(true);
      await api('customer').get(`/requests?employeeId=${staff.bilal}`).expect(400);
    });

    it('never puts staff phone numbers in public provider results', async () => {
      const res = await api('customer')
        .get(`/providers?serviceId=${ctx.fixtures.service.id}&latitude=33.69&longitude=73.04`)
        .expect(200);
      const listed = res.body.items.find((p: { id: string }) => p.id === teamProfile.id);
      expect(listed).toMatchObject({ businessType: 'TEAM', businessName: 'Fictional Fixers' });
      expect(JSON.stringify(res.body)).not.toContain('0300-1234567');
    });
  });

  describe('reassignment', () => {
    it('moves an accepted job to a free, qualified colleague and audits it', async () => {
      const id = await create('customer', teamRequest(scheduledAt(6, 10)));
      await accept(id, staff.ali).expect(200);
      await team.patch(`/requests/${id}/assignment`).send({ employeeId: staff.chand }).expect(409);
      const res = await team
        .patch(`/requests/${id}/assignment`)
        .send({ employeeId: staff.bilal })
        .expect(200);
      expect(res.body.assignedEmployeeId).toBe(staff.bilal);
      const audit = await ctx.db
        .getRepository(AuditLog)
        .findOneByOrFail({ action: 'REQUEST_EMPLOYEE_REASSIGNED', entityId: id });
      const event = {
        requestId: id,
        type: 'REQUEST_EMPLOYEE_CHANGED',
        userId: ctx.fixtures.users.customer.id,
      };
      expect(await ctx.db.getRepository(Notification).countBy(event)).toBe(1);
      expect(
        await ctx.db.getRepository(EmailOutbox).countBy({
          requestId: id,
          eventType: 'REQUEST_EMPLOYEE_CHANGED',
          recipientEmail: ctx.fixtures.users.customer.email,
        }),
      ).toBe(1);
      // Repeating the same assignment is idempotent and does not send duplicate emails.
      await team.patch(`/requests/${id}/assignment`).send({ employeeId: staff.bilal }).expect(200);
      expect(await ctx.db.getRepository(Notification).countBy(event)).toBe(1);
      expect(audit.details).toMatchObject({
        previousEmployeeId: staff.ali,
        employeeId: staff.bilal,
      });
    });

    it('refuses a colleague who is busy at that time', async () => {
      const slot = scheduledAt(6, 14);
      const mine = await create('customer', teamRequest(slot));
      const theirs = await create('otherCustomer', teamRequest(slot));
      await accept(mine, staff.ali).expect(200);
      await accept(theirs, staff.bilal).expect(200);
      await team
        .patch(`/requests/${mine}/assignment`)
        .send({ employeeId: staff.bilal })
        .expect(409);
    });

    it('is closed once work has started and for customers', async () => {
      const id = await create('customer', teamRequest(scheduledAt(6, 18)));
      await accept(id, staff.ali).expect(200);
      await api('customer')
        .patch(`/requests/${id}/assignment`)
        .send({ employeeId: staff.bilal })
        .expect(403);
      await ctx.db.getRepository(ServiceRequest).update(id, { status: RequestStatus.EN_ROUTE });
      await team.patch(`/requests/${id}/assignment`).send({ employeeId: staff.bilal }).expect(409);
    });
  });

  describe('schedules, leave and deactivation', () => {
    let jobId: string;
    beforeAll(async () => {
      jobId = await create('customer', teamRequest(scheduledAt(8, 20)));
      await accept(jobId, staff.ali).expect(200);
    });

    it('refuses hours that would strand an accepted job', async () => {
      await team.put('/providers/me/availability').send({ slots: DAYTIME }).expect(409);
      await team.put('/providers/me/availability').send({ slots: ALL_WEEK }).expect(200);
      await team
        .put(`/providers/me/employees/${staff.ali}/availability`)
        .send({ slots: DAYTIME })
        .expect(409);
      await team
        .put(`/providers/me/employees/${staff.ali}/availability`)
        .send({ slots: ALL_WEEK })
        .expect(200);
    });

    it('refuses leave that overlaps assigned work or other leave', async () => {
      const path = `/providers/me/employees/${staff.ali}/time-off`;
      await team
        .post(path)
        .send({ startsAt: karachiTime(8, 19), endsAt: karachiTime(8, 22) })
        .expect(409);
      await team
        .post(path)
        .send({ startsAt: karachiTime(9, 2), endsAt: karachiTime(9, 0) })
        .expect(400);
      const leave = await team
        .post(path)
        .send({ startsAt: karachiTime(10, 8), endsAt: karachiTime(10, 18), reason: 'Family event' })
        .expect(201);
      await team
        .post(path)
        .send({ startsAt: karachiTime(10, 12), endsAt: karachiTime(10, 20) })
        .expect(409);

      const during = await create('customer', teamRequest(scheduledAt(10, 10)));
      const res = await accept(during, staff.ali).expect(409);
      expect(res.body.message).toBe('Employee has time off during this time');

      expect((await team.get(path).expect(200)).body.items).toHaveLength(1);
      await team.delete(`${path}/${leave.body.id}`).expect(200);
      await team.delete(`${path}/${leave.body.id}`).expect(404);
      await accept(during, staff.ali).expect(200);
    });

    it('refuses to remove a skill with an active job, or deactivate a busy employee', async () => {
      await team
        .patch(`/providers/me/employees/${staff.ali}`)
        .send({ serviceIds: [electrical.id] })
        .expect(409);
      await team
        .patch(`/providers/me/employees/${staff.ali}`)
        .send({ status: 'INACTIVE' })
        .expect(409);
    });

    it('deactivates an idle employee and switches them off call', async () => {
      const idle = (
        await team
          .post('/providers/me/employees')
          .send({
            name: 'Dawood Idle',
            serviceIds: [ctx.fixtures.service.id],
            workingHours: ALL_WEEK,
          })
          .expect(201)
      ).body.id;
      await team
        .patch(`/providers/me/employees/${idle}`)
        .send({ isAvailableNow: true })
        .expect(200);
      const res = await team
        .patch(`/providers/me/employees/${idle}`)
        .send({ status: ProviderEmployeeStatus.INACTIVE })
        .expect(200);
      expect(res.body).toMatchObject({ status: 'INACTIVE', isAvailableNow: false });
    });
  });

  describe('calendar, active jobs and analytics', () => {
    it('returns jobs in range with explicit timezones and a 62-day cap', async () => {
      const from = karachiTime(2, 0);
      const to = karachiTime(3, 0);
      const res = await team
        .get(`/providers/me/calendar?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
        .expect(200);
      const employees = res.body.items.map(
        (i: { assignedEmployeeId: string }) => i.assignedEmployeeId,
      );
      expect(employees).toEqual(expect.arrayContaining([staff.ali, staff.bilal]));
      expect(res.body.items[0]).toEqual(
        expect.objectContaining({
          serviceName: 'Plumbing',
          recipientName: 'Fictional Grandmother',
        }),
      );
      expect(JSON.stringify(res.body)).not.toContain('0301-1111111');
      await team
        .get('/providers/me/calendar?from=2027-01-01T00:00:00&to=2027-01-02T00:00:00')
        .expect(400);
      await team
        .get(
          `/providers/me/calendar?from=${encodeURIComponent(from)}&to=${encodeURIComponent(karachiTime(70, 0))}`,
        )
        .expect(400);
    });

    it('lists active jobs, optionally per employee', async () => {
      const all = await team.get('/providers/me/active-jobs').expect(200);
      const bilal = await team
        .get(`/providers/me/active-jobs?employeeId=${staff.bilal}`)
        .expect(200);
      expect(bilal.body.items.length).toBeGreaterThan(0);
      expect(bilal.body.items.length).toBeLessThan(all.body.items.length);
    });

    it('reports staff and per-employee workload', async () => {
      const res = await team.get('/provider/analytics').expect(200);
      expect(res.body).toMatchObject({
        businessType: 'TEAM',
        employeeCount: 4,
        activeEmployeeCount: 3,
      });
      const ali = res.body.perEmployee.find(
        (e: { employeeId: string }) => e.employeeId === staff.ali,
      );
      expect(ali.activeJobs).toBeGreaterThan(0);
      expect(res.body.activeJobsCount).toBe(all(res.body.perEmployee));
    });
  });

  describe('offering removal safeguards', () => {
    it('does not leak staff IDs in customer cancellation responses', async () => {
      const id = await create('customer', teamRequest(scheduledAt(12, 10)));
      await accept(id, staff.bilal).expect(200);
      const result = await api('customer')
        .post('/requests/' + id + '/cancel')
        .send({ reason: 'Demo cancellation' })
        .expect(200);
      expect(result.body.assignedEmployeeId).toBeUndefined();
      expect(result.body.assignedEmployee).toBeUndefined();
    });
    it('refuses to remove a service with accepted jobs', async () => {
      const offer = await ctx.db
        .getRepository(ProviderService)
        .findOneByOrFail({ providerId: teamProfile.id, serviceId: ctx.fixtures.service.id });
      await team.delete('/providers/me/services/' + offer.id).expect(409);
    });
    it('cleans only the removed offering skills (including all employees)', async () => {
      const service = await ctx.db
        .getRepository(Service)
        .save({ name: 'Demo Painting', categoryId: ctx.fixtures.service.categoryId });
      const offer = (
        await team
          .post('/providers/me/services')
          .send({ serviceId: service.id, inspectionFee: 10000 })
          .expect(201)
      ).body;
      await team
        .patch('/providers/me/employees/' + staff.chand)
        .send({ serviceIds: [electrical.id, service.id] })
        .expect(200);
      await team.delete('/providers/me/services/' + offer.id).expect(200);
      expect(
        await ctx.db
          .getRepository(EmployeeService)
          .countBy({ employeeId: staff.chand, serviceId: service.id }),
      ).toBe(0);
      expect(
        await ctx.db
          .getRepository(EmployeeService)
          .countBy({ employeeId: staff.chand, serviceId: electrical.id }),
      ).toBe(1);
    });
  });

  describe('twin-city discovery', () => {
    it('uses distance, not city equality, when coordinates are given', async () => {
      const near = await api('customer')
        .get(
          `/providers?serviceId=${ctx.fixtures.service.id}&city=RAWALPINDI&latitude=33.69&longitude=73.04`,
        )
        .expect(200);
      expect(
        near.body.items.some((p: { id: string }) => p.id === ctx.fixtures.providers.provider.id),
      ).toBe(true);
      const cityOnly = await api('customer')
        .get(`/providers?serviceId=${ctx.fixtures.service.id}&city=RAWALPINDI`)
        .expect(200);
      expect(cityOnly.body.items).toHaveLength(0);
    });
  });
});

/** Every active job of a team is assigned, so the per-employee counts add up to the total. */
function all(perEmployee: { activeJobs: number }[]): number {
  return perEmployee.reduce((sum, e) => sum + e.activeJobs, 0);
}
