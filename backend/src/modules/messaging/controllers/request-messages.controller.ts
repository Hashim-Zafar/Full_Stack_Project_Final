import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { PaginationQueryDto } from '../../workflow/shared/dto/pagination-query.dto';
import { CreateMessageDto } from '../dto/create-message.dto';
import { MessagingService } from '../services/messaging.service';

@ApiTags('Messaging')
@ApiBearerAuth()
@Controller('requests/:id/messages')
export class RequestMessagesController {
  constructor(private readonly messaging: MessagingService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PaginationQueryDto,
  ) {
    return this.messaging.list(user, id, query);
  }

  @Post()
  @Roles(UserRole.CUSTOMER, UserRole.PROVIDER)
  send(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.messaging.send(user, id, dto);
  }
}
