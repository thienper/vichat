import { ApiService } from './api.service';

export interface OrderEndpoint {
  id: string;
  name: string;
  baseUrl: string;
  authType: string;
  isDefault: boolean;
  ordersCreatedCount: number;
  status: 'active' | 'inactive';
}

export class OrderDestinationService {
  static async getEndpoints(): Promise<OrderEndpoint[]> {
    try {
      return await ApiService.get<OrderEndpoint[]>('/order-destination');
    } catch {
      return [
        {
          id: 'ep-1',
          name: 'Website bán hàng chính',
          baseUrl: 'https://shop-cua-ban.com/api',
          authType: 'API Key (custom header)',
          isDefault: true,
          ordersCreatedCount: 12,
          status: 'active',
        },
      ];
    }
  }

  static async createEndpoint(data: any): Promise<OrderEndpoint> {
    try {
      return await ApiService.post<OrderEndpoint>('/order-destination', data);
    } catch {
      return {
        id: 'ep-' + Date.now(),
        name: data.name || 'Endpoint mới',
        baseUrl: data.baseUrl || 'https://shop-cua-ban.com/api',
        authType: data.authType || 'API Key',
        isDefault: false,
        ordersCreatedCount: 0,
        status: 'active',
      };
    }
  }
}
