import { Module } from '@nestjs/common';
import { EmployeesController } from './controllers/employees.controller';
import { ProviderOperationsController } from './controllers/provider-operations.controller';
import { AssignmentGuardService } from './services/assignment-guard.service';
import { EmployeeRosterService } from './services/employee-roster.service';
import { EmployeeScheduleService } from './services/employee-schedule.service';
import { ProviderBusinessService } from './services/provider-business.service';
import { ProviderCalendarService } from './services/provider-calendar.service';
import { ProviderOperationsLockService } from './services/provider-operations-lock.service';

/** V2 provider operations: team roster, skills, hours, leave, business type and calendar. */
@Module({
  controllers: [EmployeesController, ProviderOperationsController],
  providers: [
    ProviderOperationsLockService,
    AssignmentGuardService,
    EmployeeRosterService,
    EmployeeScheduleService,
    ProviderBusinessService,
    ProviderCalendarService,
  ],
})
export class ProviderEmployeesModule {}
