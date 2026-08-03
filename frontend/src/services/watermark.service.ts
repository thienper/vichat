import { ApiService } from './api.service';

export interface WatermarkItem {
  id: string;
  name: string;
  type: 'text' | 'logo';
  position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center' | 'repeat';
  positionLabel: string;
  text?: string;
  color?: string;
  opacity: number; // percentage 0-100
  size: number; // percentage 10-100
  margin?: number;
  isActive: boolean;
  defaultAccounts?: string[];
  logoUrl?: string;
}

export interface IndustryWatermarkTemplate {
  id: string;
  name: string;
  category: string;
  text: string;
  position: WatermarkItem['position'];
  positionLabel: string;
  opacity: number;
  size: number;
}

export class WatermarkService {
  static async getWatermarks(): Promise<WatermarkItem[]> {
    try {
      return await ApiService.get<WatermarkItem[]>('/watermark');
    } catch {
      return [
        {
          id: 'wm-1',
          name: 'Lặp toàn ảnh (rất mờ)',
          type: 'text',
          position: 'repeat',
          positionLabel: 'Lặp toàn ảnh',
          text: '@ SHOP',
          color: '#ffffff',
          opacity: 14,
          size: 18,
          margin: 24,
          isActive: true,
        },
        {
          id: 'wm-2',
          name: 'Chống sao chép (giữa, mờ)',
          type: 'text',
          position: 'center',
          positionLabel: 'Giữa ảnh',
          text: 'BẢN QUYỀN',
          color: '#ffffff',
          opacity: 22,
          size: 60,
          margin: 24,
          isActive: true,
        },
        {
          id: 'wm-3',
          name: 'Chính hãng — Bảo hành',
          type: 'text',
          position: 'top-right',
          positionLabel: 'Góc phải trên',
          text: 'CHÍNH HÃNG - BẢO HÀNH',
          color: '#fbbf24',
          opacity: 75,
          size: 32,
          margin: 24,
          isActive: true,
        },
        {
          id: 'wm-4',
          name: 'Tên shop (góc trái dưới)',
          type: 'text',
          position: 'bottom-left',
          positionLabel: 'Góc trái dưới',
          text: 'SHOP CỦA BẠN',
          color: '#ffffff',
          opacity: 70,
          size: 30,
          margin: 24,
          isActive: true,
        },
        {
          id: 'wm-5',
          name: 'Tên shop + SDT (góc phải dưới)',
          type: 'text',
          position: 'bottom-right',
          positionLabel: 'Góc phải dưới',
          text: 'SHOP CỦA BẠN · 0900.000.000',
          color: '#ffffff',
          opacity: 80,
          size: 38,
          margin: 24,
          isActive: true,
        },
      ];
    }
  }

  static getIndustryTemplates(): IndustryWatermarkTemplate[] {
    return [
      {
        id: 'tpl-wm-1',
        name: 'Khóa cửa / Két sắt — chính hãng',
        category: 'Khóa cửa',
        text: 'TÊN SHOP · SỐ ĐIỆN THOẠI',
        position: 'bottom-right',
        positionLabel: 'Góc phải dưới',
        opacity: 80,
        size: 35,
      },
      {
        id: 'tpl-wm-2',
        name: 'Nội thất — sang trọng',
        category: 'Nội thất',
        text: 'TÊN SHOP · SỐ ĐIỆN THOẠI',
        position: 'bottom-right',
        positionLabel: 'Góc phải dưới',
        opacity: 75,
        size: 30,
      },
      {
        id: 'tpl-wm-3',
        name: 'Thời trang — tên brand',
        category: 'Thời trang',
        text: 'TÊN THƯƠNG HIỆU',
        position: 'top-left',
        positionLabel: 'Góc trái trên',
        opacity: 70,
        size: 28,
      },
      {
        id: 'tpl-wm-4',
        name: 'Mỹ phẩm — chính hãng',
        category: 'Mỹ phẩm',
        text: 'CHÍNH HÃNG · TÊN SHOP',
        position: 'top-right',
        positionLabel: 'Góc phải trên',
        opacity: 85,
        size: 32,
      },
      {
        id: 'tpl-wm-5',
        name: 'Điện máy / Công nghệ',
        category: 'Công nghệ',
        text: 'TÊN SHOP · BẢO HÀNH',
        position: 'bottom-right',
        positionLabel: 'Góc phải dưới',
        opacity: 80,
        size: 35,
      },
      {
        id: 'tpl-wm-6',
        name: 'F&B / Quán ăn',
        category: 'Nhà hàng',
        text: 'TÊN QUÁN · SỐ ĐIỆN THOẠI',
        position: 'bottom-left',
        positionLabel: 'Góc trái dưới',
        opacity: 75,
        size: 30,
      },
    ];
  }
}
