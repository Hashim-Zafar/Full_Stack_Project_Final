import request from 'supertest';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { Notification, ServiceRequest } from '../../../database/entities';
import { AppointmentReminderService } from '../../requests/services/appointment-reminder.service';
import { apiFor, karachiTime, requestBody } from '../../workflow/tests/support/workflow-client';
import {
  createWorkflowTestApp,
  WorkflowTestContext,
} from '../../workflow/tests/support/workflow-test-app';

const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeWithDb('customer experience (PostgreSQL)', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;
  let familyId: string;
  let bookingId: string;
  const profile = {
    name: 'Demo Parent',
    relationship: 'Mother',
    phone: '03000000000',
    address: 'Demo street F-7',
    city: 'ISLAMABAD',
    latitude: 33.69,
    longitude: 73.04,
    consentConfirmed: true,
  };
  const write = (
    who: keyof WorkflowTestContext['tokens'],
    method: 'put' | 'delete',
    path: string,
  ) => {
    const client = request(ctx.app.getHttpServer());
    return client[method]('/api' + path).set('Authorization', 'Bearer ' + ctx.tokens[who]);
  };
  beforeAll(async () => {
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
  });
  afterAll(async () => ctx?.app.close());

  it('protects family profiles and preserves the original booking recipient', async () => {
    await api('provider').get('/customer/family-members').expect(403);
    await api('customer')
      .post('/customer/family-members')
      .send({ ...profile, consentConfirmed: false })
      .expect(400);
    familyId = (await api('customer').post('/customer/family-members').send(profile).expect(201))
      .body.id;
    expect(
      (await api('otherCustomer').get('/customer/family-members').expect(200)).body.total,
    ).toBe(0);
    await write('otherCustomer', 'put', '/customer/family-members/' + familyId)
      .send(profile)
      .expect(404);
    await api('otherCustomer')
      .post('/requests')
      .send(requestBody(ctx.fixtures, { familyMemberId: familyId }))
      .expect(404);
    const booking = await api('customer')
      .post('/requests')
      .send(requestBody(ctx.fixtures, { familyMemberId: familyId }))
      .expect(201);
    bookingId = booking.body.id;
    expect(booking.body).toMatchObject({ familyMemberId: familyId, recipientName: profile.name });
    await write('customer', 'put', '/customer/family-members/' + familyId)
      .send({ ...profile, name: 'Updated Parent' })
      .expect(200);
    expect(
      (
        await api('customer')
          .get('/requests/' + bookingId)
          .expect(200)
      ).body.recipientName,
    ).toBe(profile.name);
    const draft = (
      await api('customer')
        .get('/customer/rebook/' + bookingId)
        .expect(200)
    ).body;
    expect(draft.draft.recipientName).toBe('Updated Parent');
    expect(draft.draft.scheduledAt).toBeUndefined();
    expect(draft.providerAvailable).toBe(true);
    await api('otherCustomer')
      .get('/customer/rebook/' + bookingId)
      .expect(404);
    await write('customer', 'delete', '/customer/family-members/' + familyId).expect(200);
    expect(
      (
        await api('customer')
          .get('/customer/rebook/' + bookingId)
          .expect(200)
      ).body.recipientNeedsReview,
    ).toBe(true);
    await api('customer')
      .post('/requests')
      .send(requestBody(ctx.fixtures, { familyMemberId: familyId }))
      .expect(404);
    expect(
      (
        await api('customer')
          .get('/requests?familyMemberId=' + familyId)
          .expect(200)
      ).body.total,
    ).toBe(1);
  });

  it('stores favorites idempotently and returns recent providers and dashboard', async () => {
    const id = ctx.fixtures.providers.provider.id;
    const path = '/customer/favorites/' + id;
    await write('customer', 'put', path).expect(200);
    await write('customer', 'put', path).expect(200);
    const result = (await api('customer').get('/customer/favorites').expect(200)).body;
    expect(result.total).toBe(1);
    expect(result.items[0].provider.id).toBe(id);
    expect((await api('otherCustomer').get('/customer/favorites').expect(200)).body.total).toBe(0);
    expect(
      (await api('customer').get('/customer/recent-providers').expect(200)).body.items[0]
        .providerId,
    ).toBe(id);
    expect((await api('customer').get('/customer/dashboard').expect(200)).body).toMatchObject({
      pendingRequests: 1,
      favoriteCount: 1,
      familyCount: 0,
      totalSpent: 0,
    });
    await write('customer', 'delete', path).expect(200);
    await write('customer', 'delete', path).expect(200);
  });

  it('reports settled payments and protects receipts', async () => {
    const id = bookingId;
    const accept = await api('provider')
      .post('/requests/' + id + '/accept')
      .expect(200);
    expect(accept.body.familyMemberId).toBeUndefined();
    const move = (status: string) =>
      api('provider')
        .patch('/requests/' + id + '/status')
        .send({ status })
        .expect(200);
    await move('EN_ROUTE');
    await move('INSPECTING');
    const quote = await api('provider')
      .post('/requests/' + id + '/quotations')
      .send({ items: [{ description: '<script>demo</script>', quantity: 1, unitPrice: 120000 }] })
      .expect(201);
    await api('customer')
      .post('/quotations/' + quote.body.id + '/approve')
      .expect(200);
    await move('IN_PROGRESS');
    await move('COMPLETED');
    await api('customer')
      .post('/requests/' + id + '/confirm-completion')
      .expect(200);
    await api('customer')
      .post('/requests/' + id + '/payments')
      .expect(201);
    const spending = (await api('customer').get('/customer/spending').expect(200)).body;
    expect(spending).toMatchObject({ totalAmount: 120000, bookingCount: 1 });
    expect(spending.byFamily[0]).toMatchObject({ id: familyId, totalAmount: 120000 });
    expect(spending.byCategory[0].totalAmount).toBe(120000);
    expect(spending.monthly[0].totalAmount).toBe(120000);
    expect(
      (await api('customer').get('/customer/payments').expect(200)).body.items[0],
    ).toMatchObject({ requestId: id, totalAmount: 120000 });
    expect(
      (await api('otherCustomer').get('/customer/spending').expect(200)).body.totalAmount,
    ).toBe(0);
    await api('customer')
      .get('/customer/spending?from=2027-01-01T00:00:00Z&to=2026-01-01T00:00:00Z')
      .expect(400);
    await api('otherCustomer')
      .get('/customer/invoices/' + id)
      .expect(404);
    const receipt = await api('customer')
      .get('/customer/invoices/' + id)
      .expect(200);
    const html = receipt.body.toString();
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect((await api('customer').get('/customer/dashboard').expect(200)).body.totalSpent).toBe(
      120000,
    );
  });

  it('creates a single reminder per participant even with concurrent workers', async () => {
    const scheduledAt = karachiTime(2, 11);
    const r = await api('customer')
      .post('/requests')
      .send(requestBody(ctx.fixtures, { requestType: 'SCHEDULED', scheduledAt }))
      .expect(201);
    await api('provider')
      .post('/requests/' + r.body.id + '/accept')
      .expect(200);
    const now = new Date(new Date(scheduledAt).getTime() - 30 * 60000);
    const worker = ctx.app.get(AppointmentReminderService);
    await Promise.all([worker.processNext(now), worker.processNext(now)]);
    expect(await worker.processNext(now)).toBe(false);
    expect(
      await ctx.db
        .getRepository(Notification)
        .countBy({ requestId: r.body.id, type: NotificationType.APPOINTMENT_REMINDER }),
    ).toBe(2);
    expect(
      (await ctx.db.getRepository(ServiceRequest).findOneByOrFail({ id: r.body.id }))
        .reminderSentAt,
    ).not.toBeNull();
  });
});
