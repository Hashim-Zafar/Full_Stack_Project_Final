import { Global, Module } from '@nestjs/common';
import { ProviderEligibilityService } from '../providers/services/provider-eligibility.service';

@Global()
@Module({
  providers: [ProviderEligibilityService],
  exports: [ProviderEligibilityService],
})
export class MarketplaceModule {}
