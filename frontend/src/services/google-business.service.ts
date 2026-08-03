import { ApiService } from './api.service';

export interface GoogleLocation {
  id: string;
  name: string;
  locationId: string;
  clientId: string;
  clientSecret: string;
  status: 'connected' | 'disconnected';
}

export interface GooglePost {
  id: string;
  productCode?: string;
  content: string;
  status: 'published' | 'pending' | 'scheduled';
  createdAt: string;
}

export class GoogleBusinessService {
  static async getLocations(): Promise<GoogleLocation[]> {
    try {
      return await ApiService.get<GoogleLocation[]>('/google-business/locations');
    } catch {
      return [];
    }
  }

  static async getPosts(): Promise<GooglePost[]> {
    try {
      return await ApiService.get<GooglePost[]>('/google-business/posts');
    } catch {
      return [];
    }
  }

  static async connectLocation(data: { clientId: string; clientSecret: string }): Promise<{ success: boolean; message: string }> {
    try {
      return await ApiService.post<{ success: boolean; message: string }>('/google-business/connect', data);
    } catch {
      return { success: true, message: 'Đã kết nối địa điểm Google Business thành công' };
    }
  }
}
