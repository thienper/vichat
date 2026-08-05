import { CustomerService } from '../customer.service';
import { ApiService } from '../api.service';

// Mock ApiService
jest.mock('../api.service', () => ({
  ApiService: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('CustomerService Frontend', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCustomers', () => {
    it('should call ApiService.get with query parameters', async () => {
      const mockResponse = {
        customers: [],
        total: 0,
        page: 1,
        limit: 50,
        countsByStage: { all: 0, new: 0, contacted: 0, interested: 0, quoted: 0, closed: 0, lost: 0 },
      };
      (ApiService.get as jest.Mock).mockResolvedValue(mockResponse);

      const result = await CustomerService.getCustomers({ stage: 'quoted' });

      expect(ApiService.get).toHaveBeenCalledWith('/customer?stage=quoted');
      expect(result).toEqual(mockResponse);
    });
  });

  describe('addNote & deleteNote', () => {
    it('should call ApiService.post for adding a note', async () => {
      const mockNote = { id: 'note-1', content: 'Test note', createdBy: 'User 1', createdAt: '2026-08-05' };
      (ApiService.post as jest.Mock).mockResolvedValue(mockNote);

      const result = await CustomerService.addNote('cust-1', 'Test note');

      expect(ApiService.post).toHaveBeenCalledWith('/customer/cust-1/notes', { content: 'Test note' });
      expect(result).toEqual(mockNote);
    });

    it('should call ApiService.delete for deleting a note', async () => {
      const mockRes = { success: true, message: 'Đã xóa' };
      (ApiService.delete as jest.Mock).mockResolvedValue(mockRes);

      const result = await CustomerService.deleteNote('cust-1', 'note-1');

      expect(ApiService.delete).toHaveBeenCalledWith('/customer/cust-1/notes/note-1');
      expect(result).toEqual(mockRes);
    });
  });

  describe('Customer Groups (Audience Groups)', () => {
    it('should call ApiService.get for fetching customer groups', async () => {
      const mockGroups = [{ id: 'group-1', name: 'VIP Group', count: 5, color: '#086AD8', createdAt: '2026-08-05' }];
      (ApiService.get as jest.Mock).mockResolvedValue(mockGroups);

      const result = await CustomerService.getCustomerGroups();

      expect(ApiService.get).toHaveBeenCalledWith('/customer/groups');
      expect(result).toEqual(mockGroups);
    });

    it('should call ApiService.post for creating a customer group', async () => {
      const mockGroup = { id: 'group-1', name: 'New Group', count: 2, color: '#086AD8', createdAt: '2026-08-05' };
      (ApiService.post as jest.Mock).mockResolvedValue(mockGroup);

      const result = await CustomerService.createCustomerGroup({ name: 'New Group', pipelineStage: 'quoted' });

      expect(ApiService.post).toHaveBeenCalledWith('/customer/groups', { name: 'New Group', pipelineStage: 'quoted' });
      expect(result).toEqual(mockGroup);
    });
  });
});
