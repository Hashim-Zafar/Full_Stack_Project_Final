import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { RequestStatus } from '../../common/enums';
import { ServiceRequest } from './service-request.entity';
import { User } from './user.entity';

@Entity('request_status_history')
@Check(
  "previous_status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'EN_ROUTE', 'INSPECTING', 'QUOTATION_PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED', 'CANCELLED', 'EXPIRED', 'DISPUTED')",
)
@Check(
  "new_status IN ('REQUESTED', 'ACCEPTED', 'REJECTED', 'EN_ROUTE', 'INSPECTING', 'QUOTATION_PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SETTLED', 'CANCELLED', 'EXPIRED', 'DISPUTED')",
)
export class RequestStatusHistory extends BaseEntity {
  @Column({ name: 'request_id', type: 'uuid' })
  requestId!: string;

  @ManyToOne(() => ServiceRequest, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'request_id' })
  request!: ServiceRequest;

  @Column({ name: 'changed_by_id', type: 'uuid' })
  changedById!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'changed_by_id' })
  changedBy!: User;

  @Column({ name: 'previous_status', type: 'varchar', nullable: true })
  previousStatus!: RequestStatus | null;

  @Column({ name: 'new_status', type: 'varchar' })
  newStatus!: RequestStatus;

  @Column({ name: 'note', type: 'text', nullable: true })
  note!: string | null;
}
