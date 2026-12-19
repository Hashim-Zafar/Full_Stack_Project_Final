import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ProviderProfile } from './provider-profile.entity';

@Entity('provider_availability')
@Check('day_of_week BETWEEN 0 AND 6 AND start_time < end_time')
@Unique(['providerId', 'dayOfWeek', 'startTime', 'endTime'])
export class ProviderAvailability extends BaseEntity {
  @Column({ name: 'provider_id', type: 'uuid' })
  providerId!: string;

  @ManyToOne(() => ProviderProfile, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'provider_id' })
  provider!: ProviderProfile;

  @Column({ name: 'day_of_week', type: 'integer' })
  dayOfWeek!: number;

  @Column({ name: 'start_time', type: 'time' })
  startTime!: string;

  @Column({ name: 'end_time', type: 'time' })
  endTime!: string;
}
