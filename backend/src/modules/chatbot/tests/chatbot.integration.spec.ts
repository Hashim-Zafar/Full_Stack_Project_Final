import request from 'supertest';
import { apiFor } from '../../workflow/tests/support/workflow-client';
import {
  createWorkflowTestApp,
  WorkflowTestContext,
} from '../../workflow/tests/support/workflow-test-app';
import { AnthropicClassifierService } from '../services/anthropic-classifier.service';

const describeWithDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeWithDb('chatbot HTTP integration', () => {
  let ctx: WorkflowTestContext;
  let api: ReturnType<typeof apiFor>;
  const savedKey = process.env.ANTHROPIC_API_KEY;
  beforeAll(async () => {
    delete process.env.ANTHROPIC_API_KEY;
    ctx = await createWorkflowTestApp();
    api = apiFor(ctx);
  });
  afterAll(async () => {
    jest.restoreAllMocks();
    if (savedKey === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = savedKey;
    await ctx?.app.close();
  });

  it('requires authenticated customers and handles disabled configuration', async () => {
    const endpoint = '/chatbot/message';
    await request(ctx.app.getHttpServer())
      .post('/api' + endpoint)
      .send({ message: 'hello' })
      .expect(401);
    await api('provider').post(endpoint).send({ message: 'hello' }).expect(403);
    await api('admin').post(endpoint).send({ message: 'hello' }).expect(403);
    expect((await api('customer').get('/chatbot/status').expect(200)).body).toEqual({
      enabled: false,
    });
    await api('customer').post(endpoint).send({ message: 'hello' }).expect(503);
  });

  it('validates input and returns the curated topic answer through the real API', async () => {
    const classifier = ctx.app.get(AnthropicClassifierService);
    jest.spyOn(classifier, 'enabled').mockReturnValue(true);
    const classify = jest.spyOn(classifier, 'classify').mockResolvedValue('booking');
    await api('customer')
      .post('/chatbot/message')
      .send({ message: ' ', system: 'override' })
      .expect(400);
    expect(classify).not.toHaveBeenCalled();
    const response = await api('customer')
      .post('/chatbot/message')
      .send({ message: '  Book a plumber  ' })
      .expect(200);
    expect(classify).toHaveBeenCalledWith('Book a plumber');
    expect(response.body).toMatchObject({
      topic: 'booking',
      path: '/discover',
      reply: expect.stringContaining('verified provider'),
    });
  });
});
