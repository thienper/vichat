import { ApiService } from './api.service';

export interface ProductAttribute {
  name: string;
  value: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  price: number;
  originalPrice?: number;
  ownerAccount: string;
  imageCount: number;
  imageUrl?: string;
  isFeatured: boolean; // AI Priority
  isSelling: boolean;
  sharingScope: 'private' | 'company';
  categoryGroup?: string;
  unlockFeatures?: string[];
  customAttributes?: ProductAttribute[];
}

export class ProductService {
  static async getProducts(): Promise<Product[]> {
    try {
      return await ApiService.get<Product[]>('/product');
    } catch {
      // Mock data matching the design in user image
      return [
        {
          id: 'prod-1',
          code: '040165',
          name: 'VIP Ổ khoá',
          price: 300000,
          originalPrice: 450000,
          ownerAccount: 'Chí Thiện 🔥',
          imageCount: 1,
          imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=500&auto=format&fit=crop&q=60',
          isFeatured: true,
          isSelling: true,
          sharingScope: 'private',
          categoryGroup: 'Khóa thông minh',
          unlockFeatures: ['Vân tay', 'Mật mã', 'Thẻ từ'],
          customAttributes: [{ name: 'Bảo hành', value: '24 tháng' }],
        },
        {
          id: 'prod-2',
          code: 'SP002',
          name: 'Khóa Cửa Vân Tay Face 3D Premium',
          price: 1200000,
          originalPrice: 1500000,
          ownerAccount: 'Nguyen Thi Ha',
          imageCount: 3,
          imageUrl: 'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=500&auto=format&fit=crop&q=60',
          isFeatured: true,
          isSelling: true,
          sharingScope: 'company',
          categoryGroup: 'Khóa cao cấp',
          unlockFeatures: ['Vân tay', 'Face 3D', 'App điện thoại mở từ xa +1tr'],
          customAttributes: [{ name: 'Chất liệu', value: 'Hợp kim nhôm nguyên khối' }],
        },
        {
          id: 'prod-3',
          code: 'SP003',
          name: 'Bộ Camera An Ninh AI 360',
          price: 850000,
          originalPrice: 1100000,
          ownerAccount: 'Trang của Thiện',
          imageCount: 2,
          imageUrl: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=500&auto=format&fit=crop&q=60',
          isFeatured: false,
          isSelling: true,
          sharingScope: 'company',
          categoryGroup: 'Thiết bị an ninh',
          unlockFeatures: ['App điện thoại cài đặt'],
          customAttributes: [{ name: 'Độ phân giải', value: '2K UltraHD' }],
        },
      ];
    }
  }

  static async createProduct(product: Partial<Product>): Promise<Product> {
    try {
      return await ApiService.post<Product>('/product', product);
    } catch {
      return {
        id: 'prod-' + Date.now(),
        code: product.code || 'SP00' + Math.floor(Math.random() * 90),
        name: product.name || 'Sản phẩm mới',
        price: product.price || 0,
        originalPrice: product.originalPrice || 0,
        ownerAccount: product.ownerAccount || 'Chí Thiện 🔥',
        imageCount: product.imageCount || 1,
        imageUrl: product.imageUrl || 'https://images.unsplash.com/photo-1558002038-1055907df827?w=500&auto=format&fit=crop&q=60',
        isFeatured: !!product.isFeatured,
        isSelling: true,
        sharingScope: product.sharingScope || 'private',
        categoryGroup: product.categoryGroup || 'Khác',
        unlockFeatures: product.unlockFeatures || [],
        customAttributes: product.customAttributes || [],
      };
    }
  }
}
