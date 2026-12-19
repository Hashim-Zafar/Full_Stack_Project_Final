export type City = "ISLAMABAD" | "RAWALPINDI";
export type Role = "CUSTOMER" | "PROVIDER" | "ADMIN";
export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
}
export interface Session {
  accessToken: string;
  user: User;
}
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
export interface Service {
  id: string;
  name: string;
  categoryId: string;
}
export interface Location {
  city: City;
  latitude: number;
  longitude: number;
  address: string;
  addressId?: string;
}
export interface Address extends Location {
  id: string;
  label: string;
}
export interface Offering {
  id: string;
  serviceId: string;
  name: string;
  category: string;
  inspectionFee: number;
  minPrice: number | null;
  maxPrice: number | null;
}
export interface Provider {
  businessName?: string | null;
  businessType?: "INDEPENDENT" | "TEAM";
  completedJobs?: number;
  id: string;
  name: string;
  description: string;
  experienceYears: number;
  city: City | null;
  serviceRadiusKm: number;
  isOnline: boolean;
  rating: number | null;
  reviewCount: number;
  distanceKm: number | null;
  offerings: Offering[];
  matchScore?: number;
  features?: Record<string, number>;
  weights?: Record<string, number>;
}
export interface Search extends Location {
  serviceId: string;
  requestType: "IMMEDIATE" | "SCHEDULED";
  scheduledAt: string;
  durationMinutes: number;
}
export interface Review {
  id: string;
  reviewerFirstName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}
export type Status =
  | "REQUESTED"
  | "ACCEPTED"
  | "EN_ROUTE"
  | "INSPECTING"
  | "QUOTATION_PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "SETTLED"
  | "DISPUTED"
  | "CANCELLED"
  | "REJECTED"
  | "EXPIRED";
export interface History {
  id: string;
  newStatus: Status;
  previousStatus: Status | null;
  createdAt: string;
  note: string | null;
}
export interface Booking {
  familyMemberId?: string | null;
  id: string;
  status: Status;
  description: string;
  requestType: Search["requestType"];
  scheduledAt: string | null;
  durationMinutes: number;
  recipientName: string;
  recipientPhone: string | null;
  serviceAddress: string;
  city: City;
  createdAt: string;
  completionConfirmedAt: string | null;
  customer: { id: string; name: string } | null;
  provider: {
    id: string;
    user: { name: string; phone: string | null } | null;
  } | null;
  service: { id: string; name: string } | null;
  history?: History[];
}
export interface Quotation {
  id: string;
  version: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUPERSEDED";
  totalAmount: number;
  note: string | null;
  items: {
    id: string;
    description: string;
    quantity: number;
    unitPrice: number;
  }[];
}
export interface Payment {
  id: string;
  totalAmount: number;
  commissionAmount: number;
  providerEarnings: number;
  status: string;
}
export interface Message {
  id: string;
  senderId: string;
  senderName: string | null;
  content: string;
  createdAt: string;
}
export interface Attachment {
  id: string;
  attachmentType: string;
  createdAt: string;
}
export interface Dispute {
  id: string;
  reason: string;
  status: string;
  resolution: string | null;
}
export interface Notification {
  type?: string;
  id: string;
  requestId: string | null;
  message: string;
  readAt: string | null;
  createdAt: string;
}
