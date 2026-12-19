import type { City, User, Service, Dispute } from "./api";
export type Verification = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
export interface ProviderProfile {
  id: string;
  userId: string;
  user?: User;
  description: string;
  experienceYears: number;
  verificationStatus: Verification;
  verificationNote: string | null;
  city: City | null;
  latitude: number | null;
  longitude: number | null;
  serviceRadiusKm: number;
  isOnline: boolean;
}
export interface DemoDocument {
  id: string;
  documentType: string;
  verificationStatus: Verification;
  createdAt: string;
}
export interface Category {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}
export interface CatalogService extends Service {
  description: string;
  isActive: boolean;
  category?: Category;
}
export interface ProviderOffering {
  id: string;
  serviceId: string;
  service: CatalogService;
  inspectionFee: number;
  minPrice: number | null;
  maxPrice: number | null;
}
export interface WorkingSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}
export interface MoneyTotals {
  settledPayments: number;
  grossAmount: number;
  commissionAmount: number;
  providerEarnings: number;
}
export interface ProviderAnalytics {
  requestsByStatus: Record<string, number>;
  totalRequests: number;
  completedJobs: number;
  settlements: MoneyTotals;
  averageRating: number | null;
  reviewCount: number;
}
export interface AdminDashboard {
  customers: number;
  providerAccounts: number;
  approvedProviders: number;
  pendingProviders: number;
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
export interface AdminUser extends User {
  accountStatus: "ACTIVE" | "SUSPENDED";
  createdAt: string;
}
export interface AdminDispute extends Dispute {
  requestId: string;
  raisedById: string;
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
