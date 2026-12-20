export interface Category {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}

export interface CatalogService {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  categoryId: string;
  category?: Category;
}
