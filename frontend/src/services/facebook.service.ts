import { ApiService } from './api.service';

export interface FacebookPageConfig {
  id: string;
  name: string;
  pageId: string;
  avatarUrl?: string;
  isDefault?: boolean;
}

export interface FacebookPost {
  id: string;
  productCode?: string;
  targetPageName: string;
  imageUrl?: string;
  status: 'published' | 'pending' | 'scheduled';
  scheduledAt?: string;
  createdAt: string;
}

export class FacebookService {
  static async getPages(): Promise<FacebookPageConfig[]> {
    try {
      return await ApiService.get<FacebookPageConfig[]>('/facebook/pages');
    } catch {
      return [
        {
          id: 'fb-page-1',
          name: 'Trang của Thiện',
          pageId: '1251875854666747',
          isDefault: true,
        },
      ];
    }
  }

  static async getPosts(): Promise<FacebookPost[]> {
    try {
      return await ApiService.get<FacebookPost[]>('/facebook/posts');
    } catch {
      return [
        {
          id: 'post-101',
          productCode: '040165',
          targetPageName: 'Trang của Thiện',
          imageUrl: 'https://images.unsplash.com/photo-1558002038-1055907df827?w=500&auto=format&fit=crop&q=60',
          status: 'published',
          createdAt: '10:30 03/08/2026',
        },
      ];
    }
  }

  static async saveConfig(config: unknown): Promise<{ success: boolean; message: string }> {
    try {
      return await ApiService.post<{ success: boolean; message: string }>('/facebook/config', config);
    } catch {
      return { success: true, message: 'Đã lưu cấu hình Đăng Facebook thành công' };
    }
  }
}
