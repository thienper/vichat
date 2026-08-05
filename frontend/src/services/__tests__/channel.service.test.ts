import { ChannelService, ChannelItem } from '../channel.service';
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

describe('ChannelService Frontend', () => {
  const mockChannel: ChannelItem = {
    id: 'channel-1',
    tenantId: 'tenant-1',
    platform: 'zalo',
    name: 'Zalo Shop',
    uid: 'zalo_uid_1',
    isConnected: true,
    receiveMessages: true,
    receiveGroupMessages: true,
    aiEnabled: false,
    createdAt: '2026-08-05T00:00:00.000Z',
    updatedAt: '2026-08-05T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('toggleReceiveGroup', () => {
    it('should call ApiService.patch with /channel/:id/toggle-receive-group payload', async () => {
      const updatedChannel = { ...mockChannel, receiveGroupMessages: false };
      (ApiService.patch as jest.Mock).mockResolvedValue(updatedChannel);

      const result = await ChannelService.toggleReceiveGroup('channel-1', false);

      expect(ApiService.patch).toHaveBeenCalledWith('/channel/channel-1/toggle-receive-group', {
        receiveGroupMessages: false,
      });
      expect(result.receiveGroupMessages).toBe(false);
    });

    it('should handle toggle receive group messages when receiveGroupMessages is true', async () => {
      const updatedChannel = { ...mockChannel, receiveGroupMessages: true };
      (ApiService.patch as jest.Mock).mockResolvedValue(updatedChannel);

      const result = await ChannelService.toggleReceiveGroup('channel-1', true);

      expect(ApiService.patch).toHaveBeenCalledWith('/channel/channel-1/toggle-receive-group', {
        receiveGroupMessages: true,
      });
      expect(result.receiveGroupMessages).toBe(true);
    });
  });
});
