import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { User } from './user.entity';
import { ProviderProfile } from './provider-profile.entity';

@Entity('favorite_providers')
@Unique(['customerId', 'providerId'])
export class FavoriteProvider extends BaseEntity {
  @Column({ name: 'customer_id', type: 'uuid' }) customerId!: string;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customer_id' })
  customer!: User;
  @Column({ name: 'provider_id', type: 'uuid' }) providerId!: string;
  @ManyToOne(() => ProviderProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'provider_id' })
  provider!: ProviderProfile;
}
