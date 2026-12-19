import { DataSource } from 'typeorm';
import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';

describe('health readiness', () => {
  it('reports ready when database responds', async () => {
    const controller = new HealthController({
      query: jest.fn().mockResolvedValue([{ one: 1 }]),
    } as unknown as DataSource);
    await expect(controller.health()).resolves.toEqual({ status: 'ok' });
  });
  it('reports unavailable instead of false readiness', async () => {
    const controller = new HealthController({
      query: jest.fn().mockRejectedValue(new Error('offline')),
    } as unknown as DataSource);
    await expect(controller.health()).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
