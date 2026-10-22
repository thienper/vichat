import { StaffPerformanceService } from '../staff-performance.service';
import { ApiService } from '../api.service';

jest.mock('../api.service', () => ({ ApiService: { get: jest.fn() } }));

describe('StaffPerformanceService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('getSummary gửi preset', async () => {
    (ApiService.get as jest.Mock).mockResolvedValue({ staff: [] });
    await StaffPerformanceService.getSummary({ preset: '7d' });
    expect(ApiService.get).toHaveBeenCalledWith('/staff-performance?preset=7d');
  });

  it('getSummary custom gửi startDate/endDate', async () => {
    (ApiService.get as jest.Mock).mockResolvedValue({ staff: [] });
    await StaffPerformanceService.getSummary({ preset: 'custom', startDate: '2026-10-01', endDate: '2026-10-31' });
    expect(ApiService.get).toHaveBeenCalledWith(
      '/staff-performance?preset=custom&startDate=2026-10-01&endDate=2026-10-31',
    );
  });

  it('không gửi ngày khi preset không phải custom', async () => {
    (ApiService.get as jest.Mock).mockResolvedValue({ staff: [] });
    await StaffPerformanceService.getSummary({ preset: 'today', startDate: '2026-10-01', endDate: '2026-10-02' });
    expect(ApiService.get).toHaveBeenCalledWith('/staff-performance?preset=today');
  });

  it('getStaffCustomers encode staffId', async () => {
    (ApiService.get as jest.Mock).mockResolvedValue({ customers: [] });
    await StaffPerformanceService.getStaffCustomers('a/b', { preset: 'month' });
    expect(ApiService.get).toHaveBeenCalledWith('/staff-performance/a%2Fb/customers?preset=month');
  });

  it('propagate lỗi API', async () => {
    (ApiService.get as jest.Mock).mockRejectedValue(new Error('403'));
    await expect(StaffPerformanceService.getSummary({ preset: 'today' })).rejects.toThrow('403');
  });
});
