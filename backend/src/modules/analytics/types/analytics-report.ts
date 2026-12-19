export type StatusCounts = Record<string, number>;

export interface MoneyTotals {
  settledPayments: number;
  grossAmount: number;
  commissionAmount: number;
  providerEarnings: number;
}

export interface ProviderAnalytics {
  providerId: string;
  requestsByStatus: StatusCounts;
  totalRequests: number;
  completedJobs: number;
  settlements: MoneyTotals;
  averageRating: number | null;
  reviewCount: number;
}

export interface MonthlyTransactions extends MoneyTotals {
  month: string;
}

export interface TopProvider {
  providerId: string;
  providerName: string;
  settledPayments: number;
  providerEarnings: number;
}

export interface AdminTransactionAnalytics {
  totals: MoneyTotals & { averageTicket: number };
  monthly: MonthlyTransactions[];
  topProviders: TopProvider[];
  requestsByStatus: StatusCounts;
  disputesByStatus: StatusCounts;
}

export interface RawMoneyRow {
  settledPayments: string | null;
  grossAmount: string | null;
  commissionAmount: string | null;
  providerEarnings: string | null;
}
