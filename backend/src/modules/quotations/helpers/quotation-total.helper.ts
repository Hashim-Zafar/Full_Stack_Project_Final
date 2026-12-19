import { QuotationLine } from '../types/quotation-line';

/** Server-side total in minor units; client-supplied totals are never trusted. */
export function calculateQuotationTotal(items: readonly QuotationLine[]): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}
