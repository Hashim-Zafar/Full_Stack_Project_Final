import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  StreamableFile,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { UserRole } from '../../../common/enums';
import type { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ApplicationDecisionDto, ApplicationListQuery } from '../dto/application-review.dto';
import { ApplicationReviewService } from '../services/application-review.service';
@ApiTags('Application review')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/provider-applications')
export class AdminApplicationController {
  constructor(private readonly review: ApplicationReviewService) {}
  @Get() list(@Query() query: ApplicationListQuery) {
    return this.review.list(query);
  }
  @Get(':id') detail(@Param('id', ParseUUIDPipe) id: string) {
    return this.review.detail(id);
  }
  @Get(':id/documents/:documentId/download')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async download(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    const doc = await this.review.download(id, documentId);
    return new StreamableFile(doc.buffer, {
      type: 'application/octet-stream',
      disposition: 'attachment; filename="' + doc.name + '"',
    });
  }
  @Patch(':id/decision') decide(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ApplicationDecisionDto,
  ) {
    return this.review.decide(user.id, id, dto);
  }
}
