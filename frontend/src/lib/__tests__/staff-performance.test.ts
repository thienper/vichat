import { buildCommissionCsv, calcCommission, inboxLink, isOrgOwner } from '../staff-performance';
import type { StaffPerformanceSummaryItem } from '@/services/staff-performance.service';

const staffItem = (over: Partial<StaffPerformanceSummaryItem> = {}): StaffPerformanceSummaryItem => ({
  staffId: 's1',
  name: 'An',
  avatarUrl: null,
  role: 'staff',
  isActive: true,
  caredCustomers: 10,
  orderedCustomers: 4,
  orders: 5,
  cancelledOrders: 1,
  revenue: 5_000_000,
  completedRevenue: 4_000_000,
  conversionRate: 40,
  ...over,
});

describe('isOrgOwner', () => {
  it('chỉ orgadmin là chủ doanh nghiệp', () => {
    expect(isOrgOwner({ role: 'orgadmin' })).toBe(true);
    expect(isOrgOwner({ role: 'ORGADMIN' })).toBe(true);
    expect(isOrgOwner({ role: 'manager' })).toBe(false);
    expect(isOrgOwner({ role: 'staff' })).toBe(false);
    expect(isOrgOwner({ role: 'admin' })).toBe(false);
    expect(isOrgOwner(null)).toBe(false);
    expect(isOrgOwner({})).toBe(false);
  });
});

describe('calcCommission', () => {
  it('tính theo %, làm tròn', () => {
    expect(calcCommission(4_000_000, 5)).toBe(200_000);
    expect(calcCommission(333, 1)).toBe(3);
  });
  it('kẹp tỷ lệ 0–100 và xử lý NaN', () => {
    expect(calcCommission(1000, -5)).toBe(0);
    expect(calcCommission(1000, 500)).toBe(1000);
    expect(calcCommission(1000, NaN)).toBe(0);
  });
});

describe('buildCommissionCsv', () => {
  it('có BOM, header và dòng dữ liệu kèm hoa hồng', () => {
    const csv = buildCommissionCsv([staffItem()], 5);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    const lines = csv.slice(1).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('Hoa hồng (5%)');
    expect(lines[1]).toBe('An,10,4,40,5,5000000,4000000,200000');
  });
  it('escape dấu phẩy và ngoặc kép trong tên', () => {
    const csv = buildCommissionCsv([staffItem({ name: 'Nguyễn, "A"' })], 0);
    expect(csv).toContain('"Nguyễn, ""A"""');
  });
});

describe('inboxLink', () => {
  it('trỏ đúng hội thoại', () => {
    expect(inboxLink('abc-1')).toBe('/dashboard/inbox?conversationId=abc-1');
  });
});

import {
  DEFAULT_CUSTOMER_FILTERS,
  buildCustomersCsv,
  filterCustomers,
  paginate,
  sortCustomers,
} from '../staff-performance';
import type { StaffCustomerItem } from '@/services/staff-performance.service';

const cust = (over: Partial<StaffCustomerItem> = {}): StaffCustomerItem => ({
  key: 'k',
  conversationId: 'c',
  customerId: 'x',
  customerName: 'Ngọc Hân',
  customerPhone: '0912345678',
  customerAvatar: null,
  platform: 'zalo',
  firstAssignedAt: null,
  lastActivityAt: '2026-10-22T05:00:00.000Z',
  outboundCount: 3,
  hasOrder: false,
  orderRevenue: 0,
  orders: [],
  ...over,
});
const order = (over: Record<string, unknown> = {}) => ({
  id: 'o', orderCode: 'DH-AB12', amount: 100, status: 'COMPLETED', source: 'STAFF', createdAt: '', countable: true, ...over,
});

