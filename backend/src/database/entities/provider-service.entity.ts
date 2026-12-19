import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ProviderProfile } from './provider-profile.entity';
import { Service } from './service.entity';

@Entity('provider_services')
@Unique(['providerId', 'serviceId'])
@Check(
  'inspection_fee >= 0 AND min_price >= 0 AND max_price >= 0 AND (min_price IS NULL OR max_price IS NULL OR min_price <= max_price)',
)
export class ProviderService extends BaseEntity {
  @Column({ name: 'provider_id', type: 'uuid' })
  providerId!: string;

  @ManyToOne(() => ProviderProfile, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'provider_id' })
  provider!: ProviderProfile;

  @Column({ name: 'service_id', type: 'uuid' })
  serviceId!: string;

  @ManyToOne(() => Service, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'service_id' })
  service!: Service;

  @Column({ name: 'inspection_fee', type: 'integer', default: 0 })
  inspectionFee!: number;

  @Column({ name: 'min_price', type: 'integer', nullable: true })
  minPrice!: number | null;

  @Column({ name: 'max_price', type: 'integer', nullable: true })
  maxPrice!: number | null;
}
