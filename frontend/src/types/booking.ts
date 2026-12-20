import type { City, RequestType } from "./common";

export type BookingStatus =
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

export interface StatusChange {
  id: string;
  newStatus: BookingStatus;
  previousStatus: BookingStatus | null;
  createdAt: string;
  note: string | null;
}

/** Customers see only a first name; providers and admins see id + name. */
export type AssignedEmployee = { id: string; name: string } | { firstName: string };

export interface Booking {
  id: string;
  status: BookingStatus;
  description: string;
  requestType: RequestType;
  scheduledAt: string | null;
  durationMinutes: number;
  recipientName: string;
  recipientPhone: string | null;
  serviceAddress: string;
  city: City;
  latitude: number;
  longitude: number;
  createdAt: string;
  updatedAt?: string;
  completionConfirmedAt: string | null;
  customer: { id: string; name: string; phone?: string | null } | null;
  provider: { id: string; user: { id?: string; name: string; phone: string | null } | null } | null;
  service: { id: string; name: string } | null;
  assignedEmployeeId?: string | null;
  assignedEmployee?: AssignedEmployee | null;
  history?: StatusChange[];
}

export interface QuotationItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Quotation {
  id: string;
  version: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "SUPERSEDED";
  totalAmount: number;
  note: string | null;
  createdAt?: string;
  items: QuotationItem[];
}

export interface Payment {
  id: string;
  totalAmount: number;
  commissionAmount: number;
  providerEarnings: number;
  status: string;
  settledAt?: string | null;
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
  attachmentType: "PROBLEM" | "BEFORE" | "AFTER" | string;
  createdAt: string;
}

export type DisputeStatus = "OPEN" | "RESOLVED" | "REJECTED";

export interface Dispute {
  id: string;
  requestId?: string;
  raisedById?: string;
  reason: string;
  status: DisputeStatus;
  resolution: string | null;
  createdAt?: string;
}
