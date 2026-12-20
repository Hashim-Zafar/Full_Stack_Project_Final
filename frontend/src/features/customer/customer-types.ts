import type { Place, PublicProvider, BookingStatus } from "../../types";
export interface FamilyMember extends Place {
  id: string;
  name: string;
  relationship: string;
  phone: string | null;
}
export interface FamilyInput extends Place {
  name: string;
  relationship: string;
  phone: string;
  consentConfirmed: boolean;
}
export interface BookingSummary {
  id: string;
  status: BookingStatus;
  serviceName: string;
  recipientName: string;
  providerId: string;
  scheduledAt: string | null;
  createdAt: string;
  familyMemberId: string | null;
}
export interface CustomerDashboard {
  activeBookings: number;
  pendingRequests: number;
  quotationsAwaitingApproval: number;
  familyCount: number;
  favoriteCount: number;
  unreadNotifications: number;
  upcoming: BookingSummary[];
  recent: BookingSummary[];
  totalSpent: number;
  monthSpent: number;
}
export interface SavedProvider {
  providerId: string;
  provider: PublicProvider | null;
  savedAt?: string;
  lastBookedAt?: string;
}
export interface SpendingGroup {
  id: string | null;
  name: string;
  totalAmount: number;
  bookingCount: number;
}
export interface Spending {
  totalAmount: number;
  bookingCount: number;
  byCategory: SpendingGroup[];
  byFamily: SpendingGroup[];
  monthly: { month: string; totalAmount: number; bookingCount: number }[];
}
export interface CustomerPayment {
  id: string;
  requestId: string;
  familyMemberId: string | null;
  recipientName: string;
  serviceName: string;
  providerId: string;
  providerName: string;
  totalAmount: number;
  settledAt: string;
}
export interface RebookDraft {
  sourceRequestId: string;
  provider: PublicProvider | null;
  providerAvailable: boolean;
  recipientNeedsReview: boolean;
  draft: {
    providerId: string;
    serviceId: string;
    familyMemberId: string | null;
    recipientName: string;
    recipientPhone: string | null;
    serviceAddress: string;
    city: Place["city"];
    latitude: number;
    longitude: number;
    description: string;
    durationMinutes: number;
  };
}
