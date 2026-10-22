import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../../infra/prisma.service';
import { StaffPerformanceService } from '../staff-performance.service';
import { resolveDateRange } from '../staff-performance.util';

describe('resolveDateRange', () => {
  // 2026-10-22 12:00 giờ VN = 05:00 UTC
  const now = new Date('2026-10-22T05:00:00.000Z');

  it('today → 00:00 VN hôm nay đến 00:00 VN ngày mai', () => {
    const r = resolveDateRange('today', undefined, undefined, now);
    expect(r.from.toISOString()).toBe('2026-10-21T17:00:00.000Z');
    expect(r.to.toISOString()).toBe('2026-10-22T17:00:00.000Z');
  });

  it('7d → gồm 7 ngày tính cả hôm nay', () => {
    const r = resolveDateRange('7d', undefined, undefined, now);
    expect(r.from.toISOString()).toBe('2026-10-15T17:00:00.000Z');
    expect(r.to.toISOString()).toBe('2026-10-22T17:00:00.000Z');
  });

  it('month → từ mùng 1 giờ VN', () => {
    const r = resolveDateRange('month', undefined, undefined, now);
    expect(r.from.toISOString()).toBe('2026-09-30T17:00:00.000Z');
  });

  it('custom → gồm cả ngày kết thúc', () => {
    const r = resolveDateRange('custom', '2026-10-01', '2026-10-03', now);
    expect(r.from.toISOString()).toBe('2026-09-30T17:00:00.000Z');
    expect(r.to.toISOString()).toBe('2026-10-03T17:00:00.000Z');
  });

  it('custom thiếu ngày → BadRequest', () => {
    expect(() => resolveDateRange('custom', '2026-10-01', undefined, now)).toThrow(BadRequestException);
  });

  it('custom endDate < startDate → BadRequest', () => {
    expect(() => resolveDateRange('custom', '2026-10-05', '2026-10-01', now)).toThrow(BadRequestException);
  });

  it('custom ngày không tồn tại → BadRequest', () => {
    expect(() => resolveDateRange('custom', '2026-02-31', '2026-03-05', now)).toThrow(BadRequestException);
  });

  it('custom quá 366 ngày → BadRequest', () => {
    expect(() => resolveDateRange('custom', '2024-01-01', '2026-01-01', now)).toThrow(BadRequestException);
  });
});

