import { Quotation, QuotationItem } from '../../../database/entities';

export type QuotationView = Quotation & { items: QuotationItem[] };
