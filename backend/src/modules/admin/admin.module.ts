import { Module } from '@nestjs/common';
import { AdminController } from './controllers/admin.controller';
import { AdminManagementService } from './services/admin-management.service';
import { AdminDashboardService } from './services/admin-dashboard.service';
@Module({
  controllers: [AdminController],
  providers: [AdminManagementService, AdminDashboardService],
})
export class AdminModule {}
