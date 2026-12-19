import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { AnalyticsQueryDto } from '../dto/analytics-query.dto';
import { AdminTransactionAnalyticsService } from '../services/admin-transaction-analytics.service';
import { ProviderAnalyticsService } from '../services/provider-analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth()
@Controller()
export class AnalyticsController {
  constructor(
    private readonly providerAnalytics: ProviderAnalyticsService,
    private readonly adminAnalytics: AdminTransactionAnalyticsService,
  ) {}

  @Get('provider/analytics')
  @Roles(UserRole.PROVIDER)
  forProvider(@CurrentUser() user: AuthenticatedUser, @Query() query: AnalyticsQueryDto) {
    return this.providerAnalytics.forProviderUser(user.id, query);
  }

  @Get('admin/transaction-analytics')
  @Roles(UserRole.ADMIN)
  forAdmin(@Query() query: AnalyticsQueryDto) {
    return this.adminAnalytics.report(query);
  }
}
