import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { CreateQuotationDto } from '../dto/create-quotation.dto';
import { QuotationSubmissionService } from '../services/quotation-submission.service';

@ApiTags('Quotations')
@ApiBearerAuth()
@Controller('requests/:id/quotations')
export class RequestQuotationsController {
  constructor(private readonly submissions: QuotationSubmissionService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.submissions.list(user, id);
  }

  @Post()
  @Roles(UserRole.PROVIDER)
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateQuotationDto,
  ) {
    return this.submissions.submit(user, id, dto);
  }
}
