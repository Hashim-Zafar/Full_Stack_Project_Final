import { Module } from '@nestjs/common';
import { PrivateUploadService } from './services/private-upload.service';
@Module({ providers: [PrivateUploadService], exports: [PrivateUploadService] })
export class UploadsModule {}
