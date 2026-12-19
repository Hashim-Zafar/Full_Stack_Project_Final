import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ActiveJobsQueryDto, CalendarQueryDto } from '../dto/calendar-query.dto';
import { UpdateBusinessDto } from '../dto/update-business.dto';
import { ProviderBusinessService } from '../services/provider-business.service';
import { ProviderCalendarService } from '../services/provider-calendar.service';

@ApiTags('Provider operations')
@ApiBearerAuth()
@Roles(UserRole.PROVIDER)
@Controller('providers/me')
export class ProviderOperationsController {
  constructor(
    private readonly business: ProviderBusinessService,
    private readonly calendars: ProviderCalendarService,
  ) {}

  @Patch('business')
  updateBusiness(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdateBusinessDto) {
    return this.business.update(user.id, dto);
  }

  @Get('calendar')
  calendar(@CurrentUser() user: AuthenticatedUser, @Query() query: CalendarQueryDto) {
    return this.calendars.calendar(user.id, query);
  }

  @Get('active-jobs')
  activeJobs(@CurrentUser() user: AuthenticatedUser, @Query() query: ActiveJobsQueryDto) {
    return this.calendars.activeJobs(user.id, query);
  }
}
