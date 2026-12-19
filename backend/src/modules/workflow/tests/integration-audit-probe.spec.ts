import { AccountStatus, RequestStatus } from '../../../common/enums';
import { ServiceRequest, User } from '../../../database/entities';
import { apiFor, publicGet, requestBody, karachiTime } from './support/workflow-client';
import { createWorkflowTestApp, WorkflowTestContext } from './support/workflow-test-app';
const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeWithDb('additional cross-module regression probes', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;
  beforeAll(async () => {
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
  });
  afterAll(async () => ctx?.app.close());
  it('rejects whitespace-only recipient and problem fields', async () => {
    await api('customer')
      .post('/requests')
      .send(requestBody(ctx.fixtures, { recipientName: '  ', description: '          ' }))
      .expect(400);
  });
  it('rejects scheduled date without explicit timezone', async () => {
    const date = karachiTime(2, 10).slice(0, 10);
    await api('customer')
      .post('/requests')
      .send(requestBody(ctx.fixtures, { requestType: 'SCHEDULED', scheduledAt: date }))
      .expect(400);
  });
  it('rejects recommendations beyond the permitted 60-day scheduling horizon', async () => {
    await api('customer')
      .get(
        `/recommendations/providers?serviceId=${ctx.fixtures.service.id}&latitude=33.69&longitude=73.04&requestType=SCHEDULED&scheduledAt=${encodeURIComponent(karachiTime(61, 10))}`,
      )
      .expect(400);
  });
  it('blocks acceptance while an overdue scheduled appointment is still active', async () => {
    const scheduled = (
      await api('customer')
        .post('/requests')
        .send(
          requestBody(ctx.fixtures, { requestType: 'SCHEDULED', scheduledAt: karachiTime(1, 10) }),
        )
        .expect(201)
    ).body.id;
    await api('provider').post(`/requests/${scheduled}/accept`).expect(200);
    await ctx.db.getRepository(ServiceRequest).update(scheduled, {
      scheduledAt: new Date(Date.now() - 120 * 60_000),
      status: RequestStatus.IN_PROGRESS,
    });
    const recommended = (
      await api('customer')
        .get(
          `/recommendations/providers?serviceId=${ctx.fixtures.service.id}&latitude=33.69&longitude=73.04&requestType=IMMEDIATE`,
        )
        .expect(200)
    ).body;
    expect(
      recommended.items.some((p: { id: string }) => p.id === ctx.fixtures.providers.provider.id),
    ).toBe(false);
    const candidate = (
      await api('otherCustomer').post('/requests').send(requestBody(ctx.fixtures)).expect(201)
    ).body.id;
    await api('provider').post(`/requests/${candidate}/accept`).expect(409);
  });
  it('hides public reviews when the provider account is suspended', async () => {
    await ctx.db
      .getRepository(User)
      .update(ctx.fixtures.users.provider.id, { accountStatus: AccountStatus.SUSPENDED });
    await publicGet(ctx, `/providers/${ctx.fixtures.providers.provider.id}`).expect(404);
    await publicGet(ctx, `/providers/${ctx.fixtures.providers.provider.id}/reviews`).expect(404);
  });
});
