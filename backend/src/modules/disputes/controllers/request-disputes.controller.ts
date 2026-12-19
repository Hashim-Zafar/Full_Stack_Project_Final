import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { CreateDisputeDto } from '../dto/create-dispute.dto';
import { DisputeFilingService } from '../services/dispute-filing.service';

@ApiTags('Disputes')
@ApiBearerAuth()
@Controller('requests/:id/disputes')
export class RequestDisputesController {
  constructor(private readonly filing: DisputeFilingService) {}

  @Post()
  @Roles(UserRole.CUSTOMER, UserRole.PROVIDER)
  open(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateDisputeDto,
  ) {
    return this.filing.open(user, id, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.filing.listForRequest(user, id);
  }
}
