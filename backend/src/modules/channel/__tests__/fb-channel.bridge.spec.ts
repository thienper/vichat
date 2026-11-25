import { Channel } from '@prisma/client';
import { FbChannelBridge } from '../fb-bridge/fb-channel.bridge';
import { FbBridgeService } from '../fb-bridge/fb-bridge.service';

describe('FbChannelBridge.validateSession', () => {
  const bridge = new FbChannelBridge({} as FbBridgeService);
  const channel = { id: 'ch-1', uid: 'page-1', encryptedToken: 'tok' } as Channel;
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('trả false khi kênh không có token', async () => {
    await expect(bridge.validateSession({ ...channel, encryptedToken: null } as Channel)).resolves.toBe(false);
  });

  it('trả true khi Graph API trả page id hợp lệ', async () => {
    global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ id: 'page-1' }) } as Response);
    await expect(bridge.validateSession(channel)).resolves.toBe(true);
  });

  it('trả false khi Meta báo token lỗi (OAuthException 190)', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      json: async () => ({ error: { code: 190, error_subcode: 460 } }),
    } as Response);
    await expect(bridge.validateSession(channel)).resolves.toBe(false);
  });

  it('trả true khi lỗi mạng/timeout (không xác định được → không báo mất kết nối)', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network down'));
    await expect(bridge.validateSession(channel)).resolves.toBe(true);
  });
});
