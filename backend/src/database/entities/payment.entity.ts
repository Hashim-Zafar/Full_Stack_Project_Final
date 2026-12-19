import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { PaymentStatus } from '../../common/enums';
import { Quotation } from './quotation.entity';
import { ServiceRequest } from './service-request.entity';

@Entity('payments')
@Unique(['requestId'])
@Check(
  'total_amount >= 0 AND commission_amount >= 0 AND provider_earnings >= 0 AND total_amount = commission_amount + provider_earnings',
)
@Check("status IN ('PENDING', 'SETTLED', 'FAILED')")
export class Payment extends BaseEntity {
  @Column({ name: 'request_id', type: 'uuid' })
  requestId!: string;

  @ManyToOne(() => ServiceRequest, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'request_id' })
  request!: ServiceRequest;

  @Column({ name: 'quotation_id', type: 'uuid' })
  quotationId!: string;

  @ManyToOne(() => Quotation, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'quotation_id' })
  quotation!: Quotation;

  @Column({ name: 'total_amount', type: 'integer' })
  totalAmount!: number;

  @Column({ name: 'commission_amount', type: 'integer' })
  commissionAmount!: number;

  @Column({ name: 'provider_earnings', type: 'integer' })
  providerEarnings!: number;

  @Column({ name: 'status', type: 'varchar', default: PaymentStatus.PENDING })
  status!: PaymentStatus;

  @Column({ name: 'settled_at', type: 'timestamptz', nullable: true })
  settledAt!: Date | null;
}
