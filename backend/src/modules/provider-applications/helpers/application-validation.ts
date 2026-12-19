import { BadRequestException, ConflictException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EntityManager, In } from 'typeorm';
import { Service } from '../../../database/entities';
import { DemoDocumentType } from '../../../common/enums';
import { ProviderApplicationDto } from '../dto/provider-application.dto';
import type {
  ApplicationServiceSnapshot,
  ApplicationWorkingHourSnapshot,
} from '../../../database/types/provider-application-snapshot';

export async function parseApplication(data: unknown, files: Express.Multer.File[] = []) {
  if (typeof data !== 'string') throw new BadRequestException('Application data must be JSON');
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    throw new BadRequestException('Invalid application JSON');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    throw new BadRequestException('Invalid application data');
  const dto = plainToInstance(ProviderApplicationDto, parsed);
  const errors = await validate(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
  });
  if (errors.length)
    throw new BadRequestException(
      'Invalid application fields: ' + errors.map((error) => error.property).join(', '),
    );
  if (Buffer.byteLength(dto.password) > 72)
    throw new BadRequestException('Password exceeds 72 bytes');
  if (
    dto.documentTypes.length !== files.length ||
    !dto.documentTypes.includes(DemoDocumentType.DEMO_ID) ||
    new Set(dto.documentTypes).size !== dto.documentTypes.length
  )
    throw new BadRequestException(
      'Submit one fictional demo identity document and optionally a demo certificate/experience document',
    );
  validateSnapshots(dto.services, dto.workingHours);
  return dto;
}
export function validateSnapshots(
  services: ApplicationServiceSnapshot[],
  hours: ApplicationWorkingHourSnapshot[],
) {
  if (
    !services.length ||
    !hours.length ||
    new Set(services.map((s) => s.serviceId)).size !== services.length
  )
    throw new BadRequestException('Choose unique services and working hours');
  for (const s of services)
    if (s.minPrice != null && s.maxPrice != null && s.minPrice > s.maxPrice)
      throw new BadRequestException('Minimum estimate cannot exceed maximum estimate');
  const sorted = [...hours].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
  );
  for (let i = 0; i < sorted.length; i++) {
    const h = sorted[i],
      previous = sorted[i - 1];
    if (
      h.startTime >= h.endTime ||
      (previous?.dayOfWeek === h.dayOfWeek && previous.endTime > h.startTime)
    )
      throw new BadRequestException('Working hours must be same-day and non-overlapping');
  }
}
export async function assertActiveServices(
  manager: EntityManager,
  services: ApplicationServiceSnapshot[],
) {
  const rows = await manager
    .getRepository(Service)
    .find({ where: { id: In(services.map((s) => s.serviceId)) }, relations: { category: true } });
  if (rows.length !== services.length || rows.some((s) => !s.isActive || !s.category.isActive))
    throw new ConflictException('One or more selected services are no longer available');
}
