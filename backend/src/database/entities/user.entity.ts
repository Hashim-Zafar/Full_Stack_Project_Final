import { Check, Column, Entity, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { AccountStatus, UserRole } from '../../common/enums';

@Entity('users')
@Unique(['email'])
@Check("role IN ('CUSTOMER', 'PROVIDER', 'ADMIN')")
@Check("account_status IN ('ACTIVE', 'SUSPENDED')")
export class User extends BaseEntity {
  @Column({ name: 'email', type: 'text' })
  email!: string;

  @Column({ name: 'password_hash', type: 'text', select: false })
  passwordHash!: string;

  @Column({ name: 'name', type: 'text' })
  name!: string;

  @Column({ name: 'phone', type: 'text', nullable: true })
  phone!: string | null;

  @Column({ name: 'role', type: 'varchar' })
  role!: UserRole;

  @Column({ name: 'account_status', type: 'varchar', default: AccountStatus.ACTIVE })
  accountStatus!: AccountStatus;
}
