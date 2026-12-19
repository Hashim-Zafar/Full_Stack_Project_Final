import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { CustomerHistoryQuery } from '../dto/customer-history.query';
import { CustomerDashboardService } from '../services/customer-dashboard.service';
import { CustomerSpendingService } from '../services/customer-spending.service';
import { CustomerInvoiceService } from '../services/customer-invoice.service';
@ApiTags('Customer dashboard')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('customer')
export class CustomerDashboardController {
  constructor(
    private readonly dashboard: CustomerDashboardService,
    private readonly spending: CustomerSpendingService,
    private readonly invoice: CustomerInvoiceService,
  ) {}
  @Get('dashboard') get(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboard.get(user.id);
  }
  @Get('spending') analytics(
    @CurrentUser() user: AuthenticatedUser,
    @Query() q: CustomerHistoryQuery,
  ) {
    return this.spending.analytics(user.id, q);
  }
  @Get('payments') payments(
    @CurrentUser() user: AuthenticatedUser,
    @Query() q: CustomerHistoryQuery,
  ) {
    return this.spending.payments(user.id, q);
  }
  @Get('invoices/:requestId')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param('requestId', ParseUUIDPipe) id: string,
  ) {
    return new StreamableFile(await this.invoice.download(user.id, id), {
      type: 'application/octet-stream',
      disposition: 'attachment; filename="haazir-receipt-' + id + '.html"',
    });
  }
}
