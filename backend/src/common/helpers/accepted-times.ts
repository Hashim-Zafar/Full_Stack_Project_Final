import { EntityManager, In } from 'typeorm';
import { RequestStatus, RequestType } from '../enums';
import { RequestStatusHistory, ServiceRequest } from '../../database/entities';

export async function immediateAcceptedTimes(manager: EntityManager, jobs: ServiceRequest[]) {
  const ids = jobs.filter((job) => job.requestType === RequestType.IMMEDIATE).map((job) => job.id);
  const times = new Map<string, Date>();
  if (!ids.length) return times;
  const entries = await manager.getRepository(RequestStatusHistory).find({
    where: { requestId: In(ids), newStatus: RequestStatus.ACCEPTED },
    order: { createdAt: 'ASC' },
  });
  for (const entry of entries)
    if (!times.has(entry.requestId)) times.set(entry.requestId, entry.createdAt);
  return times;
}
