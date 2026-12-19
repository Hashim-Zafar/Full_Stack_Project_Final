import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { City, ProviderBusinessType, VerificationStatus } from '../../common/enums';
import { User } from './user.entity';

@Entity('provider_profiles')
@Unique(['userId'])
@Check('experience_years >= 0 AND service_radius_km > 0')
@Check('latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180')
@Check("verification_status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED')")
@Check("city IN ('ISLAMABAD', 'RAWALPINDI')")
@Check(
  "business_type IN ('INDEPENDENT','TEAM') AND (business_type <> 'TEAM' OR (business_name IS NOT NULL AND btrim(business_name) <> ''))",
)
export class ProviderProfile extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'business_type', type: 'varchar', default: ProviderBusinessType.INDEPENDENT })
  businessType!: ProviderBusinessType;

  @Column({ name: 'business_name', type: 'text', nullable: true })
  businessName!: string | null;

  @Column({ name: 'business_address', type: 'text', nullable: true })
  businessAddress!: string | null;

  @Column({ name: 'description', type: 'text', default: '' })
  description!: string;

  @Column({ name: 'experience_years', type: 'integer', default: 0 })
  experienceYears!: number;

  @Column({ name: 'verification_status', type: 'varchar', default: VerificationStatus.PENDING })
  verificationStatus!: VerificationStatus;

  @Column({ name: 'verification_note', type: 'text', nullable: true })
  verificationNote!: string | null;

  @Column({ name: 'city', type: 'varchar', nullable: true })
  city!: City | null;

  @Column({ name: 'latitude', type: 'double precision', nullable: true })
  latitude!: number | null;

  @Column({ name: 'longitude', type: 'double precision', nullable: true })
  longitude!: number | null;

  @Column({ name: 'service_radius_km', type: 'double precision', default: 10 })
  serviceRadiusKm!: number;

  @Column({ name: 'is_online', type: 'boolean', default: false })
  isOnline!: boolean;
}
