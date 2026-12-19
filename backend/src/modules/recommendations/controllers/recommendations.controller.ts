import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { DiscoveryQuery } from '../../discovery/dto/discovery.query';
import { RecommendationsService } from '../services/recommendations.service';
@ApiTags('Recommendations')
@ApiBearerAuth()
@Roles(UserRole.CUSTOMER)
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}
  @Get('providers') recommend(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DiscoveryQuery,
  ) {
    return this.recommendations.recommend(user.id, query);
  }
}
