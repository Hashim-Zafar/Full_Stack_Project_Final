import { Payment, QuotationItem } from '../../../database/entities';
const escape = (value: unknown) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
const money = (amount: number) => escape((amount / 100).toFixed(2));
export function invoiceHtml(payment: Payment, items: QuotationItem[]) {
  const request = payment.request;
  const provider = request.provider.businessName ?? request.provider.user.name;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Haazir demo receipt</title>
<style>body{font:16px system-ui;max-width:800px;margin:40px auto;padding:20px;color:#181b16}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd}h1{border-bottom:6px solid #c5ef62;padding-bottom:12px}</style>
<h1>Haazir — demonstration receipt</h1><p><strong>Reference:</strong> ${escape(payment.id)}</p><p>Settled: ${escape(payment.settledAt?.toISOString())}</p>
<p>Service: ${escape(request.service.name)}<br>Provider: ${escape(provider)}<br>Recipient: ${escape(request.recipientName)}</p>
<table><thead><tr><th>Description</th><th>Quantity</th><th>Unit price (PKR)</th><th>Total (PKR)</th></tr></thead><tbody>
${items.map((i) => `<tr><td>${escape(i.description)}</td><td>${escape(i.quantity)}</td><td>${money(i.unitPrice)}</td><td>${money(i.unitPrice * i.quantity)}</td></tr>`).join('')}
</tbody></table><h2>Total: PKR ${money(payment.totalAmount)}</h2><p>This is a simulated payment receipt for the classroom demonstration. No real money was transferred.</p></html>`;
}
