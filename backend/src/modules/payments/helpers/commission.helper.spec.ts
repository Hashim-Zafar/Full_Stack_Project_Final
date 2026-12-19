import { calculateSettlement } from './commission.helper';

describe('calculateSettlement', () => {
  it('takes 5% commission and gives the provider the remainder', () => {
    expect(calculateSettlement(250_000)).toEqual({
      totalAmount: 250_000,
      commissionAmount: 12_500,
      providerEarnings: 237_500,
    });
  });

  it('rounds the commission with Math.round and keeps the sum exact', () => {
    const result = calculateSettlement(1_010); // 5% = 50.5 -> 51
    expect(result.commissionAmount).toBe(51);
    expect(result.commissionAmount + result.providerEarnings).toBe(1_010);
  });

  it('handles a zero invoice', () => {
    expect(calculateSettlement(0)).toEqual({
      totalAmount: 0,
      commissionAmount: 0,
      providerEarnings: 0,
    });
  });

  it('rejects negative or fractional totals', () => {
    expect(() => calculateSettlement(-1)).toThrow(RangeError);
    expect(() => calculateSettlement(10.5)).toThrow(RangeError);
  });
});
