import { RequestStatus } from '../../../common/enums';
import { apiFor, karachiTime, publicGet, requestBody } from './support/workflow-client';
import { createWorkflowTestApp, WorkflowTestContext } from './support/workflow-test-app';

const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeWithDb('service workflow lifecycle (PostgreSQL)', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;

  beforeAll(async () => {
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
  });
  afterAll(async () => ctx?.app.close());

  const status = async (id: string) =>
    (await api('customer').get(`/requests/${id}`).expect(200)).body.status as RequestStatus;
  const move = (id: string, to: RequestStatus) =>
    api('provider').patch(`/requests/${id}/status`).send({ status: to });
  const quote = (
    id: string,
    items: { description: string; quantity: number; unitPrice: number }[],
  ) => api('provider').post(`/requests/${id}/quotations`).send({ items });

  it('runs a family booking from request to settlement, review and analytics', async () => {
    const created = await api('customer')
      .post('/requests')
      .send(requestBody(ctx.fixtures, { addressId: ctx.fixtures.address.id }))
      .expect(201);
    const id: string = created.body.id;
    expect(created.body).toMatchObject({
      status: 'REQUESTED',
      recipientName: 'Fictional Grandmother',
    });

    await api('provider').post(`/requests/${id}/accept`).expect(200);
    await move(id, RequestStatus.EN_ROUTE).expect(200);
    await move(id, RequestStatus.INSPECTING).expect(200);

    // Client-supplied totals are rejected outright; the server computes them.
    await api('provider')
      .post(`/requests/${id}/quotations`)
      .send({ items: [{ description: 'Labour', quantity: 1, unitPrice: 100 }], totalAmount: 1 })
      .expect(400);

    const v1 = await quote(id, [
      { description: 'Replace tap', quantity: 1, unitPrice: 400_000 },
    ]).expect(201);
    expect(v1.body).toMatchObject({ version: 1, totalAmount: 400_000, status: 'PENDING' });
    await quote(id, [{ description: 'Second pending', quantity: 1, unitPrice: 1 }]).expect(409);
    await api('provider').post(`/quotations/${v1.body.id}/approve`).expect(403);
    await api('customer')
      .post(`/quotations/${v1.body.id}/reject`)
      .send({ reason: 'Too costly' })
      .expect(200);
    expect(await status(id)).toBe(RequestStatus.INSPECTING);

    const v2 = await quote(id, [
      { description: 'Tap cartridge', quantity: 2, unitPrice: 75_000 },
      { description: 'Labour', quantity: 1, unitPrice: 50_000 },
    ]).expect(201);
    expect(v2.body).toMatchObject({ version: 2, totalAmount: 200_000 });
    expect(v2.body.items).toHaveLength(2);
    await api('customer').post(`/quotations/${v2.body.id}/approve`).expect(200);
    expect(await status(id)).toBe(RequestStatus.CONFIRMED);

    await move(id, RequestStatus.IN_PROGRESS).expect(200);
    // Revised quotation pauses work and needs fresh approval.
    const v3 = await quote(id, [
      { description: 'Extra pipe section', quantity: 1, unitPrice: 300_000 },
    ]).expect(201);
    expect(await status(id)).toBe(RequestStatus.QUOTATION_PENDING);
    await api('customer').post(`/quotations/${v3.body.id}/approve`).expect(200);
    expect(await status(id)).toBe(RequestStatus.IN_PROGRESS);

    const versions = (await api('customer').get(`/requests/${id}/quotations`).expect(200)).body;
    expect(versions.map((q: { version: number; status: string }) => [q.version, q.status])).toEqual(
      [
        [3, 'APPROVED'],
        [2, 'SUPERSEDED'],
        [1, 'REJECTED'],
      ],
    );

    await move(id, RequestStatus.COMPLETED).expect(200);
    await api('customer').post(`/requests/${id}/payments`).expect(409); // not yet confirmed
    await api('customer').post(`/requests/${id}/confirm-completion`).expect(200);
    await api('customer').post(`/requests/${id}/confirm-completion`).expect(409);

    // Concurrent duplicate submissions must produce one settlement.
    const [first, second] = await Promise.all([
      api('customer').post(`/requests/${id}/payments`),
      api('customer').post(`/requests/${id}/payments`),
    ]);
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(first.body.id).toBe(second.body.id);
    expect(first.body).toMatchObject({
      quotationId: v3.body.id,
      totalAmount: 300_000,
      commissionAmount: 15_000,
      providerEarnings: 285_000,
      status: 'SETTLED',
    });
    const retry = await api('customer').post(`/requests/${id}/payments`).expect(201);
    expect(retry.body.id).toBe(first.body.id);
    expect(await status(id)).toBe(RequestStatus.SETTLED);

    await api('otherCustomer').post(`/requests/${id}/review`).send({ rating: 5 }).expect(404);
    await api('customer')
      .post(`/requests/${id}/review`)
      .send({ rating: 4, comment: 'Quick fix' })
      .expect(201);
    await api('customer').post(`/requests/${id}/review`).send({ rating: 5 }).expect(409);
    const reviews = await publicGet(
      ctx,
      `/providers/${ctx.fixtures.providers.provider.id}/reviews`,
    ).expect(200);
    expect(reviews.body).toMatchObject({ averageRating: 4, reviewCount: 1 });
    expect(reviews.body.items[0]).toEqual(
      expect.objectContaining({ reviewerFirstName: 'Ayesha', comment: 'Quick fix' }),
    );
    expect(JSON.stringify(reviews.body)).not.toContain('Fictional Grandmother');

    const history = (await api('customer').get(`/requests/${id}`).expect(200)).body.history;
    expect(history.map((h: { newStatus: string }) => h.newStatus)).toEqual([
      'REQUESTED',
      'ACCEPTED',
      'EN_ROUTE',
      'INSPECTING',
      'QUOTATION_PENDING',
      'INSPECTING',
      'QUOTATION_PENDING',
      'CONFIRMED',
      'IN_PROGRESS',
      'QUOTATION_PENDING',
      'IN_PROGRESS',
      'COMPLETED',
      'SETTLED',
    ]);

    const providerStats = (await api('provider').get('/provider/analytics').expect(200)).body;
    expect(providerStats.settlements).toEqual({
      settledPayments: 1,
      grossAmount: 300_000,
      commissionAmount: 15_000,
      providerEarnings: 285_000,
    });
    await api('provider').get('/admin/transaction-analytics').expect(403);
    const adminStats = (await api('admin').get('/admin/transaction-analytics').expect(200)).body;
    expect(adminStats.totals).toMatchObject({
      grossAmount: 300_000,
      commissionAmount: 15_000,
      averageTicket: 300_000,
    });
    // Verify marketplace read models reflect workflow writes.
    const profile = await publicGet(ctx, `/providers/${ctx.fixtures.providers.provider.id}`).expect(
      200,
    );
    expect(profile.body).toMatchObject({ rating: 4, reviewCount: 1 });
    const recommendations = await api('customer')
      .get(
        `/recommendations/providers?serviceId=${ctx.fixtures.service.id}&latitude=33.69&longitude=73.04&requestType=IMMEDIATE`,
      )
      .expect(200);
    expect(recommendations.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: ctx.fixtures.providers.provider.id,
          rating: 4,
          reviewCount: 1,
        }),
      ]),
    );
    const dashboard = await api('admin').get('/admin/dashboard').expect(200);
    expect(dashboard.body).toMatchObject({
      totalRequests: 1,
      settledGross: 300_000,
      commission: 15_000,
      providerEarnings: 285_000,
    });
    expect(adminStats.monthly).toHaveLength(1);
    expect(adminStats.topProviders[0]).toMatchObject({
      providerName: 'Plumber Test',
      providerEarnings: 285_000,
    });
  });

  it('keeps the prior approved quotation when a revision is rejected', async () => {
    const id = (await api('customer').post('/requests').send(requestBody(ctx.fixtures)).expect(201))
      .body.id;
    await api('provider').post(`/requests/${id}/accept`).expect(200);
    await move(id, RequestStatus.EN_ROUTE).expect(200);
    await move(id, RequestStatus.INSPECTING).expect(200);
    const v1 = await quote(id, [{ description: 'Fix', quantity: 1, unitPrice: 100_000 }]).expect(
      201,
    );
    await api('customer').post(`/quotations/${v1.body.id}/approve`).expect(200);
    await move(id, RequestStatus.IN_PROGRESS).expect(200);

    const v2 = await quote(id, [
      { description: 'Bigger fix', quantity: 1, unitPrice: 900_000 },
    ]).expect(201);
    await api('customer').post(`/quotations/${v2.body.id}/reject`).expect(200);
    expect(await status(id)).toBe(RequestStatus.QUOTATION_PENDING);

    await move(id, RequestStatus.CONFIRMED).expect(409); // work had already started
    await move(id, RequestStatus.IN_PROGRESS).expect(200);
    const versions = (await api('provider').get(`/requests/${id}/quotations`).expect(200)).body;
    expect(versions.map((q: { status: string }) => q.status)).toEqual(['REJECTED', 'APPROVED']);
  });

  it('stores messages for participants and notifies the other side', async () => {
    // The provider still holds an earlier immediate job, so ask for a later slot.
    const id = (
      await api('customer')
        .post('/requests')
        .send(
          requestBody(ctx.fixtures, { requestType: 'SCHEDULED', scheduledAt: karachiTime(2, 14) }),
        )
        .expect(201)
    ).body.id;
    await api('customer')
      .post(`/requests/${id}/messages`)
      .send({ content: 'Gate code is 1234' })
      .expect(201);
    await api('otherCustomer').post(`/requests/${id}/messages`).send({ content: 'Hi' }).expect(404);
    await api('admin').post(`/requests/${id}/messages`).send({ content: 'Hi' }).expect(403);

    const thread = (await api('provider').get(`/requests/${id}/messages`).expect(200)).body;
    expect(thread).toMatchObject({ total: 1, page: 1, limit: 20 });
    expect(thread.items[0]).toMatchObject({
      content: 'Gate code is 1234',
      senderName: 'Ayesha Test',
    });

    const inbox = (await api('provider').get('/notifications?unreadOnly=true').expect(200)).body;
    const messageNote = inbox.items.find((n: { type: string }) => n.type === 'MESSAGE_RECEIVED');
    expect(messageNote).toBeDefined();
    await api('customer').patch(`/notifications/${messageNote.id}/read`).expect(404);
    const read = await api('provider').patch(`/notifications/${messageNote.id}/read`).expect(200);
    expect(read.body.readAt).not.toBeNull();
  });
});
