import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ProviderProfile } from './provider-profile.entity';
import { ServiceRequest } from './service-request.entity';
import { User } from './user.entity';

@Entity('reviews')
@Unique(['requestId'])
@Check('rating BETWEEN 1 AND 5')
export class Review extends BaseEntity {
  @Column({ name: 'request_id', type: 'uuid' })
  requestId!: string;

  @ManyToOne(() => ServiceRequest, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'request_id' })
  request!: ServiceRequest;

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

  @Column({ name: 'rating', type: 'integer' })
  rating!: number;

  @Column({ name: 'comment', type: 'text', nullable: true })
  comment!: string | null;
}
