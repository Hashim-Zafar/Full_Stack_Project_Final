import { RequestStatus } from '../../../common/enums';
import { ServiceRequest } from '../../../database/entities';
import { apiFor, karachiTime, requestBody } from './support/workflow-client';
import { createWorkflowTestApp, WorkflowTestContext } from './support/workflow-test-app';

const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

describeWithDb('service workflow guards (PostgreSQL)', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;

  beforeAll(async () => {
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
  });
  afterAll(async () => ctx?.app.close());

  const create = async (
    who: 'customer' | 'otherCustomer',
    overrides: Record<string, unknown> = {},
  ) =>
    (await api(who).post('/requests').send(requestBody(ctx.fixtures, overrides)).expect(201)).body
      .id as string;
  const busy = () => ({ providerId: ctx.fixtures.providers.busyProvider.id });

  describe('double booking', () => {
    it('accepts only one of several concurrent immediate jobs for the same provider', async () => {
      const ids: string[] = [];
      for (let i = 0; i < 8; i++)
        ids.push(await create(i % 2 ? 'otherCustomer' : 'customer', busy()));
      const results = await Promise.all(
        ids.map((id) => api('busyProvider').post(`/requests/${id}/accept`)),
      );
      expect(results.filter((r) => r.status === 200)).toHaveLength(1);
      expect(results.filter((r) => r.status === 409)).toHaveLength(7);
    });

    it('rejects scheduled jobs that overlap the running immediate job', async () => {
      // Keep the candidate inside a single Pakistan-local working-day slot, even near midnight.
      // It still overlaps the immediate job's 60-minute reservation.
      const candidate = new Date(Date.now() + 20 * 60_000 + 5 * 3600_000);
      if (candidate.getUTCHours() * 60 + candidate.getUTCMinutes() + 15 >= 23 * 60 + 59)
        candidate.setUTCHours(24, 0, 0, 0);
      const start = new Date(candidate.getTime() - 5 * 3600_000).toISOString();
      // V2: the overlap is caught when the request is created (same rule as acceptance).
      const res = await api('customer')
        .post('/requests')
        .send(
          requestBody(ctx.fixtures, {
            ...busy(),
            requestType: 'SCHEDULED',
            scheduledAt: start,
            durationMinutes: 15,
          }),
        )
        .expect(409);
      expect(res.body.message).toContain('booking during this time');
    });

    it('uses half-open [start, end) windows for scheduled jobs', async () => {
      const at = (h: number, m = 0) => ({
        ...busy(),
        requestType: 'SCHEDULED',
        scheduledAt: karachiTime(3, h, m),
      });
      const first = await create('customer', at(10));
      const overlapping = await create('otherCustomer', at(10, 30));
      const backToBack = await create('otherCustomer', at(11));
      await api('busyProvider').post(`/requests/${first}/accept`).expect(200);
      await api('busyProvider').post(`/requests/${overlapping}/accept`).expect(409);
      await api('busyProvider').post(`/requests/${backToBack}/accept`).expect(200);
    });
  });

  describe('validation and eligibility', () => {
    it('rejects bad schedules, unapproved providers, foreign addresses and distant jobs', async () => {
      const post = (who: 'customer' | 'otherCustomer', overrides: Record<string, unknown>) =>
        api(who).post('/requests').send(requestBody(ctx.fixtures, overrides));
      await post('customer', {
        requestType: 'SCHEDULED',
        scheduledAt: new Date(Date.now() - 60_000).toISOString(),
      }).expect(400);
      await post('customer', { requestType: 'SCHEDULED' }).expect(400);
      await post('customer', { scheduledAt: karachiTime(1, 10) }).expect(400);
      await post('customer', { durationMinutes: 600 }).expect(400);
      await post('customer', { providerId: ctx.fixtures.providers.pendingProvider.id }).expect(409);
      await post('otherCustomer', { addressId: ctx.fixtures.address.id }).expect(404);
      await post('customer', { latitude: 33.0, longitude: 73.0 }).expect(422);
      await api('provider').post('/requests').send(requestBody(ctx.fixtures)).expect(403);
    });

    it('expires an immediate request the provider did not answer in time', async () => {
      const id = await create('customer');
      await ctx.db
        .getRepository(ServiceRequest)
        .update(id, { createdAt: new Date(Date.now() - 31 * 60_000) });
      await api('provider').post(`/requests/${id}/accept`).expect(409);
      expect((await api('customer').get(`/requests/${id}`).expect(200)).body.status).toBe(
        'EXPIRED',
      );
    });
  });

  describe('ownership and roles', () => {
    it('hides requests from non-participants and blocks wrong roles', async () => {
      const id = await create('customer');
      await api('otherCustomer').get(`/requests/${id}`).expect(404);
      await api('busyProvider').get(`/requests/${id}`).expect(404);
      await api('busyProvider').post(`/requests/${id}/accept`).expect(404);
      await api('customer').post(`/requests/${id}/accept`).expect(403);
      await api('customer')
        .patch(`/requests/${id}/status`)
        .send({ status: 'ACCEPTED' })
        .expect(403);
      await api('admin').get(`/requests/${id}`).expect(200);

      const mine = (await api('otherCustomer').get('/requests?limit=100').expect(200)).body;
      expect(
        mine.items.every(
          (r: { customer: { id: string } }) =>
            r.customer.id === ctx.fixtures.users.otherCustomer.id,
        ),
      ).toBe(true);
      await api('customer').get('/requests?limit=101').expect(400);
      await api('provider')
        .post(`/requests/${id}/reject`)
        .send({ reason: 'Fully booked' })
        .expect(200);
    });
  });

  describe('cancellation and disputes', () => {
    const toInProgress = async () => {
      const id = await create('customer');
      await api('provider').post(`/requests/${id}/accept`).expect(200);
      for (const status of ['EN_ROUTE', 'INSPECTING'])
        await api('provider').patch(`/requests/${id}/status`).send({ status }).expect(200);
      const quote = await api('provider')
        .post(`/requests/${id}/quotations`)
        .send({ items: [{ description: 'Repair', quantity: 1, unitPrice: 120_000 }] })
        .expect(201);
      await api('customer').post(`/quotations/${quote.body.id}/approve`).expect(200);
      await api('provider')
        .patch(`/requests/${id}/status`)
        .send({ status: 'IN_PROGRESS' })
        .expect(200);
      return id;
    };

    it('allows cancellation before work but not after it starts', async () => {
      const early = await create('customer');
      await api('provider').post(`/requests/${early}/cancel`).expect(409); // providers reject instead
      await api('provider').post(`/requests/${early}/accept`).expect(200);
      await api('customer')
        .post(`/requests/${early}/cancel`)
        .send({ reason: 'Fixed it myself' })
        .expect(200);
      await api('customer').post(`/requests/${early}/dispute`).expect(404);
      await api('customer')
        .post(`/requests/${early}/disputes`)
        .send({ reason: 'Not applicable here' })
        .expect(409);

      const started = await toInProgress();
      await api('customer').post(`/requests/${started}/cancel`).expect(409);
      await api('customer')
        .post(`/requests/${started}/disputes`)
        .send({ reason: 'Provider left the job half finished' })
        .expect(201);
    });

    it('lets one participant dispute once and only admins decide', async () => {
      const id = await toInProgress();
      const dispute = await api('provider')
        .post(`/requests/${id}/disputes`)
        .send({ reason: 'Customer refuses access to finish work' })
        .expect(201);
      await api('customer')
        .post(`/requests/${id}/disputes`)
        .send({ reason: 'Second dispute attempt' })
        .expect(409);
      expect((await api('customer').get(`/requests/${id}`).expect(200)).body.status).toBe(
        RequestStatus.DISPUTED,
      );
      expect((await api('customer').get(`/requests/${id}/disputes`).expect(200)).body).toHaveLength(
        1,
      );

      const decision = { status: 'RESOLVED', resolution: 'Both parties agreed to finish tomorrow' };
      await api('customer').patch(`/admin/disputes/${dispute.body.id}`).send(decision).expect(403);
      await api('admin')
        .patch(`/admin/disputes/${dispute.body.id}`)
        .send({ ...decision, status: 'OPEN' })
        .expect(400);
      const resolved = await api('admin')
        .patch(`/admin/disputes/${dispute.body.id}`)
        .send(decision)
        .expect(200);
      expect(resolved.body).toMatchObject(decision);
      await api('admin').patch(`/admin/disputes/${dispute.body.id}`).send(decision).expect(409);
      const open = (await api('admin').get('/admin/disputes?status=OPEN').expect(200)).body;
      expect(open.items.some((d: { id: string }) => d.id === dispute.body.id)).toBe(false);
      await api('customer').post(`/requests/${id}/payments`).expect(409);
    });
  });

  describe('attachments', () => {
    it('stores validated files privately and streams them to participants only', async () => {
      const id = await create('customer');
      const upload = (
        who: 'customer' | 'provider' | 'otherCustomer',
        type: string,
        file: Buffer,
        mime: string,
      ) =>
        api(who)
          .post(`/requests/${id}/attachments`)
          .field('attachmentType', type)
          .attach('file', file, { filename: 'photo.png', contentType: mime });

      const saved = await upload('customer', 'PROBLEM', PNG, 'image/png').expect(201);
      expect(saved.body).not.toHaveProperty('filePath');
      await upload('customer', 'PROBLEM', Buffer.from('not really an image'), 'image/png').expect(
        400,
      );
      await upload(
        'customer',
        'PROBLEM',
        Buffer.from('MZ binary'),
        'application/x-msdownload',
      ).expect(400);
      await upload('customer', 'AFTER', PNG, 'image/png').expect(403);
      await upload('otherCustomer', 'PROBLEM', PNG, 'image/png').expect(404);
      await upload('provider', 'BEFORE', PNG, 'image/png').expect(201);

      const list = (await api('provider').get(`/requests/${id}/attachments`).expect(200)).body;
      expect(list).toHaveLength(2);
      const file = await api('provider')
        .get(`/requests/${id}/attachments/${saved.body.id}/file`)
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        })
        .expect(200);
      expect(file.headers['content-type']).toBe('image/png');
      expect(Buffer.compare(file.body as Buffer, PNG)).toBe(0);
      await api('otherCustomer')
        .get(`/requests/${id}/attachments/${saved.body.id}/file`)
        .expect(404);
    });
  });
});
