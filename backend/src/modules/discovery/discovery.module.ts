import { Module } from '@nestjs/common';
import { DiscoveryController } from './controllers/discovery.controller';
import { DiscoveryDataService } from './services/discovery-data.service';
import { DiscoveryService } from './services/discovery.service';
@Module({
  controllers: [DiscoveryController],
  providers: [DiscoveryDataService, DiscoveryService],
  exports: [DiscoveryDataService, DiscoveryService],
})
export class DiscoveryModule {}
