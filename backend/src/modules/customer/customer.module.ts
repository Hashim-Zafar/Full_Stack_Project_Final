import { Module } from '@nestjs/common';
import { DiscoveryModule } from '../discovery/discovery.module';
import { FamilyMembersController } from './controllers/family-members.controller';
import { CustomerProvidersController } from './controllers/customer-providers.controller';
import { CustomerRebookingController } from './controllers/customer-rebooking.controller';
import { CustomerDashboardController } from './controllers/customer-dashboard.controller';
import { FamilyMembersService } from './services/family-members.service';
import { CustomerProvidersService } from './services/customer-providers.service';
import { CustomerRebookingService } from './services/customer-rebooking.service';
import { CustomerDashboardService } from './services/customer-dashboard.service';
import { CustomerSpendingService } from './services/customer-spending.service';
import { CustomerInvoiceService } from './services/customer-invoice.service';
@Module({
  imports: [DiscoveryModule],
  controllers: [
    FamilyMembersController,
    CustomerProvidersController,
    CustomerRebookingController,
    CustomerDashboardController,
  ],
  providers: [
    FamilyMembersService,
    CustomerProvidersService,
    CustomerRebookingService,
    CustomerDashboardService,
    CustomerSpendingService,
    CustomerInvoiceService,
  ],
})
export class CustomerModule {}
