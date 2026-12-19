import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { City } from '../../common/enums';
import { BaseEntity } from './base.entity';
import { User } from './user.entity';

@Entity('family_members')
@Unique(['customerId', 'id'])
@Check("city IN ('ISLAMABAD','RAWALPINDI')")
@Check('latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180')
export class FamilyMember extends BaseEntity {
  @Column({ name: 'customer_id', type: 'uuid' }) customerId!: string;
  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'customer_id' })
  customer!: User;
  @Column({ type: 'text' }) name!: string;
  @Column({ type: 'text' }) relationship!: string;
  @Column({ type: 'text', nullable: true }) phone!: string | null;
  @Column({ type: 'text' }) address!: string;
  @Column({ type: 'varchar' }) city!: City;
  @Column({ type: 'double precision' }) latitude!: number;
  @Column({ type: 'double precision' }) longitude!: number;
  @Column({ name: 'consent_confirmed_at', type: 'timestamptz' }) consentConfirmedAt!: Date;
  @Column({ name: 'archived_at', type: 'timestamptz', nullable: true }) archivedAt!: Date | null;
}
