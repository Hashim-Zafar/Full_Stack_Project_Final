import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { CustomerRebookingService } from '../services/customer-rebooking.service';
@ApiTags('Customer rebooking')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('customer/rebook')
export class CustomerRebookingController {
  constructor(private readonly service: CustomerRebookingService) {}
  @Get(':requestId') draft(
    @CurrentUser() user: AuthenticatedUser,
    @Param('requestId', ParseUUIDPipe) id: string,
  ) {
    return this.service.draft(user.id, id);
  }
}
