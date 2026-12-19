import { Global, Module } from '@nestjs/common';
import { CapacitySnapshotService } from './services/capacity-snapshot.service';
import { ProviderCapacityService } from './services/provider-capacity.service';

/** Global so marketplace (discovery) and workflow (requests) share one implementation. */
@Global()
@Module({
  providers: [CapacitySnapshotService, ProviderCapacityService],
  exports: [CapacitySnapshotService, ProviderCapacityService],
})
export class ProviderCapacityModule {}
