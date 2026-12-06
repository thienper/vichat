import { AutoKbService } from '../auto-kb/auto-kb.service';

describe('AutoKbService', () => {
  const makeService = (prismaOverrides: Record<string, any> = {}) => {
    const prisma: any = {
      tenantSetting: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
        create: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      aiConfig: { findUnique: jest.fn().mockResolvedValue(null), findMany: jest.fn().mockResolvedValue([]) },
      ...prismaOverrides,
    };
    const svc = new AutoKbService(prisma, {} as any, {} as any, {} as any, {} as any, {} as any);
    return { svc, prisma };
  };

  describe('parseFaqs', () => {
    const { svc } = makeService();

    it('đọc JSON nằm trong khối markdown', () => {
      const raw = 'Kết quả:\n```json\n[{"question":"Bảo hành bao lâu?","answer":"12 tháng chính hãng."}]\n```';
      expect(svc.parseFaqs(raw)).toEqual([{ question: 'Bảo hành bao lâu?', answer: '12 tháng chính hãng.' }]);
    });

    it('bỏ mục thiếu trường hoặc quá ngắn, trả [] khi JSON hỏng', () => {
      expect(svc.parseFaqs('[{"question":"ab","answer":"xx"},{"foo":1}]')).toEqual([]);
      expect(svc.parseFaqs('không có json')).toEqual([]);
      expect(svc.parseFaqs('[{"question": hỏng')).toEqual([]);
    });

    it('giới hạn tối đa 5 mục', () => {
      const items = Array.from({ length: 8 }, (_, i) => ({ question: `Câu hỏi số ${i}`, answer: `Đáp án số ${i}` }));
      expect(svc.parseFaqs(JSON.stringify(items))).toHaveLength(5);
    });
  });

  describe('normalize', () => {
    const { svc } = makeService();
    it('chuẩn hóa để so trùng câu hỏi', () => {
      expect(svc.normalize('  Bảo hành   bao lâu?? ')).toBe(svc.normalize('bảo hành bao lâu'));
    });
  });

  describe('runForTenant', () => {
    it('bỏ qua và báo lý do khi không chiếm được khóa (instance khác đang chạy)', async () => {
      const { svc, prisma } = makeService();
      prisma.tenantSetting.create.mockRejectedValue(new Error('unique'));
      prisma.tenantSetting.updateMany.mockResolvedValue({ count: 0 });

      const res = await svc.runForTenant('t1');
      expect(res.skippedReason).toMatch(/đang chạy/);
      expect(prisma.aiConfig.findUnique).not.toHaveBeenCalled();
    });

    it('báo thiếu API key, ghi lịch sử và nhả khóa', async () => {
      const { svc, prisma } = makeService();
      prisma.aiConfig.findUnique.mockResolvedValue({ encryptedApiKey: null });

      const res = await svc.runForTenant('t1', 'manual');
      expect(res.skippedReason).toMatch(/API key/);
      expect(prisma.tenantSetting.upsert).toHaveBeenCalledTimes(1);
      const saved = JSON.parse(prisma.tenantSetting.upsert.mock.calls[0][0].create.value);
      expect(saved.trigger).toBe('manual');
      // lần gọi updateMany cuối cùng là nhả khóa
      const lastCall = prisma.tenantSetting.updateMany.mock.calls.at(-1)[0];
      expect(lastCall.data.value).toBe('1970-01-01T00:00:00.000Z');
    });
  });
});
