import { Check, Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ProviderEmployee } from './provider-employee.entity';

@Entity('employee_availability')
@Unique(['employeeId', 'dayOfWeek', 'startTime', 'endTime'])
@Check('day_of_week BETWEEN 0 AND 6 AND start_time < end_time')
export class EmployeeAvailability extends BaseEntity {
  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId!: string;

  @ManyToOne(() => ProviderEmployee, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'employee_id' })
  employee!: ProviderEmployee;

  @Column({ name: 'day_of_week', type: 'integer' })
  dayOfWeek!: number;

  @Column({ name: 'start_time', type: 'time' })
  startTime!: string;

  @Column({ name: 'end_time', type: 'time' })
  endTime!: string;
}
