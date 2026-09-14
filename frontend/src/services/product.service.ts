import { ApiService } from './api.service';

export interface ProductAttribute {
  name: string;
  value: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  ownerAccount: string;
  imageCount: number;
  imageUrl?: string;
  imageUrls?: string[];
  isFeatured: boolean; // AI Priority
  isSelling: boolean;
  sharingScope: 'private' | 'company';
  categoryGroup?: string;
  unlockFeatures?: string[];
  customAttributes?: ProductAttribute[];
  isEmbedded?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ImportProductsPayload {
  items: Array<{
    code: string;
    name: string;
    description?: string;
    price: number;
    originalPrice?: number;
    ownerAccount?: string;
    categoryGroup?: string;
    isSelling?: boolean;
    isFeatured?: boolean;
    sharingScope?: 'private' | 'company';
    imageUrls?: string[];
    unlockFeatures?: string[];
    customAttributes?: ProductAttribute[];
  }>;
  mode?: 'skip' | 'update';
}

export interface ImportProductsResult {
  total: number;
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export class ProductService {
  static async getProducts(): Promise<Product[]> {
    return await ApiService.get<Product[]>('/product');
  }

  static async createProduct(product: Partial<Product>): Promise<Product> {
    return await ApiService.post<Product>('/product', product);
  }

  static async updateProduct(id: string, product: Partial<Product>): Promise<Product> {
    return await ApiService.put<Product>(`/product/${id}`, product);
  }

  static async deleteProduct(id: string): Promise<void> {
    await ApiService.delete(`/product/${id}`);
  }

  static async syncEmbeddings(): Promise<{ total: number; success: number; failed: number }> {
    return await ApiService.post<{ total: number; success: number; failed: number }>('/product/sync-embeddings', {});
  }

  static async importProducts(payload: ImportProductsPayload): Promise<ImportProductsResult> {
    return await ApiService.post<ImportProductsResult>('/product/import', payload);
  }
}
