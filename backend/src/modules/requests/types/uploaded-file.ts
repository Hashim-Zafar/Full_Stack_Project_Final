/** The subset of a Multer in-memory upload this module relies on. */
export interface UploadedFileData {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

export interface AttachmentView {
  id: string;
  requestId: string;
  attachmentType: string;
  uploadedById: string;
  createdAt: Date;
}
