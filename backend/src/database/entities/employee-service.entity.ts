import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { ProviderEmployee } from './provider-employee.entity';
import { Service } from './service.entity';

@Entity('employee_services')
@Unique(['employeeId', 'serviceId'])
@Index('idx_employee_services_service', ['serviceId'])
export class EmployeeService extends BaseEntity {
  @Column({ name: 'employee_id', type: 'uuid' })
  employeeId!: string;

  @ManyToOne(() => ProviderEmployee, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'employee_id' })
  employee!: ProviderEmployee;

  @Column({ name: 'service_id', type: 'uuid' })
  serviceId!: string;

  @ManyToOne(() => Service, { onDelete: 'RESTRICT', nullable: false })
  @JoinColumn({ name: 'service_id' })
  service!: Service;
}
