import { RequestStatus } from '../../../common/enums';

export const MAX_QUOTATION_ITEMS = 50;
export const MAX_ITEM_QUANTITY = 1000;
/** PKR 1,000,000 per unit, in minor units. */
export const MAX_UNIT_PRICE = 100_000_000;
/** Amount columns are PostgreSQL INTEGER. */
export const MAX_DB_INTEGER = 2_147_483_647;

/** Request statuses in which the assigned provider may submit a (revised) quotation. */
export const QUOTABLE_STATUSES: readonly RequestStatus[] = [
  RequestStatus.INSPECTING,
  RequestStatus.QUOTATION_PENDING,
  RequestStatus.CONFIRMED,
  RequestStatus.IN_PROGRESS,
];
