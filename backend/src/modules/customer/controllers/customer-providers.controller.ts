import { Controller, Delete, Get, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { PageQuery } from '../../../common/dto/page.query';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { CustomerProvidersService } from '../services/customer-providers.service';
@ApiTags('Customer providers')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('customer')
export class CustomerProvidersController {
  constructor(private readonly providers: CustomerProvidersService) {}
  @Get('favorites') list(@CurrentUser() user: AuthenticatedUser, @Query() q: PageQuery) {
    return this.providers.list(user.id, q);
  }
  @Put('favorites/:providerId') add(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerId', ParseUUIDPipe) id: string,
  ) {
    return this.providers.add(user.id, id);
  }
  @Delete('favorites/:providerId') remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('providerId', ParseUUIDPipe) id: string,
  ) {
    return this.providers.remove(user.id, id);
  }
  @Get('recent-providers') recent(@CurrentUser() user: AuthenticatedUser, @Query() q: PageQuery) {
    return this.providers.recent(user.id, q);
  }
}
