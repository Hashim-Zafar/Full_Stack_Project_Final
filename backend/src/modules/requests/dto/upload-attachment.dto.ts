import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { AttachmentType } from '../../../common/enums';

export class UploadAttachmentDto {
  @ApiProperty({ enum: AttachmentType })
  @IsEnum(AttachmentType)
  attachmentType!: AttachmentType;
}
