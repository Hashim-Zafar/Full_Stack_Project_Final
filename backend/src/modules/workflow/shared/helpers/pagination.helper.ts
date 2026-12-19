import { PageRequest, PaginatedResult } from '../types/paginated-result';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function toSkip({ page, limit }: PageRequest): number {
  return (page - 1) * limit;
}

export function toPage<T>(
  items: T[],
  total: number,
  { page, limit }: PageRequest,
): PaginatedResult<T> {
  return { items, total, page, limit };
}
