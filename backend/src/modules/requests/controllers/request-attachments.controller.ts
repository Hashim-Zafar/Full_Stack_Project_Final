import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { AttachmentType, UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { MAX_ATTACHMENT_BYTES } from '../constants/attachment.constants';
import { UploadAttachmentDto } from '../dto/upload-attachment.dto';
import { RequestAttachmentsService } from '../services/request-attachments.service';
import { UploadedFileData } from '../types/uploaded-file';

@ApiTags('Request attachments')
@ApiBearerAuth()
@Controller('requests/:id/attachments')
export class RequestAttachmentsController {
  constructor(private readonly attachments: RequestAttachmentsService) {}

  @Post()
  @Roles(UserRole.CUSTOMER, UserRole.PROVIDER)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'attachmentType'],
      properties: {
        file: { type: 'string', format: 'binary' },
        attachmentType: { type: 'string', enum: Object.values(AttachmentType) },
      },
    },
  })
  @UseInterceptors(
    // No disk destination configured, so Multer keeps the upload in memory for validation.
    FileInterceptor('file', {
      limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 1 },
    }),
  )
  upload(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UploadAttachmentDto,
    @UploadedFile() file: UploadedFileData | undefined,
  ) {
    return this.attachments.upload(user, id, dto.attachmentType, file);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.attachments.list(user, id);
  }

  @Get(':attachmentId/file')
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ) {
    const file = await this.attachments.open(user, id, attachmentId);
    return new StreamableFile(file.stream, {
      type: file.contentType,
      disposition: `inline; filename="${file.fileName}"`,
    });
  }
}
