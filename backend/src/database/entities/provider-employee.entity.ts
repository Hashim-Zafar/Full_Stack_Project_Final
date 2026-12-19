import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ProviderEmployeeStatus } from '../../common/enums';
import { ProviderProfile } from './provider-profile.entity';

@Entity('provider_employees')
@Unique(['providerId', 'id'])
@Index('idx_provider_employees_provider_status', ['providerId', 'status'])
@Check("status IN ('ACTIVE','INACTIVE')")
@Check("status <> 'INACTIVE' OR is_available_now = false")
export class ProviderEmployee extends BaseEntity {
  @Column({ name: 'provider_id', type: 'uuid' })
  providerId!: string;

  @ManyToOne(() => ProviderProfile, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'provider_id' })
  provider!: ProviderProfile;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'phone', type: 'text', nullable: true })
  phone!: string | null;

  @Column({ name: 'status', type: 'varchar', default: ProviderEmployeeStatus.ACTIVE })
  status!: ProviderEmployeeStatus;

  @Column({ name: 'is_available_now', type: 'boolean', default: false })
  isAvailableNow!: boolean;
}
