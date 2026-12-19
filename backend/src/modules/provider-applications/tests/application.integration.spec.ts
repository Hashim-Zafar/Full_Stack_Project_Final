import request from 'supertest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  EmailOutbox,
  ProviderApplication,
  ProviderProfile,
  ProviderAvailability,
  ProviderService,
  User,
  ProviderDocument,
} from '../../../database/entities';
import { EmailOutboxStatus } from '../../../common/enums';
import {
  createWorkflowTestApp,
  WorkflowTestContext,
} from '../../workflow/tests/support/workflow-test-app';
import { apiFor, requestBody } from '../../workflow/tests/support/workflow-client';
import { EmailOutboxService } from '../../email/services/email-outbox.service';
import { EmailWorker } from '../../email/services/email-worker.service';
import { ResendTransport } from '../../email/services/resend-transport.service';

const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
describeWithDb('platform applications and email (PostgreSQL)', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;
  let root: string;
  let applicationId: string;
  const password = 'Demo-pass-1234';
  const email = 'new-provider@test.example';
  const pdf = Buffer.from('%PDF-1.4\nFictional demonstration document');
  const oldEnv = { ...process.env };
  beforeAll(async () => {
    root = mkdtempSync(join(tmpdir(), 'applications-test-'));
    process.env.UPLOAD_ROOT = root;
    process.env.EMAIL_ENABLED = 'false';
    process.env.PLATFORM_ADMIN_EMAIL = 'manager@test.example';
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
  });
  afterAll(async () => {
    await ctx?.app.close();
    if (root) rmSync(root, { recursive: true, force: true });
    for (const key of ['UPLOAD_ROOT', 'EMAIL_ENABLED', 'PLATFORM_ADMIN_EMAIL']) {
      if (oldEnv[key] === undefined) delete process.env[key];
      else process.env[key] = oldEnv[key];
    }
  });
  function submit(overrides: Record<string, unknown> = {}, file = pdf) {
    return request(ctx.app.getHttpServer())
      .post('/api/provider-applications')
      .field(
        'data',
        JSON.stringify({
          email,
          password,
          name: 'Demo Provider',
          phone: '0300-0000000',
          businessType: 'TEAM',
          businessName: 'Demo Repairs',
          businessAddress: 'Demo F-7',
          description: 'Fictional demo household service',
          experienceYears: 3,
          city: 'ISLAMABAD',
          latitude: 33.69,
          longitude: 73.04,
          serviceRadiusKm: 15,
          services: [{ serviceId: ctx.fixtures.service.id, inspectionFee: 50000 }],
          workingHours: [{ dayOfWeek: 1, startTime: '08:00', endTime: '17:00' }],
          documentTypes: ['DEMO_ID'],
          ...overrides,
        }),
      )
      .attach('files', file, { filename: 'demo.pdf', contentType: 'application/pdf' });
  }
  const login = (address = email) =>
    request(ctx.app.getHttpServer()).post('/api/auth/login').send({ email: address, password });
  const applications = '/admin/provider-applications';
  it('rejects invalid uploads, invalid hours and direct provider signup', async () => {
    await submit({}, Buffer.from('not a PDF')).expect(400);
    await submit({ workingHours: [{ dayOfWeek: 1, startTime: '17:00', endTime: '08:00' }] }).expect(
      400,
    );
    await request(ctx.app.getHttpServer())
      .post('/api/auth/register')
      .send({ email, password, name: 'Demo Provider', phone: '0300-0000000', role: 'PROVIDER' })
      .expect(400);
  });
  it('requires approval before an account exists and prevents duplicates', async () => {
    const result = await submit().expect(201);
    applicationId = result.body.id;
    expect(result.body.status).toBe('PENDING');
    expect(await ctx.db.getRepository(User).existsBy({ email })).toBe(false);
    await login().expect(401);
    await submit().expect(409);
    await api('customer').get(applications).expect(403);
    const detail = await api('admin')
      .get(applications + '/' + applicationId)
      .expect(200);
    expect(detail.body.passwordHash).toBeUndefined();
    expect(detail.body.documents[0].filePath).toBeUndefined();
    const url =
      applications +
      '/' +
      applicationId +
      '/documents/' +
      detail.body.documents[0].id +
      '/download';
    await api('customer').get(url).expect(403);
    await api('admin').get(url).expect(200);
    expect(
      await ctx.db
        .getRepository(EmailOutbox)
        .countBy({ applicationId, status: EmailOutboxStatus.SKIPPED }),
    ).toBe(2);
  });
  it('atomically approves applicant, copies settings and clears stored application credentials', async () => {
    const result = await api('admin')
      .patch(applications + '/' + applicationId + '/decision')
      .send({ status: 'APPROVED' })
      .expect(200);
    const providerId = result.body.approvedProviderId;
    const profile = await ctx.db.getRepository(ProviderProfile).findOneByOrFail({ id: providerId });
    expect(profile.verificationStatus).toBe('APPROVED');
    expect(profile.isOnline).toBe(false);
    expect(await ctx.db.getRepository(ProviderAvailability).countBy({ providerId })).toBe(1);
    expect(await ctx.db.getRepository(ProviderService).countBy({ providerId })).toBe(1);
    expect(await ctx.db.getRepository(ProviderDocument).countBy({ providerId })).toBe(1);
    const app = await ctx.db
      .getRepository(ProviderApplication)
      .createQueryBuilder('a')
      .addSelect('a.passwordHash')
      .where('a.id = :id', { id: applicationId })
      .getOneOrFail();
    expect(app.passwordHash).toBeNull();
    await login().expect(201);
    await api('admin')
      .patch(applications + '/' + applicationId + '/decision')
      .send({ status: 'APPROVED' })
      .expect(409);
    expect(
      await ctx.db
        .getRepository(EmailOutbox)
        .countBy({ applicationId, eventType: 'APPLICATION_APPROVED' }),
    ).toBe(1);
  });
  it('requires rejection reason and permits resubmission', async () => {
    const address = 'rejected@test.example';
    const id = (await submit({ email: address }).expect(201)).body.id;
    await api('admin')
      .patch(applications + '/' + id + '/decision')
      .send({ status: 'REJECTED' })
      .expect(400);
    await api('admin')
      .patch(applications + '/' + id + '/decision')
      .send({ status: 'REJECTED', note: 'Demo document incomplete' })
      .expect(200);
    await login(address).expect(401);
    await submit({ email: address }).expect(201);
  });
  it('serializes concurrent decisions and prevents customer registration with pending email', async () => {
    const address = 'concurrent@test.example';
    const id = (await submit({ email: address }).expect(201)).body.id;
    const registration = () =>
      request(ctx.app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: address, password, name: 'Demo Applicant', role: 'CUSTOMER' });
    const decision = () =>
      api('admin')
        .patch(applications + '/' + id + '/decision')
        .send({ status: 'APPROVED' });
    const [customer, first, second] = await Promise.all([registration(), decision(), decision()]);
    expect(customer.status).toBe(409);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(await ctx.db.getRepository(User).countBy({ email: address })).toBe(1);
    expect(
      await ctx.db
        .getRepository(EmailOutbox)
        .countBy({ applicationId: id, eventType: 'APPLICATION_APPROVED' }),
    ).toBe(1);
  });
  it('queues booking notifications for provider and manager, without sending demo email', async () => {
    const id = (await api('customer').post('/requests').send(requestBody(ctx.fixtures)).expect(201))
      .body.id;
    const rows = await ctx.db.getRepository(EmailOutbox).findBy({ requestId: id });
    expect(rows.map((r) => r.recipientEmail)).toEqual(
      expect.arrayContaining([ctx.fixtures.users.provider.email, 'manager@test.example']),
    );
    expect(rows.every((r) => r.status === EmailOutboxStatus.SKIPPED)).toBe(true);
    await api('customer').get('/admin/email-logs').expect(403);
    await api('admin').get('/admin/email-logs').expect(200);
  });
  it('rolls back outbox entries when business transactions fail', async () => {
    const outbox = ctx.app.get(EmailOutboxService);
    await expect(
      ctx.db.transaction(async (manager) => {
        await outbox.enqueue(manager, {
          eventType: 'REQUEST_CREATED',
          eventKey: 'rollback-proof',
          recipientEmail: email,
        });
        throw new Error('rollback');
      }),
    ).rejects.toThrow('rollback');
    expect(await ctx.db.getRepository(EmailOutbox).existsBy({ eventKey: 'rollback-proof' })).toBe(
      false,
    );
  });
  it('claims once, deduplicates and retries using a fake transport only', async () => {
    process.env.EMAIL_ENABLED = 'true';
    try {
      const outbox = ctx.app.get(EmailOutboxService);
      const event = {
        eventType: 'REQUEST_CREATED',
        eventKey: 'worker-proof',
        recipientEmail: 'integration@demo.example.org',
      };
      await ctx.db.transaction(async (manager) => {
        await outbox.enqueue(manager, [event, event]);
      });
      const transport = {
        send: jest
          .fn()
          .mockRejectedValueOnce(new Error('temporary'))
          .mockResolvedValueOnce('mock-id'),
      };
      const worker = new EmailWorker(ctx.db, transport as unknown as ResendTransport);
      const now = new Date(Date.now() + 1000);
      await Promise.all([worker.processNext(now), worker.processNext(now)]);
      const repo = ctx.db.getRepository(EmailOutbox);
      const failed = await repo.findOneByOrFail({ eventKey: event.eventKey });
      expect(failed.status).toBe('PENDING');
      expect(failed.attemptCount).toBe(1);
      expect(transport.send).toHaveBeenCalledTimes(1);
      await worker.processNext(new Date(now.getTime() + 31000));
      const sent = await repo.findOneByOrFail({ eventKey: event.eventKey });
      expect(sent.status).toBe('SENT');
      expect(sent.resendMessageId).toBe('mock-id');
      expect(sent.attemptCount).toBe(2);
      expect(transport.send.mock.calls[0][0].idempotencyKey).toBe(
        transport.send.mock.calls[1][0].idempotencyKey,
      );
      expect(await repo.countBy({ eventKey: event.eventKey })).toBe(1);
    } finally {
      process.env.EMAIL_ENABLED = 'false';
    }
  });
  it('records terminal delivery failure and permits admin retry', async () => {
    process.env.EMAIL_ENABLED = 'true';
    try {
      const outbox = ctx.app.get(EmailOutboxService);
      const eventKey = 'terminal-proof';
      await ctx.db.transaction((manager) =>
        outbox.enqueue(manager, {
          eventType: 'REQUEST_CREATED',
          eventKey,
          recipientEmail: 'integration@demo.example.org',
        }),
      );
      const transport = {
        send: jest.fn().mockRejectedValue(new Error('secret transport details')),
      };
      const worker = new EmailWorker(ctx.db, transport as unknown as ResendTransport);
      const now = Date.now() + 1000;
      for (let i = 0; i < 5; i++) await worker.processNext(new Date(now + i * 600000));
      const row = await ctx.db.getRepository(EmailOutbox).findOneByOrFail({ eventKey });
      expect(row.status).toBe('FAILED');
      expect(row.attemptCount).toBe(5);
      expect(row.lastError).toBe('Email transport failed');
      await api('customer')
        .post('/admin/email-logs/' + row.id + '/retry')
        .expect(403);
      await api('admin')
        .post('/admin/email-logs/' + row.id + '/retry')
        .expect(201);
      expect((await ctx.db.getRepository(EmailOutbox).findOneByOrFail({ eventKey })).status).toBe(
        'PENDING',
      );
    } finally {
      process.env.EMAIL_ENABLED = 'false';
    }
  });
});
