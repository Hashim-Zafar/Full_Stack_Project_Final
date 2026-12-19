import { PLATFORM_COMMISSION_PERCENT } from '../constants/commission.constants';
import { SettlementAmounts } from '../types/settlement-amounts';

/** Contract formula: commission = round(total * 5 / 100); provider keeps the remainder. */
export function calculateSettlement(totalAmount: number): SettlementAmounts {
  if (!Number.isSafeInteger(totalAmount) || totalAmount < 0)
    throw new RangeError('totalAmount must be a non-negative integer in minor units');
  const commissionAmount = Math.round((totalAmount * PLATFORM_COMMISSION_PERCENT) / 100);
  return { totalAmount, commissionAmount, providerEarnings: totalAmount - commissionAmount };
}
