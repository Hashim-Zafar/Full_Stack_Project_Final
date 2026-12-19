import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { PaginationQueryDto } from '../../workflow/shared/dto/pagination-query.dto';
import { CreateReviewDto } from '../dto/create-review.dto';
import { ReviewsService } from '../services/reviews.service';

@ApiTags('Reviews')
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post('requests/:id/review')
  @ApiBearerAuth()
  @Roles(UserRole.CUSTOMER)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.create(user, id, dto);
  }

  /** Public on purpose: shown on provider profiles before a customer signs in. */
  @Public()
  @Get('providers/:id/reviews')
  listForProvider(@Param('id', ParseUUIDPipe) id: string, @Query() query: PaginationQueryDto) {
    return this.reviews.listForProvider(id, query);
  }
}
