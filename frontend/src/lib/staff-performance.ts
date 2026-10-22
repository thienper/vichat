import type { StaffCustomerItem, StaffPerformanceSummaryItem } from '@/services/staff-performance.service';
import type { UserProfile } from '@/services/auth.service';

/** Chỉ chủ doanh nghiệp mới được xem trang theo dõi nhân viên. */
export function isOrgOwner(user: Pick<UserProfile, 'role'> | null | undefined): boolean {
  const role = (user?.role || '').toLowerCase();
  return role === 'orgadmin' || role === 'org_admin';
}

/** Hoa hồng = doanh thu đơn hoàn thành × tỷ lệ % (làm tròn VND, tỷ lệ ngoài 0–100 bị kẹp). */
export function calcCommission(completedRevenue: number, ratePercent: number): number {
  if (!Number.isFinite(completedRevenue) || !Number.isFinite(ratePercent)) return 0;
  const rate = Math.min(Math.max(ratePercent, 0), 100);
  return Math.round((completedRevenue * rate) / 100);
}

export function formatVnd(value: number): string {
  return `${Math.round(value).toLocaleString('vi-VN')}₫`;
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export type SheetRows = (string | number)[][];

/** Dữ liệu bảng chốt công/hoa hồng (dòng đầu là tiêu đề) — dùng chung cho CSV & Excel. */
export function buildCommissionRows(staff: StaffPerformanceSummaryItem[], ratePercent: number): SheetRows {
  const header = [
    'Nhân viên',
    'Khách chăm sóc',
    'Khách ra đơn',
    'Tỷ lệ chốt (%)',
    'Số đơn tính công',
    'Doanh thu',
    'Doanh thu đơn hoàn thành',
    `Hoa hồng (${ratePercent}%)`,
  ];
  const rows = staff.map((s) => [
    s.name,
    s.caredCustomers,
    s.orderedCustomers,
    s.conversionRate,
    s.orders,
    s.revenue,
    s.completedRevenue,
    calcCommission(s.completedRevenue, ratePercent),
  ]);
  return [header, ...rows];
}

function rowsToCsv(rows: SheetRows): string {
  return '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
}

/** CSV (kèm BOM để Excel đọc đúng tiếng Việt) phục vụ chốt công/hoa hồng cuối tháng. */
export function buildCommissionCsv(staff: StaffPerformanceSummaryItem[], ratePercent: number): string {
  return rowsToCsv(buildCommissionRows(staff, ratePercent));
}

/** Tạo file .xlsx (ArrayBuffer) từ các dòng dữ liệu; số được giữ dạng số để Excel tính toán được. */
export async function buildXlsxArrayBuffer(rows: SheetRows, sheetName: string): Promise<ArrayBuffer> {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = (rows[0] ?? []).map((_, col) => ({
    wch: Math.min(40, Math.max(10, ...rows.map((r) => String(r[col] ?? '').length + 2))),
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
}

/** Tải xuống file .xlsx trên trình duyệt. */
export async function downloadXlsx(rows: SheetRows, sheetName: string, fileName: string): Promise<void> {
  const buffer = await buildXlsxArrayBuffer(rows, sheetName);
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

/** Link mở nhanh cuộc trò chuyện trong Hộp thư. */
export function inboxLink(conversationId: string): string {
  return `/dashboard/inbox?conversationId=${encodeURIComponent(conversationId)}`;
}

export type OrderFilter = 'all' | 'ordered' | 'not_ordered' | 'cancelled_only';
export type OrderSourceFilter = 'all' | 'AI' | 'STAFF';
export type CustomerSort = 'recent' | 'revenue_desc' | 'messages_desc' | 'name_asc';

export interface CustomerFilters {
  search: string;
  order: OrderFilter;
  platform: string; // 'all' | tên nền tảng
  source: OrderSourceFilter;
}

export const DEFAULT_CUSTOMER_FILTERS: CustomerFilters = {
  search: '',
  order: 'all',
  platform: 'all',
  source: 'all',
};

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase().trim();
}

/** Lọc danh sách khách (tìm theo tên/SĐT/mã đơn, trạng thái ra đơn, kênh, nguồn tạo đơn). */
export function filterCustomers(list: StaffCustomerItem[], f: CustomerFilters): StaffCustomerItem[] {
  const q = normalize(f.search);
  return list.filter((c) => {
    if (q) {
      const hay = normalize(
        [c.customerName, c.customerPhone ?? '', ...c.orders.map((o) => o.orderCode)].join(' '),
      );
      if (!hay.includes(q)) return false;
    }
    if (f.order === 'ordered' && !c.hasOrder) return false;
    if (f.order === 'not_ordered' && c.orders.length > 0) return false;
    if (f.order === 'cancelled_only' && !(c.orders.length > 0 && !c.hasOrder)) return false;
    if (f.platform !== 'all' && c.platform !== f.platform) return false;
    if (f.source !== 'all' && !c.orders.some((o) => o.source === f.source)) return false;
    return true;
  });
}

export function sortCustomers(list: StaffCustomerItem[], sort: CustomerSort): StaffCustomerItem[] {
  const copy = [...list];
  switch (sort) {
    case 'revenue_desc':
      return copy.sort((a, b) => b.orderRevenue - a.orderRevenue);
    case 'messages_desc':
      return copy.sort((a, b) => b.outboundCount - a.outboundCount);
    case 'name_asc':
      return copy.sort((a, b) => a.customerName.localeCompare(b.customerName, 'vi'));
    default:
      return copy.sort((a, b) => (b.lastActivityAt ?? '').localeCompare(a.lastActivityAt ?? ''));
  }
}

export function paginate<T>(list: T[], page: number, pageSize: number): { items: T[]; totalPages: number; page: number } {
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return { items: list.slice((safePage - 1) * pageSize, safePage * pageSize), totalPages, page: safePage };
}

function formatExportDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString('vi-VN', { hour12: false }) : '';
}

/** Dữ liệu bảng khách của 1 nhân viên (dòng đầu là tiêu đề) — dùng chung cho CSV & Excel. */
export function buildCustomersRows(list: StaffCustomerItem[]): SheetRows {
  const header = ['Khách hàng', 'SĐT', 'Kênh', 'Nhận lúc', 'Hoạt động cuối', 'Tin NV gửi', 'Đã ra đơn', 'Mã đơn', 'Doanh thu tính công'];
  const rows = list.map((c) => [
    c.customerName,
    c.customerPhone ?? '',
    c.platform ?? '',
    formatExportDate(c.firstAssignedAt),
    formatExportDate(c.lastActivityAt),
    c.outboundCount,
    c.hasOrder ? 'Có' : 'Không',
    c.orders.map((o) => o.orderCode).join(' '),
    c.orderRevenue,
  ]);
  return [header, ...rows];
}

/** CSV danh sách khách của 1 nhân viên. */
export function buildCustomersCsv(list: StaffCustomerItem[]): string {
  return rowsToCsv(buildCustomersRows(list));
}
