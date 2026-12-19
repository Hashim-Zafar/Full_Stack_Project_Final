import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { City } from '../../common/enums';
import { User } from './user.entity';

@Entity('addresses')
@Check('latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180')
@Check("city IN ('ISLAMABAD', 'RAWALPINDI')")
export class Address extends BaseEntity {
  @Column({ name: 'customer_id', type: 'uuid' })
  customerId!: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'customer_id' })
  customer!: User;

  @Column({ name: 'label', type: 'text' })
  label!: string;

  @Column({ name: 'address', type: 'text' })
  address!: string;

  @Column({ name: 'city', type: 'varchar' })
  city!: City;

  @Column({ name: 'latitude', type: 'double precision' })
  latitude!: number;

  @Column({ name: 'longitude', type: 'double precision' })
  longitude!: number;
}
