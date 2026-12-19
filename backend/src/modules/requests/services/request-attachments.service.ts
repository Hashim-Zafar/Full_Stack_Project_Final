import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { access, mkdir, unlink, writeFile } from 'fs/promises';
import { basename, extname, join, resolve } from 'path';
import { DataSource } from 'typeorm';
import { AttachmentType, UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { RequestAttachment } from '../../../database/entities';
import {
  ATTACHMENT_EXTENSIONS,
  attachmentUploadDir,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS_PER_REQUEST,
} from '../constants/attachment.constants';
import { TERMINAL_STATUSES } from '../constants/request-transitions.constants';
import { matchesDeclaredType } from '../helpers/file-signature.helper';
import { AttachmentView, UploadedFileData } from '../types/uploaded-file';
import { RequestAccessService } from './request-access.service';

const CONTENT_TYPES = Object.fromEntries(
  Object.entries(ATTACHMENT_EXTENSIONS).map(([type, ext]) => [ext, type]),
);

const toView = (a: RequestAttachment): AttachmentView => ({
  id: a.id,
  requestId: a.requestId,
  attachmentType: a.attachmentType,
  uploadedById: a.uploadedById,
  createdAt: a.createdAt,
});

/**
 * Request photos/documents stored on local disk under random names. Paths are never returned;
 * files are streamed back only to participants through the download endpoint.
 */
@Injectable()
export class RequestAttachmentsService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
  ) {}

  async upload(
    user: AuthenticatedUser,
    requestId: string,
    attachmentType: AttachmentType,
    file: UploadedFileData | undefined,
  ): Promise<AttachmentView> {
    const extension = this.validateFile(file);
    if (user.role === UserRole.CUSTOMER && attachmentType !== AttachmentType.PROBLEM)
      throw new ForbiddenException('Customers can only upload PROBLEM attachments');

    const directory = resolve(attachmentUploadDir());
    const storedName = `${randomUUID()}${extension}`;
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, storedName), (file as UploadedFileData).buffer, { flag: 'wx' });
    try {
      return await this.db.transaction(async (manager) => {
        // Lock makes the per-request count check reliable under concurrent uploads.
        const request = await this.access.lockForParticipant(manager, user, requestId);
        if (TERMINAL_STATUSES.includes(request.status))
          throw new ConflictException(`Cannot add attachments to a ${request.status} request`);
        const repository = manager.getRepository(RequestAttachment);
        if ((await repository.countBy({ requestId })) >= MAX_ATTACHMENTS_PER_REQUEST)
          throw new ConflictException('Attachment limit reached for this request');
        const saved = await repository.save(
          repository.create({
            requestId,
            uploadedById: user.id,
            filePath: storedName,
            attachmentType,
          }),
        );
        return toView(saved);
      });
    } catch (error) {
      await unlink(join(directory, storedName)).catch(() => undefined);
      throw error;
    }
  }

  async list(user: AuthenticatedUser, requestId: string): Promise<AttachmentView[]> {
    await this.access.findForUser(user, requestId);
    const items = await this.db
      .getRepository(RequestAttachment)
      .find({ where: { requestId }, order: { createdAt: 'ASC' } });
    return items.map(toView);
  }

  async open(user: AuthenticatedUser, requestId: string, attachmentId: string) {
    await this.access.findForUser(user, requestId);
    const attachment = await this.db
      .getRepository(RequestAttachment)
      .findOneBy({ id: attachmentId, requestId });
    if (!attachment) throw new NotFoundException('Attachment not found');
    // basename() prevents any stored value from escaping the upload directory.
    const fileName = basename(attachment.filePath);
    const fullPath = join(resolve(attachmentUploadDir()), fileName);
    await access(fullPath).catch(() => {
      throw new NotFoundException('Attachment file is no longer available');
    });
    return {
      stream: createReadStream(fullPath),
      contentType: CONTENT_TYPES[extname(fileName)] ?? 'application/octet-stream',
      fileName,
    };
  }

  private validateFile(file: UploadedFileData | undefined): string {
    if (!file?.buffer?.length) throw new BadRequestException('A non-empty file is required');
    if (file.size > MAX_ATTACHMENT_BYTES) throw new BadRequestException('File is too large');
    const extension = ATTACHMENT_EXTENSIONS[file.mimetype];
    if (!extension || !matchesDeclaredType(file.buffer, file.mimetype))
      throw new BadRequestException('Only JPEG, PNG, WebP images or PDF documents are allowed');
    return extension;
  }
}
