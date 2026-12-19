import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { PaymentSettlementService } from '../services/payment-settlement.service';

@ApiTags('Payments (simulated)')
@ApiBearerAuth()
@Controller('requests/:id/payments')
export class RequestPaymentsController {
  constructor(private readonly settlements: PaymentSettlementService) {}

  /** Idempotent: repeating the call returns the existing settled payment. */
  @Post()
  @Roles(UserRole.CUSTOMER)
  settle(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.settlements.settle(user, id);
  }

  @Get()
  get(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.settlements.getForRequest(user, id);
  }
}
