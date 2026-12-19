import { City, ProviderBusinessType } from '../../../common/enums';

export interface OfferingResult {
  id: string;
  serviceId: string;
  name: string;
  categoryId: string;
  category: string;
  inspectionFee: number;
  minPrice: number | null;
  maxPrice: number | null;
}
export interface ProviderResult {
  id: string;
  name: string;
  businessType: ProviderBusinessType;
  /** Public trading name for TEAM providers; never staff or private address details. */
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
  completedJobs?: number;
  distanceKm: number | null;
  offerings: OfferingResult[];
}
