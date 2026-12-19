import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { QuotationDecisionDto } from '../dto/quotation-decision.dto';
import { QuotationDecisionService } from '../services/quotation-decision.service';

@ApiTags('Quotations')
@ApiBearerAuth()
@Controller('quotations/:id')
export class QuotationsController {
  constructor(private readonly decisions: QuotationDecisionService) {}

  @Post('approve')
  @HttpCode(200)
  @Roles(UserRole.CUSTOMER)
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: QuotationDecisionDto,
  ) {
    return this.decisions.approve(user, id, dto.reason);
  }

  @Post('reject')
  @HttpCode(200)
  @Roles(UserRole.CUSTOMER)
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: QuotationDecisionDto,
  ) {
    return this.decisions.reject(user, id, dto.reason);
  }
}
