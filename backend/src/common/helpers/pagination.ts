import { PageQuery } from '../dto/page.query';

export function paginate<T>(items: T[], query: PageQuery) {
  const { page, limit } = query;
  return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, limit };
}
