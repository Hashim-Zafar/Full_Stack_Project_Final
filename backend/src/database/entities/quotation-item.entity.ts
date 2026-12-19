import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { Quotation } from './quotation.entity';

@Entity('quotation_items')
@Check('quantity > 0 AND unit_price >= 0')
export class QuotationItem extends BaseEntity {
  @Column({ name: 'quotation_id', type: 'uuid' })
  quotationId!: string;

  @ManyToOne(() => Quotation, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'quotation_id' })
  quotation!: Quotation;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column({ name: 'quantity', type: 'integer' })
  quantity!: number;

  @Column({ name: 'unit_price', type: 'integer' })
  unitPrice!: number;
}
