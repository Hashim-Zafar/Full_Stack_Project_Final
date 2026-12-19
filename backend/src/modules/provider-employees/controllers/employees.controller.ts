import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { CreateEmployeeDto } from '../dto/create-employee.dto';
import { CreateTimeOffDto } from '../dto/create-time-off.dto';
import { EmployeeQueryDto } from '../dto/employee-query.dto';
import { ReplaceEmployeeHoursDto } from '../dto/replace-employee-hours.dto';
import { UpdateEmployeeDto } from '../dto/update-employee.dto';
import { EmployeeRosterService } from '../services/employee-roster.service';
import { EmployeeScheduleService } from '../services/employee-schedule.service';

/** A provider's own staff. Everything is scoped to the caller's provider profile. */
@ApiTags('Provider employees')
@ApiBearerAuth()
@Roles(UserRole.PROVIDER)
@Controller('providers/me/employees')
export class EmployeesController {
  constructor(
    private readonly roster: EmployeeRosterService,
    private readonly schedule: EmployeeScheduleService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: EmployeeQueryDto) {
    return this.roster.list(user.id, query);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateEmployeeDto) {
    return this.roster.create(user.id, dto);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.roster.get(user.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEmployeeDto,
  ) {
    return this.roster.update(user.id, id, dto);
  }

  @Put(':id/availability')
  replaceHours(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReplaceEmployeeHoursDto,
  ) {
    return this.schedule.replaceHours(user.id, id, dto.slots);
  }

  @Get(':id/time-off')
  listTimeOff(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.schedule.listTimeOff(user.id, id);
  }

  @Post(':id/time-off')
  addTimeOff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateTimeOffDto,
  ) {
    return this.schedule.addTimeOff(user.id, id, dto);
  }

  @Delete(':id/time-off/:timeOffId')
  removeTimeOff(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('timeOffId', ParseUUIDPipe) timeOffId: string,
  ) {
    return this.schedule.removeTimeOff(user.id, id, timeOffId);
  }
}
