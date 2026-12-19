import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { DisputeQueryDto } from '../dto/dispute-query.dto';
import { ResolveDisputeDto } from '../dto/resolve-dispute.dto';
import { DisputeAdminService } from '../services/dispute-admin.service';

@ApiTags('Disputes (admin)')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/disputes')
export class AdminDisputesController {
  constructor(private readonly disputes: DisputeAdminService) {}

  @Get()
  list(@Query() query: DisputeQueryDto) {
    return this.disputes.list(query);
  }

  @Patch(':id')
  resolve(
    @CurrentUser() admin: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveDisputeDto,
  ) {
    return this.disputes.resolve(admin, id, dto);
  }
}