describe('filterCustomers', () => {
  const list = [
    cust({ key: '1', customerName: 'Ngọc Hân', hasOrder: true, orderRevenue: 100, orders: [order()] }),
    cust({ key: '2', customerName: 'Minh', customerPhone: '0999', platform: 'facebook' }),
    cust({ key: '3', customerName: 'Lan', orders: [order({ id: 'o3', orderCode: 'DH-ZZ', status: 'CANCELLED', countable: false, source: 'AI' })] }),
  ];
  const f = (o: Partial<typeof DEFAULT_CUSTOMER_FILTERS>) => filterCustomers(list, { ...DEFAULT_CUSTOMER_FILTERS, ...o }).map((c) => c.key);

  it('mặc định giữ tất cả', () => expect(f({})).toEqual(['1', '2', '3']));
  it('tìm không dấu theo tên', () => expect(f({ search: 'ngoc han' })).toEqual(['1']));
  it('tìm theo SĐT và mã đơn', () => {
    expect(f({ search: '0999' })).toEqual(['2']);
    expect(f({ search: 'dh-zz' })).toEqual(['3']);
  });
  it('lọc trạng thái ra đơn', () => {
    expect(f({ order: 'ordered' })).toEqual(['1']);
    expect(f({ order: 'not_ordered' })).toEqual(['2']);
    expect(f({ order: 'cancelled_only' })).toEqual(['3']);
  });
  it('lọc kênh và nguồn đơn', () => {
    expect(f({ platform: 'facebook' })).toEqual(['2']);
    expect(f({ source: 'AI' })).toEqual(['3']);
    expect(f({ source: 'STAFF' })).toEqual(['1']);
  });
});

describe('sortCustomers / paginate / buildCustomersCsv', () => {
  it('sắp xếp theo doanh thu và không đổi mảng gốc', () => {
    const a = cust({ key: 'a', orderRevenue: 1 });
    const b = cust({ key: 'b', orderRevenue: 9 });
    const src = [a, b];
    expect(sortCustomers(src, 'revenue_desc').map((c) => c.key)).toEqual(['b', 'a']);
    expect(src[0].key).toBe('a');
  });
  it('sắp xếp theo hoạt động gần nhất', () => {
    const old = cust({ key: 'old', lastActivityAt: '2026-10-01T00:00:00.000Z' });
    const recent = cust({ key: 'new' });
    expect(sortCustomers([old, recent], 'recent').map((c) => c.key)).toEqual(['new', 'old']);
  });
  it('paginate kẹp trang hợp lệ', () => {
    const items = Array.from({ length: 35 }, (_, i) => i);
    expect(paginate(items, 3, 15)).toMatchObject({ totalPages: 3, page: 3, items: items.slice(30) });
    expect(paginate(items, 99, 15).page).toBe(3);
    expect(paginate([], 1, 15)).toMatchObject({ totalPages: 1, items: [] });
  });
  it('CSV khách có BOM và dòng dữ liệu', () => {
    const csv = buildCustomersCsv([cust({ hasOrder: true, orderRevenue: 100, orders: [order()] })]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Ngọc Hân,0912345678,zalo');
    expect(csv).toContain('Có,DH-AB12,100');
  });
});

import { buildCommissionRows, buildCustomersRows, buildXlsxArrayBuffer } from '../staff-performance';

describe('xuất Excel', () => {
  it('buildCommissionRows: tiêu đề + dòng dữ liệu dạng số', () => {
    const rows = buildCommissionRows([staffItem()], 5);
    expect(rows).toHaveLength(2);
    expect(rows[0][7]).toBe('Hoa hồng (5%)');
    expect(rows[1]).toEqual(['An', 10, 4, 40, 5, 5000000, 4000000, 200000]);
  });

  it('buildCustomersRows: giữ SĐT dạng chuỗi', () => {
    const rows = buildCustomersRows([cust({ customerPhone: '0912345678' })]);
    expect(rows[1][1]).toBe('0912345678');
    expect(rows[0]).toHaveLength(rows[1].length);
  });

  it('buildXlsxArrayBuffer: file đọc lại được, số vẫn là số', async () => {
    const XLSX = await import('xlsx');
    const buf = await buildXlsxArrayBuffer(buildCommissionRows([staffItem()], 5), 'Hieu suat');
    const wb = XLSX.read(buf, { type: 'array' });
    expect(wb.SheetNames).toEqual(['Hieu suat']);
    const data = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['Hieu suat'], { header: 1 });
    expect(data[0][0]).toBe('Nhân viên');
    expect(data[1][5]).toBe(5000000);
  });

  it('cắt tên sheet tối đa 31 ký tự', async () => {
    const XLSX = await import('xlsx');
    const buf = await buildXlsxArrayBuffer([['a']], 'x'.repeat(50));
    expect(XLSX.read(buf, { type: 'array' }).SheetNames[0]).toHaveLength(31);
  });
});
