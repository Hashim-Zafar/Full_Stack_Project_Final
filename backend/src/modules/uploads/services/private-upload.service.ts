import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
@Injectable()
export class PrivateUploadService {
  private readonly root = resolve(process.env.UPLOAD_ROOT ?? 'uploads', 'verification');
  private filename(key: string) {
    if (!/^[0-9a-f-]{36}\.(pdf|jpg|png)$/.test(key)) throw new NotFoundException('File not found');
    return resolve(this.root, key);
  }
  async store(file: Express.Multer.File | undefined) {
    if (!file?.buffer?.length || file.buffer.length > MAX_UPLOAD_BYTES)
      throw new BadRequestException('Upload a PDF, JPEG or PNG up to 5 MB');
    const b = file.buffer;
    const kind =
      b.subarray(0, 5).toString() === '%PDF-'
        ? 'pdf'
        : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff
          ? 'jpg'
          : b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            ? 'png'
            : null;
    if (!kind) throw new BadRequestException('Unsupported document format');
    const key = randomUUID() + '.' + kind;
    await mkdir(this.root, { recursive: true, mode: 0o700 });
    await writeFile(this.filename(key), b, { flag: 'wx', mode: 0o600 });
    return key;
  }
  async read(key: string) {
    try {
      return await readFile(this.filename(key));
    } catch {
      throw new NotFoundException('File not found');
    }
  }
  async remove(key: string) {
    await unlink(this.filename(key));
  }
}
