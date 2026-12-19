import { PaginatedResult } from '../../workflow/shared/types/paginated-result';

/** Public shape: no recipient, address, phone or full customer name. */
export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  reviewerFirstName: string;
  createdAt: Date;
}

export interface ProviderReviewPage extends PaginatedResult<PublicReview> {
  averageRating: number | null;
  reviewCount: number;
}
