import { AiService } from '../ai.service';
import { ApiService } from '../api.service';

jest.mock('../api.service');

describe('Frontend AiService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch AI config successfully', async () => {
    const mockConfig = {
      masterEnabled: true,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      autoReplyLevel: 'L1',
    };

    (ApiService.get as jest.Mock).mockResolvedValue(mockConfig);

    const config = await AiService.getConfig();
    expect(config.masterEnabled).toBe(true);
    expect(config.provider).toBe('gemini');
    expect(ApiService.get).toHaveBeenCalledWith('/ai/config');
  });

  it('should test API key successfully', async () => {
    const mockResponse = { success: true, latencyMs: 120 };
    (ApiService.post as jest.Mock).mockResolvedValue(mockResponse);

    const result = await AiService.testApiKey('gemini', 'AIzaSyTestKey', 'gemini-2.5-flash');
    expect(result.success).toBe(true);
    expect(result.latencyMs).toBe(120);
    expect(ApiService.post).toHaveBeenCalledWith('/ai/test-key', {
      provider: 'gemini',
      apiKey: 'AIzaSyTestKey',
      model: 'gemini-2.5-flash',
    });
  });

  it('should call sandbox chat endpoint', async () => {
    const mockChatRes = {
      reply: 'Dạ bên em có mẫu khóa K30 ạ',
      productCards: [{ id: 'p1', name: 'Khóa K30', price: 2000000 }],
      isHandoverTriggered: false,
    };
    (ApiService.post as jest.Mock).mockResolvedValue(mockChatRes);

    const result = await AiService.sandboxChat({
      message: 'Tư vấn khóa',
      history: [],
      overrideProvider: 'gemini',
    });

    expect(result.reply).toContain('khóa K30');
    expect(result.productCards).toHaveLength(1);
    expect(ApiService.post).toHaveBeenCalledWith('/ai/sandbox', expect.any(Object));
  });
});
