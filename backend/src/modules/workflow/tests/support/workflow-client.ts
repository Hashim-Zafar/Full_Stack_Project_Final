import request from 'supertest';
import { WorkflowFixtures, ISLAMABAD_POINT } from './workflow-fixtures';
import { WorkflowTestContext } from './workflow-test-app';

type Who = keyof WorkflowFixtures['users'];

/** Small authenticated supertest wrapper: api('customer').post('/requests').send(...) */
export function apiFor(ctx: WorkflowTestContext) {
  return (who: Who) => {
    const server = ctx.app.getHttpServer();
    const auth = { Authorization: `Bearer ${ctx.tokens[who]}` };
    return {
      get: (path: string) => request(server).get(`/api${path}`).set(auth),
      post: (path: string) => request(server).post(`/api${path}`).set(auth),
      patch: (path: string) => request(server).patch(`/api${path}`).set(auth),
    };
  };
}

export function publicGet(ctx: WorkflowTestContext, path: string) {
  return request(ctx.app.getHttpServer()).get(`/api${path}`);
}

/** A future time on a given day at an Asia/Karachi (UTC+5) hour. */
export function karachiTime(daysAhead: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(hour - 5, minute, 0, 0);
  return date.toISOString();
}

export function requestBody(fixtures: WorkflowFixtures, overrides: Record<string, unknown> = {}) {
  return {
    providerId: fixtures.providers.provider.id,
    serviceId: fixtures.service.id,
    recipientName: 'Fictional Grandmother',
    recipientPhone: '0301-1111111',
    serviceAddress: 'House 1, Street 2, F-7, Islamabad',
    city: 'ISLAMABAD',
    ...ISLAMABAD_POINT,
    description: 'Kitchen tap is leaking under the sink',
    requestType: 'IMMEDIATE',
    ...overrides,
  };
}
