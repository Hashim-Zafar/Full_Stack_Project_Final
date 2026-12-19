import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { City, RequestStatus, RequestType } from '../../common/enums';
import { Address } from './address.entity';
import { ProviderProfile } from './provider-profile.entity';
import { Service } from './service.entity';
import { ProviderEmployee } from './provider-employee.entity';
import { User } from './user.entity';

@Entity('service_requests')
@Check('duration_minutes BETWEEN 15 AND 480')
@Check('latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180')
@Check(
  "(request_type = 'SCHEDULED' AND scheduled_at IS NOT NULL) OR (request_type = 'IMMEDIATE' AND scheduled_at IS NULL)",
)
@Check("city IN ('ISLAMABAD', 'RAWALPINDI')")
@Check("request_type IN ('IMMEDIATE', 'SCHEDULED')")
@Check(
  "status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'EN_ROUTE', 'INSPECTING', 'QUOTATION_PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED', 'CANCELLED', 'EXPIRED', 'DISPUTED')",
)
@Index('idx_service_requests_employee_status_schedule', [
  'assignedEmployeeId',
  'status',
  'scheduledAt',
])
export class ServiceRequest extends BaseEntity {
  @Column({ name: 'customer_id', type: 'uuid' })
  customerId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'customer_id' })
  customer!: User;

  @Column({ name: 'provider_id', type: 'uuid' })
  providerId!: string;

  @ManyToOne(() => ProviderProfile, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'provider_id' })
  provider!: ProviderProfile;

  @Column({ name: 'assigned_employee_id', type: 'uuid', nullable: true })
  assignedEmployeeId!: string | null;

  // Migration enforces a composite (provider_id, assigned_employee_id) FK.
  // Use the globally unique employee ID for ORM joins without generating a weaker FK.
  @ManyToOne(() => ProviderEmployee, { nullable: true, createForeignKeyConstraints: false })
  @JoinColumn({ name: 'assigned_employee_id' })
  assignedEmployee!: ProviderEmployee | null;

  @Column({ name: 'service_id', type: 'uuid' })
  serviceId!: string;

  @ManyToOne(() => Service, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'service_id' })
  service!: Service;

  @Column({ name: 'address_id', type: 'uuid', nullable: true })
  addressId!: string | null;

  @ManyToOne(() => Address, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'address_id' })
  address!: Address | null;

  @Column({ name: 'family_member_id', type: 'uuid', nullable: true })
  familyMemberId!: string | null;
  @Column({ name: 'reminder_sent_at', type: 'timestamptz', nullable: true })
  reminderSentAt!: Date | null;

  @Column({ name: 'recipient_name', type: 'text' })
  recipientName!: string;

  @Column({ name: 'recipient_phone', type: 'text', nullable: true })
  recipientPhone!: string | null;

  @Column({ name: 'service_address', type: 'text' })
  serviceAddress!: string;

  @Column({ name: 'city', type: 'varchar' })
  city!: City;

  @Column({ name: 'latitude', type: 'double precision' })
  latitude!: number;

  @Column({ name: 'longitude', type: 'double precision' })
  longitude!: number;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column({ name: 'request_type', type: 'varchar' })
  requestType!: RequestType;

  @Column({ name: 'scheduled_at', type: 'timestamptz', nullable: true })
  scheduledAt!: Date | null;

  @Column({ name: 'duration_minutes', type: 'integer', default: 60 })
  durationMinutes!: number;

  @Column({ name: 'completion_confirmed_at', type: 'timestamptz', nullable: true })
  completionConfirmedAt!: Date | null;

  @Column({ name: 'status', type: 'varchar', default: RequestStatus.REQUESTED })
  status!: RequestStatus;
}
