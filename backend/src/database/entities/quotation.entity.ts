import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { QuotationStatus } from '../../common/enums';
import { ServiceRequest } from './service-request.entity';

@Entity('quotations')
@Unique(['requestId', 'version'])
@Check('version > 0 AND total_amount >= 0')
@Check("status IN ('PENDING', 'APPROVED', 'REJECTED', 'SUPERSEDED')")
export class Quotation extends BaseEntity {
  @Column({ name: 'request_id', type: 'uuid' })
  requestId!: string;

  @ManyToOne(() => ServiceRequest, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'request_id' })
  request!: ServiceRequest;

  @Column({ name: 'version', type: 'integer' })
  version!: number;

  @Column({ name: 'status', type: 'varchar', default: QuotationStatus.PENDING })
  status!: QuotationStatus;

  @Column({ name: 'total_amount', type: 'integer' })
  totalAmount!: number;

  @Column({ name: 'note', type: 'text', nullable: true })
  note!: string | null;
}
