import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { Quotation, QuotationItem } from '../../../database/entities';
import { QuotationView } from '../types/quotation-view';

/** Loads quotations together with their line items (the entity has no inverse relation). */
@Injectable()
export class QuotationReaderService {
  constructor(private readonly db: DataSource) {}

  async listForRequest(requestId: string): Promise<QuotationView[]> {
    const quotations = await this.db
      .getRepository(Quotation)
      .find({ where: { requestId }, order: { version: 'DESC' } });
    return this.withItems(this.db.manager, quotations);
  }

  async withItems(manager: EntityManager, quotations: Quotation[]): Promise<QuotationView[]> {
    if (quotations.length === 0) return [];
    const items = await manager.getRepository(QuotationItem).find({
      where: { quotationId: In(quotations.map((q) => q.id)) },
      order: { createdAt: 'ASC' },
    });
    return quotations.map((quotation) => ({
      ...quotation,
      items: items.filter((item) => item.quotationId === quotation.id),
    }));
  }
}
