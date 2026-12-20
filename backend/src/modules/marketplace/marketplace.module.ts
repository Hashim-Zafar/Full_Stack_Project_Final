import { CustomerModule } from '../customer/customer.module';
import { ChatbotModule } from '../chatbot/chatbot.module';
import { Global, Module } from '@nestjs/common';
import { ProviderEligibilityService } from '../providers/services/provider-eligibility.service';
import { AuditModule } from '../audit/audit.module';
import { UsersModule } from '../users/users.module';
import { AddressesModule } from '../addresses/addresses.module';
import { CatalogModule } from '../catalog/catalog.module';
import { ProvidersModule } from '../providers/providers.module';
import { DiscoveryModule } from '../discovery/discovery.module';
import { RecommendationsModule } from '../recommendations/recommendations.module';
import { AdminModule } from '../admin/admin.module';
import { ProviderCapacityModule } from '../provider-capacity/provider-capacity.module';
import { ProviderEmployeesModule } from '../provider-employees/provider-employees.module';

@Global()
@Module({
  imports: [
    ProviderCapacityModule,
    ProviderEmployeesModule,
    AuditModule,
    UsersModule,
    AddressesModule,
    CatalogModule,
    ProvidersModule,
    DiscoveryModule,
    RecommendationsModule,
    AdminModule,
    CustomerModule,
    ChatbotModule,
  ],
  providers: [ProviderEligibilityService],
  exports: [ProviderEligibilityService],
})
export class MarketplaceModule {}
