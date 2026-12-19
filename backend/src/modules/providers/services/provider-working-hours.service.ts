import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource, In, MoreThan } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { RequestType } from '../../../common/enums';
import { fitsWeeklyHours } from '../helpers/weekly-coverage';
import { ProviderAvailability, ServiceRequest } from '../../../database/entities';
import { WorkingHourDto } from '../dto/working-hours.dto';
import { validateWorkingHours } from '../helpers/working-hours';
import { ProviderProfileService } from './provider-profile.service';
import { AuditService } from '../../audit/services/audit.service';

@Injectable()
export class ProviderWorkingHoursService {
  constructor(
    private readonly db: DataSource,
    private readonly profiles: ProviderProfileService,
    private readonly audit: AuditService,
  ) {}
  async list(userId: string) {
    const profile = await this.profiles.getByUser(userId);
    return this.db
      .getRepository(ProviderAvailability)
      .find({ where: { providerId: profile.id }, order: { dayOfWeek: 'ASC', startTime: 'ASC' } });
  }
  async replace(userId: string, slots: WorkingHourDto[]) {
    const ordered = validateWorkingHours(slots);
    return this.db.transaction(async (manager) => {
      const profile = await this.profiles.getByUser(userId, manager, true);
      const accepted = await manager.getRepository(ServiceRequest).findBy({
        providerId: profile.id,
        status: In([...ACTIVE_JOB_STATUSES]),
        requestType: RequestType.SCHEDULED,
        scheduledAt: MoreThan(new Date()),
      });
      if (accepted.some((job) => !fitsWeeklyHours(ordered, job.scheduledAt!, job.durationMinutes)))
        throw new ConflictException('New working hours would leave an accepted job uncovered');
      const repo = manager.getRepository(ProviderAvailability);
      await repo.delete({ providerId: profile.id });
      const saved = await repo.save(ordered.map((slot) => ({ ...slot, providerId: profile.id })));
      await this.audit.record(
        userId,
        'PROVIDER_HOURS_UPDATED',
        'ProviderProfile',
        profile.id,
        { slotCount: saved.length },
        manager,
      );
      return saved;
    });
  }
}
