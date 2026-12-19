import { EmailModule } from '../email/email.module';
import { Module } from '@nestjs/common';
import { ProviderApplicationsModule } from '../provider-applications/provider-applications.module';
import { AdminController } from './controllers/admin.controller';
import { AdminManagementService } from './services/admin-management.service';
import { AdminDashboardService } from './services/admin-dashboard.service';
@Module({
  imports: [ProviderApplicationsModule, EmailModule],
  controllers: [AdminController],
  providers: [AdminManagementService, AdminDashboardService],
})
export class AdminModule {}
