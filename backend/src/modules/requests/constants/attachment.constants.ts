export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_REQUEST = 20;

/** Read lazily so deployments and tests can point uploads elsewhere via REQUEST_UPLOADS_DIR. */
export const attachmentUploadDir = (): string =>
  process.env.REQUEST_UPLOADS_DIR ?? 'uploads/request-attachments';

/** Allowed content types mapped to the stored file extension. */
export const ATTACHMENT_EXTENSIONS: Readonly<Record<string, string>> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};
