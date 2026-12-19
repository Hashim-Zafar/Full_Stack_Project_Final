import { ConflictException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

export function rethrowDatabaseConflict(error: unknown): never {
  if (error instanceof QueryFailedError) {
    const code = (error.driverError as { code?: string }).code;
    if (code === '23505') throw new ConflictException('A record with these values already exists');
    if (code === '23503') throw new ConflictException('Record is referenced by another resource');
  }
  throw error;
}
