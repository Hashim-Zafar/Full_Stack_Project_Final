import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { City, ProviderApplicationStatus, ProviderBusinessType } from '../../common/enums';
import { User } from './user.entity';
import { ProviderProfile } from './provider-profile.entity';
import type {
  ApplicationServiceSnapshot,
  ApplicationWorkingHourSnapshot,
} from '../types/provider-application-snapshot';

@Entity('provider_applications')
@Index('uq_provider_applications_pending_email', ['email'], {
  unique: true,
  where: "status = 'PENDING'",
})
@Index('idx_provider_applications_status_created', ['status', 'createdAt'])
@Unique(['approvedUserId'])
@Unique(['approvedProviderId'])
@Check("email = lower(btrim(email)) AND email <> ''")
@Check(
  "business_type IN ('INDEPENDENT','TEAM') AND (business_type <> 'TEAM' OR (business_name IS NOT NULL AND btrim(business_name) <> ''))",
)
@Check("city IN ('ISLAMABAD','RAWALPINDI')")
@Check('experience_years BETWEEN 0 AND 70 AND service_radius_km BETWEEN 0.5 AND 100')
@Check('latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180')
@Check("jsonb_typeof(services) = 'array' AND jsonb_array_length(services) > 0")
@Check("jsonb_typeof(working_hours) = 'array' AND jsonb_array_length(working_hours) > 0")
@Check("status IN ('PENDING','APPROVED','REJECTED')")
@Check(
  "(status = 'PENDING' AND password_hash IS NOT NULL AND reviewed_by_id IS NULL AND reviewed_at IS NULL AND approved_user_id IS NULL AND approved_provider_id IS NULL) OR (status = 'APPROVED' AND password_hash IS NULL AND reviewed_by_id IS NOT NULL AND reviewed_at IS NOT NULL AND approved_user_id IS NOT NULL AND approved_provider_id IS NOT NULL) OR (status = 'REJECTED' AND password_hash IS NULL AND reviewed_by_id IS NOT NULL AND reviewed_at IS NOT NULL AND approved_user_id IS NULL AND approved_provider_id IS NULL AND decision_note IS NOT NULL AND btrim(decision_note) <> '')",
)
export class ProviderApplication extends BaseEntity {
  @Column({ name: 'email', type: 'text' })
  email!: string;

  @Column({ name: 'password_hash', type: 'text', nullable: true, select: false })
  passwordHash!: string | null;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'phone', type: 'text' })
  phone!: string;

  @Column({ name: 'business_type', type: 'varchar' })
  businessType!: ProviderBusinessType;

  @Column({ name: 'business_name', type: 'text', nullable: true })
  businessName!: string | null;

  @Column({ name: 'business_address', type: 'text' })
  businessAddress!: string;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column({ name: 'experience_years', type: 'integer' })
  experienceYears!: number;

  @Column({ name: 'city', type: 'varchar' })
  city!: City;

  @Column({ name: 'latitude', type: 'double precision' })
  latitude!: number;

  @Column({ name: 'longitude', type: 'double precision' })
  longitude!: number;

  @Column({ name: 'service_radius_km', type: 'double precision' })
  serviceRadiusKm!: number;

  @Column({ name: 'services', type: 'jsonb' })
  services!: ApplicationServiceSnapshot[];

  @Column({ name: 'working_hours', type: 'jsonb' })
  workingHours!: ApplicationWorkingHourSnapshot[];

  @Column({ name: 'status', type: 'varchar', default: ProviderApplicationStatus.PENDING })
  status!: ProviderApplicationStatus;

  @Column({ name: 'decision_note', type: 'text', nullable: true })
  decisionNote!: string | null;

  @Column({ name: 'reviewed_by_id', type: 'uuid', nullable: true })
  reviewedById!: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'reviewed_by_id' })
  reviewedBy!: User | null;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt!: Date | null;

  @Column({ name: 'approved_user_id', type: 'uuid', nullable: true })
  approvedUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'approved_user_id' })
  approvedUser!: User | null;

  @Column({ name: 'approved_provider_id', type: 'uuid', nullable: true })
  approvedProviderId!: string | null;

  @ManyToOne(() => ProviderProfile, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'approved_provider_id' })
  approvedProvider!: ProviderProfile | null;
}
