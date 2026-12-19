import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { MAX_UPLOAD_BYTES } from '../../uploads/services/private-upload.service';
import { ProviderDocumentDto } from '../dto/provider-document.dto';
import { ProviderDocumentsService } from '../services/provider-documents.service';

@ApiTags('Demo verification documents')
@ApiBearerAuth()
@Controller()
export class ProviderDocumentsController {
  constructor(private readonly documents: ProviderDocumentsService) {}
  @Roles(UserRole.PROVIDER)
  @Post('providers/me/documents')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'documentType'],
      properties: {
        file: { type: 'string', format: 'binary' },
        documentType: { type: 'string', enum: ['DEMO_ID', 'DEMO_CERTIFICATE', 'DEMO_EXPERIENCE'] },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } }))
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ProviderDocumentDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.documents.submit(user.id, dto.documentType, file);
  }
  @Roles(UserRole.PROVIDER)
  @Get('providers/me/documents')
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.documents.list(user);
  }
  @Roles(UserRole.ADMIN)
  @Get('admin/providers/:id/documents')
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.documents.list(user, id);
  }
  @Roles(UserRole.PROVIDER, UserRole.ADMIN)
  @Get('provider-documents/:id/download')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  download(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.documents.download(user, id);
  }
}
