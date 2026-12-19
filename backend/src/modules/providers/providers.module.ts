import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module';
import { ProviderSelfController } from './controllers/provider-self.controller';
import { ProviderDocumentsController } from './controllers/provider-documents.controller';
import { ProviderProfileService } from './services/provider-profile.service';
import { ProviderOfferingsService } from './services/provider-offerings.service';
import { ProviderWorkingHoursService } from './services/provider-working-hours.service';
import { ProviderDocumentsService } from './services/provider-documents.service';
@Module({
  imports: [UploadsModule],
  controllers: [ProviderSelfController, ProviderDocumentsController],
  providers: [
    ProviderProfileService,
    ProviderOfferingsService,
    ProviderWorkingHoursService,
    ProviderDocumentsService,
  ],
})
export class ProvidersModule {}
