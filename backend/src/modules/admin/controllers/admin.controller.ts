import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { PageQuery } from '../../../common/dto/page.query';
import { AuditService } from '../../audit/services/audit.service';
import { AdminUsersQuery, AdminProvidersQuery } from '../dto/admin.query';
import { UpdateAccountStatusDto, VerificationDto } from '../dto/admin-status.dto';
import { AdminManagementService } from '../services/admin-management.service';
import { AdminDashboardService } from '../services/admin-dashboard.service';

@ApiTags('Administration')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly management: AdminManagementService,
    private readonly audit: AuditService,
    private readonly dashboard: AdminDashboardService,
  ) {}
  @Get('users') users(@Query() query: AdminUsersQuery) {
    return this.management.users(query);
  }
  @Patch('users/:id/status') status(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAccountStatusDto,
  ) {
    return this.management.accountStatus(user.id, id, dto);
  }
  @Get('providers') providers(@Query() query: AdminProvidersQuery) {
    return this.management.providers(query);
  }
  @Patch('providers/:id/verification') verify(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: VerificationDto,
  ) {
    return this.management.verify(user.id, id, dto);
  }
  @Get('audit-logs') logs(@Query() query: PageQuery) {
    return this.audit.list(query);
  }
  @Get('dashboard') stats() {
    return this.dashboard.get();
  }
}
