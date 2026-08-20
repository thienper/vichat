import PaymentSettingsPage from '../page';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: jest.fn().mockReturnValue(null),
  }),
}));

// Mock services
jest.mock('@/services/payment.service', () => ({
  PaymentService: {
    getSubscription: jest.fn().mockResolvedValue({
      planName: 'free',
      description: 'Trải nghiệm cá nhân',
      expiresAt: '2/9/2026',
      daysRemaining: 13,
      monthlyPrice: 0,
      status: 'trial',
      packageId: null,
      hasUsedTrial: false,
    }),
    getInvoices: jest.fn().mockResolvedValue([]),
    getPackages: jest.fn().mockResolvedValue([
      { id: 1, name: 'free', priceMonthly: 0, maxZaloAccounts: 1, maxStaff: 1, featureFlags: {} },
      { id: 2, name: 'pro', priceMonthly: 2000, maxZaloAccounts: 5, maxStaff: -1, featureFlags: {} },
    ]),
    createOrder: jest.fn(),
    getOrderDetail: jest.fn(),
    cancelOrder: jest.fn(),
  },
}));

// Mock Topbar
jest.mock('@/components/layout/Topbar', () => {
  return function MockTopbar() {
    return <div data-testid="topbar">Topbar</div>;
  };
});

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: Object.assign(jest.fn(), {
    error: jest.fn(),
    success: jest.fn(),
  }),
}));

describe('PaymentSettingsPage Component', () => {
  it('exports component as a function', () => {
    expect(typeof PaymentSettingsPage).toBe('function');
  });
});
