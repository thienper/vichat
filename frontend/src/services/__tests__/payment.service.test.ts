import { PaymentService } from '../payment.service';
import { ApiService } from '../api.service';

jest.mock('../api.service', () => ({
  ApiService: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe('PaymentService Frontend Client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('getPackages calls /payment/packages', async () => {
    const mockPkgs = [
      { id: 1, name: 'free', priceMonthly: 0, maxZaloAccounts: 1, maxStaff: 1, featureFlags: {} },
      { id: 2, name: 'pro', priceMonthly: 2000, maxZaloAccounts: 5, maxStaff: -1, featureFlags: {} },
    ];
    (ApiService.get as jest.Mock).mockResolvedValue(mockPkgs);

    const result = await PaymentService.getPackages();

    expect(ApiService.get).toHaveBeenCalledWith('/payment/packages');
    expect(result).toEqual(mockPkgs);
  });

  it('getSubscription calls /payment/subscription', async () => {
    const mockSub = {
      planName: 'free',
      description: 'Trải nghiệm cá nhân',
      expiresAt: '2/9/2026',
      daysRemaining: 13,
      monthlyPrice: 0,
      status: 'trial',
      packageId: null,
      hasUsedTrial: false,
    };
    (ApiService.get as jest.Mock).mockResolvedValue(mockSub);

    const result = await PaymentService.getSubscription();

    expect(ApiService.get).toHaveBeenCalledWith('/payment/subscription');
    expect(result.status).toBe('trial');
    expect(result.daysRemaining).toBe(13);
  });

  it('createOrder calls /payment/create-order with payload', async () => {
    const mockOrder = {
      orderId: 'order-1',
      orderCode: 'VC12345678',
      amount: 4000,
      qrUrl: 'https://qr.example.com',
      bankName: 'MBBank',
      accountNumber: '0123456789',
      accountName: 'VICHAT SAAS',
      expiresAt: '2026-08-20T12:30:00Z',
    };
    (ApiService.post as jest.Mock).mockResolvedValue(mockOrder);

    const result = await PaymentService.createOrder(2, 2, 'upgrade');

    expect(ApiService.post).toHaveBeenCalledWith('/payment/create-order', {
      packageId: 2,
      months: 2,
      type: 'upgrade',
    });
    expect(result).toEqual(mockOrder);
  });
});
