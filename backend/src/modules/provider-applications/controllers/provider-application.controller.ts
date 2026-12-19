import { Body, Controller, Post, UploadedFiles, UseGuards, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { MAX_UPLOAD_BYTES } from '../../uploads/services/private-upload.service';
import { ApplicationRateGuard } from '../helpers/application-rate.guard';
import { ApplicationSubmitService } from '../services/application-submit.service';
@ApiTags('Provider applications')
@Controller('provider-applications')
export class ProviderApplicationController {
  constructor(private readonly applications: ApplicationSubmitService) {}
  @Public()
  @Post()
  @UseGuards(ApplicationRateGuard)
  @UseInterceptors(
    FilesInterceptor('files', 3, {
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 3, fields: 1, fieldSize: 65536, parts: 5 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['data', 'files'],
      properties: {
        data: { type: 'string', description: 'JSON application payload' },
        files: { type: 'array', items: { type: 'string', format: 'binary' } },
      },
    },
  })
  submit(@Body('data') data: unknown, @UploadedFiles() files: Express.Multer.File[]) {
    return this.applications.submit(data, files);
  }
}
