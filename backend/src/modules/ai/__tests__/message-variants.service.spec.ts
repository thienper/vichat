import { BadGatewayException, BadRequestException, HttpException } from '@nestjs/common';
import { MessageVariantsService } from '../message-variants/message-variants.service';

jest.mock('../utils/ai-crypto.util', () => ({ decryptApiKey: jest.fn(() => 'plain-key') }));

describe('MessageVariantsService', () => {
  const base = 'Chào {ten}, shop tặng bạn mã SALE50 giảm 50% cho đơn đầu tiên. Xem tại https://shop.vn/sale nhé!';
  const good = (i: number) =>
    `Dạ {ten} ơi (${i === 0 ? 'bản đầu' : 'bản khác ' + 'x'.repeat(i)}), shop gửi mã SALE50 ưu đãi 50% cho đơn đầu tiên, xem https://shop.vn/sale nha bạn!`;

  let prisma: any;
  let provider: { generate: jest.Mock };
  let service: MessageVariantsService;

  const build = () => {
    provider = { generate: jest.fn() };
    prisma = {
      aiConfig: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ provider: 'claude', model: 'claude-x', encryptedApiKey: 'enc' }),
      },
    };
    service = new MessageVariantsService(prisma, provider as any, provider as any, provider as any, provider as any);
  };

  beforeEach(build);

  it('báo lỗi rõ ràng khi chưa cấu hình API key AI', async () => {
    prisma.aiConfig.findUnique.mockResolvedValue(null);
    await expect(service.generate('t1', { baseContent: base, count: 3 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(provider.generate).not.toHaveBeenCalled();
  });

  it('trả đủ số biến thể hợp lệ và loại biến thể mất {ten}/link/mã', async () => {
    provider.generate.mockResolvedValue({
      content: JSON.stringify([
        good(0),
        good(1),
        'Shop tặng bạn mã SALE50 giảm 50% cho đơn đầu tiên, xem https://shop.vn/sale nhé!', // thiếu {ten}
        'Dạ {ten} ơi, shop tặng bạn mã giảm 50% cho đơn đầu tiên, xem https://shop.vn/sale nhé!', // thiếu mã
        good(2),
      ]),
      totalCostUsd: 0.001,
    });

    const res = await service.generate('t1', { baseContent: base, count: 3, context: 'broadcast' });

    expect(res.variants).toHaveLength(3);
    expect(res.rejected).toHaveLength(2);
    expect(res.costUsd).toBeCloseTo(0.001);
    for (const v of res.variants) {
      expect(v).toContain('{ten}');
      expect(v).toContain('SALE50');
      expect(v).toContain('https://shop.vn/sale');
    }
    // Prompt gửi cho AI phải mang theo tin gốc
    expect(provider.generate.mock.calls[0][0].messages[0].content).toContain(base);
    expect(provider.generate.mock.calls[0][0].apiKey).toBe('plain-key');
  });

  it('gọi AI lần 2 để bù khi lần 1 thiếu', async () => {
    provider.generate
      .mockResolvedValueOnce({ content: JSON.stringify([good(0)]), totalCostUsd: 0.001 })
      .mockResolvedValueOnce({ content: JSON.stringify([good(1), good(2)]), totalCostUsd: 0.002 });

    const res = await service.generate('t1', { baseContent: base, count: 3 });

    expect(provider.generate).toHaveBeenCalledTimes(2);
    expect(res.variants).toHaveLength(3);
    expect(res.costUsd).toBeCloseTo(0.003);
    // Lần 2 phải nhắc AI các bản đã có để không trùng
    expect(provider.generate.mock.calls[1][0].messages[0].content).toContain(good(0));
  });

  it('chỉ trả tối đa `count` biến thể dù AI sinh dư', async () => {
    provider.generate.mockResolvedValue({
      content: JSON.stringify([good(0), good(1), good(2), good(3), good(4)]),
      totalCostUsd: 0,
    });
    const res = await service.generate('t1', { baseContent: base, count: 2 });
    expect(res.variants).toHaveLength(2);
  });

  it('báo lỗi khi AI lỗi hoặc không có biến thể hợp lệ nào', async () => {
    provider.generate.mockRejectedValue(new Error('quota exceeded'));
    await expect(service.generate('t1', { baseContent: base, count: 3 })).rejects.toBeInstanceOf(
      BadGatewayException,
    );

    build();
    provider.generate.mockResolvedValue({ content: 'xin lỗi tôi không làm được', totalCostUsd: 0 });
    await expect(service.generate('t1', { baseContent: base, count: 3 })).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('giới hạn tần suất: tối đa 10 lần / 10 phút / tenant', async () => {
    provider.generate.mockResolvedValue({ content: JSON.stringify([good(0)]), totalCostUsd: 0 });
    for (let i = 0; i < 10; i++) {
      await service.generate('t1', { baseContent: base, count: 2 });
    }
    await expect(service.generate('t1', { baseContent: base, count: 2 })).rejects.toBeInstanceOf(HttpException);
    // tenant khác không bị ảnh hưởng
    await expect(service.generate('t2', { baseContent: base, count: 2 })).resolves.toBeDefined();
  });
});
