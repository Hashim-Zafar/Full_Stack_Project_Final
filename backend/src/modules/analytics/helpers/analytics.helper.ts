import { MoneyTotals, RawMoneyRow, StatusCounts } from '../types/analytics-report';

/** PostgreSQL returns COUNT/SUM over integers as bigint strings. */
export const toNumber = (value: string | number | null | undefined): number =>
  value === null || value === undefined ? 0 : Number(value);

export function toMoneyTotals(row: RawMoneyRow | undefined): MoneyTotals {
  return {
    settledPayments: toNumber(row?.settledPayments),
    grossAmount: toNumber(row?.grossAmount),
    commissionAmount: toNumber(row?.commissionAmount),
    providerEarnings: toNumber(row?.providerEarnings),
  };
}

export function toStatusCounts(rows: { status: string; count: string }[]): StatusCounts {
  return Object.fromEntries(rows.map((row) => [row.status, toNumber(row.count)]));
}

export function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}
