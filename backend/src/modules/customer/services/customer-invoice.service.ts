import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PaymentStatus } from '../../../common/enums';
import { Payment, QuotationItem } from '../../../database/entities';
import { invoiceHtml } from '../helpers/invoice-html';
@Injectable()
export class CustomerInvoiceService {
  constructor(private readonly db: DataSource) {}
  async download(customerId: string, requestId: string) {
    const payment = await this.db.getRepository(Payment).findOne({
      where: { requestId, status: PaymentStatus.SETTLED, request: { customerId } },
      relations: { request: { service: true, provider: { user: true } } },
    });
    if (!payment) throw new NotFoundException('Settled payment not found');
    const items = await this.db.getRepository(QuotationItem).find({
      where: { quotationId: payment.quotationId },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    return Buffer.from(invoiceHtml(payment, items), 'utf8');
  }
}
