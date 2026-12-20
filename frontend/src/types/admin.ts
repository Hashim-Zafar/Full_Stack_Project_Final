import type { City, User, AccountStatus, WorkingSlot } from "./common";
import type { BusinessType } from "./discovery";
import type { MoneyTotals } from "./provider";

export interface AdminDashboard {
  customers: number;
  providerAccounts: number;
  approvedProviders: number;
  pendingProviders: number;
  pendingApplications: number;
  onlineProviders: number;
  totalRequests: number;
  cityDemand: Record<string, number>;
  averageResponseMinutes: number | null;
  completionRate: number | null;
  requestCounts: Record<string, number>;
  settledGross: number;
  commission: number;
  providerEarnings: number;
  popularServices: { name: string; count: number }[];
  monthly: { month: string; commission: number; gross: number }[];
}

export interface TransactionAnalytics {
  totals: MoneyTotals & { averageTicket: number };
  monthly: (MoneyTotals & { month: string })[];
  topProviders: { providerId: string; providerName: string; settledPayments: number; providerEarnings: number }[];
  requestsByStatus: Record<string, number>;
  disputesByStatus: Record<string, number>;
}

export interface AdminUser extends User {
  accountStatus: AccountStatus;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export type ApplicationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type DocumentType = "DEMO_ID" | "DEMO_CERTIFICATE" | "DEMO_EXPERIENCE";

export interface ApplicationSummary {
  id: string;
  createdAt: string;
  email: string;
  name: string;
  businessType: BusinessType;
  businessName: string | null;
  city: City;
  services: { serviceId: string; inspectionFee: number; minPrice?: number | null; maxPrice?: number | null }[];
  status: ApplicationStatus;
}

export interface ApplicationDetail extends ApplicationSummary {
  phone: string;
  businessAddress: string;
  description: string;
  experienceYears: number;
  latitude: number;
  longitude: number;
  serviceRadiusKm: number;
  workingHours: WorkingSlot[];
  decisionNote: string | null;
  reviewedAt: string | null;
  approvedUserId: string | null;
  approvedProviderId: string | null;
  documents: { id: string; documentType: DocumentType; originalName: string; contentType: string; createdAt: string }[];
}

export type EmailStatus = "PENDING" | "PROCESSING" | "SENT" | "FAILED" | "SKIPPED";

export interface EmailLog {
  id: string;
  createdAt: string;
  eventType: string;
  recipientEmail: string;
  requestId: string | null;
  applicationId: string | null;
  status: EmailStatus;
  attemptCount: number;
  nextAttemptAt: string | null;
  resendMessageId: string | null;
  lastError: string | null;
  sentAt: string | null;
}
