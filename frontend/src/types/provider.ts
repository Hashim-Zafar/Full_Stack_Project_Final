import type { City, User, WorkingSlot } from "./common";
import type { CatalogService } from "./catalog";
import type { BusinessType } from "./discovery";
import type { BookingStatus } from "./booking";
import type { RequestType } from "./common";

export type Verification = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
export type EmployeeStatus = "ACTIVE" | "INACTIVE";

export interface ProviderProfile {
  id: string;
  userId: string;
  user?: User;
  businessType: BusinessType;
  businessName: string | null;
  businessAddress: string | null;
  description: string;
  experienceYears: number;
  verificationStatus: Verification;
  verificationNote: string | null;
  city: City | null;
  latitude: number | null;
  longitude: number | null;
  serviceRadiusKm: number;
  isOnline: boolean;
  createdAt?: string;
}

export interface ProviderOffering {
  id: string;
  serviceId: string;
  service: CatalogService;
  inspectionFee: number;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface DemoDocument {
  id: string;
  documentType: string;
  verificationStatus: Verification;
  createdAt: string;
}

export interface Employee {
  id: string;
  name: string;
  phone: string | null;
  status: EmployeeStatus;
  isAvailableNow: boolean;
  serviceIds: string[];
  activeJobCount: number;
  createdAt: string;
}

export interface ScheduleItem {
  requestId: string;
  assignedEmployeeId: string | null;
  assignedEmployeeName: string | null;
  status: BookingStatus;
  requestType: RequestType;
  start: string;
  end: string;
  serviceName: string;
  recipientName: string;
}

export interface TimeOff {
  id: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export interface EmployeeDetail extends Employee {
  services: { id: string; name: string }[];
  workingHours: WorkingSlot[];
  timeOff: TimeOff[];
  upcomingJobs: ScheduleItem[];
}

export interface MoneyTotals {
  settledPayments: number;
  grossAmount: number;
  commissionAmount: number;
  providerEarnings: number;
}

export interface ProviderAnalytics {
  providerId: string;
  requestsByStatus: Record<string, number>;
  totalRequests: number;
  completedJobs: number;
  settlements: MoneyTotals;
  averageRating: number | null;
  reviewCount: number;
  businessType: BusinessType;
  activeJobsCount: number;
  employeeCount: number;
  activeEmployeeCount: number;
  perEmployee: {
    employeeId: string;
    name: string;
    status: EmployeeStatus;
    activeJobs: number;
    completedJobs: number;
  }[];
}
