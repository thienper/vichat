import { applyPaidOrder } from '../apply-paid-order';

describe('applyPaidOrder (shared helper used by webhook + manual confirm)', () => {
  // Tx giả lập — chỉ cần các method helper thực sự gọi tới.
  const makeTx = () => {
    const tenant = {
      findUnique: jest.fn(),
      update: jest.fn(),
    };
    const subscription = {
      create: jest.fn(),
      updateMany: jest.fn(),
    };
    const paymentOrder = {
      updateMany: jest.fn(),
    };
    return {
      tenant,
      subscription,
      paymentOrder,
      // Helper nhận Prisma.TransactionClient — cast any để test không kéo cả schema.
    } as any;
  };

  const baseTenant = {
    id: 'tenant-1',
    paidUntil: null,
    trialEndsAt: null,
    hasUsedTrial: false,
  };

  const baseOrder = {
    id: 'order-1',
    tenantId: 'tenant-1',
    packageId: 2,
    months: 1,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('cộng dồn từ now khi tenant không có paidUntil/trial', async () => {
    const tx = makeTx();
    tx.tenant.findUnique.mockResolvedValue(baseTenant);
    tx.tenant.update.mockImplementation(({ data }: any) => ({
      ...baseTenant,
      ...data,
    }));
    tx.subscription.create.mockResolvedValue({});
    tx.subscription.updateMany.mockResolvedValue({ count: 0 });
    tx.paymentOrder.updateMany.mockResolvedValue({ count: 0 });

    const now = new Date('2026-09-01T00:00:00Z');
    const result = await applyPaidOrder(tx, baseOrder, now);

    // paidUntil = now + 1 tháng
    const expected = new Date(now);
    expected.setMonth(expected.getMonth() + 1);
    expect(result.newEndDate.toISOString()).toBe(expected.toISOString());
    expect(tx.tenant.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'tenant-1' },
        data: expect.objectContaining({
          packageId: 2,
          paidUntil: expected,
          hasUsedTrial: true,
        }),
      }),
    );
  });

  it('cộng dồn months vào paidUntil còn hạn (không kẹp 90 ngày)', async () => {
    const tx = makeTx();
    const farFuture = new Date('2027-01-01T00:00:00Z'); // ~4 tháng từ now
    tx.tenant.findUnique.mockResolvedValue({ ...baseTenant, paidUntil: farFuture });
    tx.tenant.update.mockImplementation(({ data }: any) => ({ ...baseTenant, ...data }));
    tx.subscription.create.mockResolvedValue({});
    tx.subscription.updateMany.mockResolvedValue({ count: 0 });
    tx.paymentOrder.updateMany.mockResolvedValue({ count: 0 });

    const now = new Date('2026-09-01T00:00:00Z');
    const result = await applyPaidOrder(tx, baseOrder, now);

    const expected = new Date(farFuture);
    expected.setMonth(expected.getMonth() + 1);
    expect(result.newEndDate.toISOString()).toBe(expected.toISOString());
  });

  it('cancel tất cả paymentOrder pending khác của cùng tenant (trừ order hiện tại)', async () => {
    const tx = makeTx();
    tx.tenant.findUnique.mockResolvedValue(baseTenant);
    tx.tenant.update.mockImplementation(({ data }: any) => ({ ...baseTenant, ...data }));
    tx.subscription.create.mockResolvedValue({});
    tx.subscription.updateMany.mockResolvedValue({ count: 0 });
    tx.paymentOrder.updateMany.mockResolvedValue({ count: 2 });

    await applyPaidOrder(tx, baseOrder, new Date('2026-09-01T00:00:00Z'));

    expect(tx.paymentOrder.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          tenantId: 'tenant-1',
          status: 'pending',
          id: { not: 'order-1' },
        }),
        data: { status: 'cancelled' },
      }),
    );
  });

  it('set hasUsedTrial=true kể cả khi tenant đã có paidUntil', async () => {
    const tx = makeTx();
    const paidUntil = new Date('2026-09-15T00:00:00Z');
    tx.tenant.findUnique.mockResolvedValue({
      ...baseTenant,
      paidUntil,
      hasUsedTrial: false,
    });
    tx.tenant.update.mockImplementation(({ data }: any) => ({ ...baseTenant, ...data }));
    tx.subscription.create.mockResolvedValue({});
    tx.subscription.updateMany.mockResolvedValue({ count: 0 });
    tx.paymentOrder.updateMany.mockResolvedValue({ count: 0 });

    await applyPaidOrder(tx, baseOrder, new Date('2026-09-01T00:00:00Z'));

    expect(tx.tenant.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ hasUsedTrial: true }),
      }),
    );
  });

  it('tạo Subscription row với startDate=now và endDate=newEndDate', async () => {
    const tx = makeTx();
    tx.tenant.findUnique.mockResolvedValue(baseTenant);
    tx.tenant.update.mockImplementation(({ data }: any) => ({ ...baseTenant, ...data }));
    tx.subscription.create.mockResolvedValue({});
    tx.subscription.updateMany.mockResolvedValue({ count: 0 });
    tx.paymentOrder.updateMany.mockResolvedValue({ count: 0 });

    const now = new Date('2026-09-01T00:00:00Z');
    await applyPaidOrder(tx, baseOrder, now);

    expect(tx.subscription.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tenantId: 'tenant-1',
          packageId: 2,
          status: 'active',
          startDate: now,
        }),
      }),
    );
  });

  it('fallback về now khi paidUntil và trialEndsAt đều đã qua hoặc đã dùng trial', async () => {
    const tx = makeTx();
    tx.tenant.findUnique.mockResolvedValue({
      ...baseTenant,
      paidUntil: new Date('2020-01-01'),
      trialEndsAt: new Date('2020-01-01'),
      hasUsedTrial: true,
    });
    tx.tenant.update.mockImplementation(({ data }: any) => ({ ...baseTenant, ...data }));
    tx.subscription.create.mockResolvedValue({});
    tx.subscription.updateMany.mockResolvedValue({ count: 0 });
    tx.paymentOrder.updateMany.mockResolvedValue({ count: 0 });

    const now = new Date('2026-09-01T00:00:00Z');
    const result = await applyPaidOrder(tx, baseOrder, now);

    const expected = new Date(now);
    expected.setMonth(expected.getMonth() + 1);
    expect(result.newEndDate.toISOString()).toBe(expected.toISOString());
  });
});
