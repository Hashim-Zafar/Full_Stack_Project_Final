import { calculateQuotationTotal } from './quotation-total.helper';

describe('calculateQuotationTotal', () => {
  it('sums quantity x unit price across items', () => {
    const total = calculateQuotationTotal([
      { description: 'Inspection', quantity: 1, unitPrice: 50_000 },
      { description: 'Tap cartridge', quantity: 2, unitPrice: 75_000 },
    ]);
    expect(total).toBe(200_000);
  });

  it('returns zero for free work', () => {
    expect(calculateQuotationTotal([{ description: 'Goodwill', quantity: 3, unitPrice: 0 }])).toBe(
      0,
    );
  });
});
