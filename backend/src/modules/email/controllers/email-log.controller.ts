import { Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { UserRole } from '../../../common/enums';
import type { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { EmailLogQuery } from '../dto/email-log.query';
import { EmailLogService } from '../services/email-log.service';
@ApiTags('Email delivery')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/email-logs')
export class EmailLogController {
  constructor(private readonly logs: EmailLogService) {}
  @Get() list(@Query() query: EmailLogQuery) {
    return this.logs.list(query);
  }
  @Post(':id/retry') retry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.logs.retry(user.id, id);
  }
}
