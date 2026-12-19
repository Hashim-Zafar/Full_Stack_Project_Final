import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ProviderEmployee } from './provider-employee.entity';

@Entity('employee_time_off')
@Index('idx_employee_time_off_employee_start', ['employeeId', 'startsAt'])
@Check('ends_at > starts_at')
export class EmployeeTimeOff extends BaseEntity {
  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId!: string;

  @ManyToOne(() => ProviderEmployee, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'employee_id' })
  employee!: ProviderEmployee;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt!: Date;

  @Column({ name: 'reason', type: 'text', nullable: true })
  reason!: string | null;
}