describe('StaffPerformanceService', () => {
  let service: StaffPerformanceService;

  const prisma = {
    user: { findMany: jest.fn() },
    assignmentHistory: { findMany: jest.fn() },
    message: { groupBy: jest.fn() },
    order: { findMany: jest.fn() },
    conversation: { findMany: jest.fn() },
  };

  const users = [
    { id: 'owner', displayName: 'Chủ', username: 'owner', avatarUrl: null, isActive: true, role: { name: 'orgadmin' } },
    { id: 's1', displayName: 'An', username: 'an', avatarUrl: null, isActive: true, role: { name: 'staff' } },
    { id: 's2', displayName: 'Bình', username: 'binh', avatarUrl: null, isActive: true, role: { name: 'staff' } },
    { id: 's3', displayName: 'Cường', username: 'cuong', avatarUrl: null, isActive: false, role: { name: 'staff' } },
  ];

  const conv = (id: string, assignedUserId: string | null, name = `KH ${id}`) => ({
    id,
    platform: 'zalo',
    title: null,
    avatarUrl: null,
    assignedUserId,
    customer: { id: `cust-${id}`, name, phone: '0900000000', avatarUrl: null },
  });

  const order = (over: Record<string, unknown>) => ({
    id: 'o1',
    orderCode: 'DH-1',
    conversationId: null,
    customerId: null,
    customerName: 'KH',
    customerPhone: '090',
    finalAmount: 1000,
    totalAmount: 1000,
    status: 'COMPLETED',
    source: 'STAFF',
    createdById: null,
    assignedStaffId: null,
    createdAt: new Date('2026-10-22T03:00:00.000Z'),
    ...over,
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    prisma.user.findMany.mockResolvedValue(users);
    prisma.assignmentHistory.findMany.mockResolvedValue([]);
    prisma.message.groupBy.mockResolvedValue([]);
    prisma.order.findMany.mockResolvedValue([]);
    prisma.conversation.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [StaffPerformanceService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(StaffPerformanceService);
  });

  it('trả về danh sách rỗng khi không có hoạt động (ẩn NV đã khóa)', async () => {
    const res = await service.getSummary('t1', { preset: 'today' });
    expect(res.staff.map((s) => s.staffId)).toEqual(expect.arrayContaining(['owner', 's1', 's2']));
    expect(res.staff.find((s) => s.staffId === 's3')).toBeUndefined();
    expect(res.totals.orders).toBe(0);
    expect(prisma.conversation.findMany).not.toHaveBeenCalled();
  });

  it('quy kết khách theo lịch sử giao và tin nhắn outbound của NV phụ trách', async () => {
    prisma.assignmentHistory.findMany.mockResolvedValue([
      { toUserId: 's1', conversationId: 'c1', createdAt: new Date('2026-10-22T01:00:00.000Z') },
    ]);
    prisma.message.groupBy.mockResolvedValue([
      { conversationId: 'c1', _count: { _all: 5 }, _max: { createdAt: new Date('2026-10-22T04:00:00.000Z') } },
      { conversationId: 'c2', _count: { _all: 2 }, _max: { createdAt: new Date('2026-10-22T02:00:00.000Z') } },
      { conversationId: 'c3', _count: { _all: 9 }, _max: { createdAt: new Date('2026-10-22T02:00:00.000Z') } },
    ]);
    prisma.conversation.findMany.mockResolvedValue([conv('c1', 's1'), conv('c2', 's2'), conv('c3', null)]);

    const res = await service.getSummary('t1', { preset: 'today' });
    expect(res.staff.find((s) => s.staffId === 's1')?.caredCustomers).toBe(1);
    expect(res.staff.find((s) => s.staffId === 's2')?.caredCustomers).toBe(1);
    expect(res.totals.caredCustomers).toBe(2); // c3 không có người phụ trách

    const detail = await service.getStaffDetail('t1', 's1', { preset: 'today' });
    expect(detail.customers).toHaveLength(1);
    expect(detail.summary).toMatchObject({ staffId: 's1', caredCustomers: 1, orders: 0 });
    expect(detail.customers[0]).toMatchObject({ conversationId: 'c1', outboundCount: 5, hasOrder: false });
  });

  it('đơn do NV tạo tính cho người tạo; đơn AI tính cho NV phụ trách hội thoại', async () => {
    prisma.assignmentHistory.findMany.mockResolvedValue([
      { toUserId: 's1', conversationId: 'c1', createdAt: new Date('2026-10-22T01:00:00.000Z') },
      { toUserId: 's2', conversationId: 'c2', createdAt: new Date('2026-10-22T01:00:00.000Z') },
    ]);
    prisma.conversation.findMany.mockResolvedValue([conv('c1', 's1'), conv('c2', 's2')]);
    prisma.order.findMany.mockResolvedValue([
      order({ id: 'o1', conversationId: 'c1', createdById: 's1', finalAmount: 500 }),
      order({ id: 'o2', conversationId: 'c2', createdById: null, source: 'AI', finalAmount: 700 }),
    ]);

    const res = await service.getSummary('t1', { preset: 'today' });
    const s1 = res.staff.find((s) => s.staffId === 's1');
    const s2 = res.staff.find((s) => s.staffId === 's2');
    expect(s1).toMatchObject({ orders: 1, revenue: 500, completedRevenue: 500, orderedCustomers: 1, conversionRate: 100 });
    expect(s2).toMatchObject({ orders: 1, revenue: 700 });
  });

  it('đơn do chủ tạo hộ tính cho NV phụ trách hội thoại', async () => {
    prisma.conversation.findMany.mockResolvedValue([conv('c1', 's2')]);
    prisma.order.findMany.mockResolvedValue([order({ conversationId: 'c1', createdById: 'owner' })]);

    const res = await service.getSummary('t1', { preset: 'today' });
    expect(res.staff.find((s) => s.staffId === 's2')?.orders).toBe(1);
    expect(res.staff.find((s) => s.staffId === 'owner')?.orders).toBe(0);
  });

  it('đơn đã hủy không tính công và không tính là khách đã ra đơn', async () => {
    prisma.conversation.findMany.mockResolvedValue([conv('c1', 's1')]);
    prisma.order.findMany.mockResolvedValue([
      order({ id: 'o1', conversationId: 'c1', createdById: 's1', status: 'CANCELLED' }),
    ]);

    const res = await service.getSummary('t1', { preset: 'today' });
    expect(res.staff.find((s) => s.staffId === 's1')).toMatchObject({
      caredCustomers: 1,
      orderedCustomers: 0,
      orders: 0,
      cancelledOrders: 1,
      revenue: 0,
    });
    const detail = await service.getStaffDetail('t1', 's1', { preset: 'today' });
    expect(detail.customers[0].hasOrder).toBe(false);
    expect(detail.customers[0].orders[0].countable).toBe(false);
  });

  it('đơn chưa hoàn thành tính vào doanh thu nhưng không vào completedRevenue; fallback totalAmount', async () => {
    prisma.conversation.findMany.mockResolvedValue([conv('c1', 's1')]);
    prisma.order.findMany.mockResolvedValue([
      order({ id: 'o1', conversationId: 'c1', createdById: 's1', status: 'SHIPPING', finalAmount: 0, totalAmount: 900 }),
    ]);
    const res = await service.getSummary('t1', { preset: 'today' });
    expect(res.staff.find((s) => s.staffId === 's1')).toMatchObject({ revenue: 900, completedRevenue: 0 });
  });

  it('getStaffDetail ném NotFound khi nhân viên không thuộc tenant', async () => {
    await expect(service.getStaffDetail('t1', 'ghost', { preset: 'today' })).rejects.toThrow(NotFoundException);
  });

  it('scope mọi query theo tenantId', async () => {
    await service.getSummary('tenant-x', { preset: '7d' });
    expect(prisma.user.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { tenantId: 'tenant-x' } }));
    expect(prisma.order.findMany.mock.calls[0][0].where.tenantId).toBe('tenant-x');
    expect(prisma.assignmentHistory.findMany.mock.calls[0][0].where.tenantId).toBe('tenant-x');
  });
});
