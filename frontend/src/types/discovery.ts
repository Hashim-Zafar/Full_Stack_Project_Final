import type { City, RequestType } from "./common";

export type BusinessType = "INDEPENDENT" | "TEAM";
export type ProviderSort = "recommended" | "distance" | "rating" | "price";

export interface PublicOffering {
  id: string;
  serviceId: string;
  name: string;
  categoryId: string;
  category: string;
  inspectionFee: number;
  minPrice: number | null;
  maxPrice: number | null;
}

export interface PublicProvider {
  id: string;
  name: string;
  businessType: BusinessType;
  businessName: string | null;
  description: string;
  experienceYears: number;
  city: City | null;
  latitude: number | null;
  longitude: number | null;
  serviceRadiusKm: number;
  isOnline: boolean;
  rating: number | null;
  reviewCount: number;
  distanceKm: number | null;
  offerings: PublicOffering[];
  completedJobs?: number;
  matchScore?: number;
  features?: Record<string, number>;
  weights?: Record<string, number>;
}

export interface Review {
  id: string;
  reviewerFirstName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

/** Everything the customer has chosen in the search panel. */
export interface SearchFilters {
  serviceId: string;
  categoryId: string;
  search: string;
  city: City;
  latitude: number;
  longitude: number;
  address: string;
  addressId?: string;
  /** true = browse without an availability check. */
  anyTime: boolean;
  requestType: RequestType;
  scheduledAt: string;
  durationMinutes: number;
  maxDistanceKm: string;
  minRating: string;
  budget: string;
  onlineOnly: boolean;
  sort: ProviderSort;
}
