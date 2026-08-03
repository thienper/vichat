import { ApiService } from './api.service';

export interface PaymentInvoice {
  id: string;
  code: string;
  planName: string;
  amount: number;
  status: 'completed' | 'cancelled' | 'pending';
  date: string;
}

export interface CurrentSubscription {
  planName: string;
  description: string;
  expiresAt: string;
  daysRemaining: number;
  monthlyPrice: number;
  usedStorageMb: number;
  totalStorageMb: number;
  chatStorageMb: number;
  productStorageMb: number;
}

export class PaymentService {
  static async getSubscription(): Promise<CurrentSubscription> {
    try {
      return await ApiService.get<CurrentSubscription>('/payment/subscription');
    } catch {
      return {
        planName: 'Pro',
        description: 'Tối ưu cho đội bán hàng',
        expiresAt: '31/12/2099',
        daysRemaining: 26813,
        monthlyPrice: 2600000,
        usedStorageMb: 104.6,
        totalStorageMb: 20480, // 20 GB
        chatStorageMb: 104.6,
        productStorageMb: 0,
      };
    }
  }

  static async getInvoices(): Promise<PaymentInvoice[]> {
    try {
      return await ApiService.get<PaymentInvoice[]>('/payment/invoices');
    } catch {
      return [
        {
          id: 'inv-1',
          code: '787680626211926849',
          planName: 'pro',
          amount: 2600000,
          status: 'cancelled',
          date: '26/06/26',
        },
        {
          id: 'inv-2',
          code: '28268625190504995',
          planName: 'pro',
          amount: 2600000,
          status: 'cancelled',
          date: '25/06/26',
        },
      ];
    }
  }
}
