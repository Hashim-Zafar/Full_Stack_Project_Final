import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { DisputeStatus } from '../../common/enums';
import { ServiceRequest } from './service-request.entity';
import { User } from './user.entity';

@Entity('disputes')
@Unique(['requestId'])
@Check("status IN ('OPEN', 'RESOLVED', 'REJECTED')")
export class Dispute extends BaseEntity {
  @Column({ name: 'request_id', type: 'uuid' })
  requestId!: string;

  @ManyToOne(() => ServiceRequest, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'request_id' })
  request!: ServiceRequest;

  @Column({ name: 'raised_by_id', type: 'uuid' })
  raisedById!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'raised_by_id' })
  raisedBy!: User;

  @Column({ name: 'reason', type: 'text' })
  reason!: string;

  @Column({ name: 'resolution', type: 'text', nullable: true })
  resolution!: string | null;

  @Column({ name: 'status', type: 'varchar', default: DisputeStatus.OPEN })
  status!: DisputeStatus;
}
