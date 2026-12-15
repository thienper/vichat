'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle, ArrowLeft, Award, Banknote, CheckCircle2, ChevronLeft, ChevronRight, Download,
  ExternalLink, FileSpreadsheet, MessageCircle, RefreshCw, Search, ShoppingBag, Target, UserRound, Users, X,
} from 'lucide-react';
import Topbar from '@/components/layout/Topbar';
import { PageContainer } from '@/components/shared';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AuthService } from '@/services/auth.service';
import {
  StaffPerformanceService,
  type PerformancePreset,
  type PerformanceQuery,
  type StaffPerformanceDetail,
} from '@/services/staff-performance.service';
import {
  DEFAULT_CUSTOMER_FILTERS,
  buildCustomersCsv,
  buildCustomersRows,
  calcCommission,
  downloadXlsx,
  filterCustomers,
  formatVnd,
  inboxLink,
  isOrgOwner,
  paginate,
  sortCustomers,
  type CustomerFilters,
  type CustomerSort,
  type OrderFilter,
  type OrderSourceFilter,
} from '@/lib/staff-performance';

const PRESETS: { value: PerformancePreset; label: string }[] = [
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày' },
  { value: 'month', label: 'Tháng này' },
  { value: 'custom', label: 'Tùy chọn' },
];
const PAGE_SIZE = 15;
const COMMISSION_RATE_KEY = 'staff_performance_commission_rate';

const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Chờ tiếp nhận',
  PROCESSING: 'Đang xử lý',
  SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

const selectClass =
  'h-9 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: '2-digit' });
}

function todayIso(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function Kpi({ icon: Icon, label, value, accent }: { icon: React.ElementType; label: string; value: string; accent: string }): React.JSX.Element {
  return (
    <Card className="border-border bg-card shadow-xs">
      <CardContent className="p-3.5 flex items-center gap-3">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-bold text-foreground tracking-tight truncate">{value}</p>
          <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function StaffDetailContent(): React.JSX.Element {
  const router = useRouter();
  const params = useParams<{ staffId: string }>();
  const searchParams = useSearchParams();
  const staffId = decodeURIComponent(params?.staffId ?? '');

  const initialPreset = (searchParams?.get('preset') as PerformancePreset | null) ?? 'month';
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [preset, setPreset] = useState<PerformancePreset>(
    PRESETS.some((p) => p.value === initialPreset) ? initialPreset : 'month',
  );
  const [startDate, setStartDate] = useState<string>(searchParams?.get('startDate') || todayIso());
  const [endDate, setEndDate] = useState<string>(searchParams?.get('endDate') || todayIso());
  const [commissionRate, setCommissionRate] = useState<number>(5);

  const [data, setData] = useState<StaffPerformanceDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<CustomerFilters>(DEFAULT_CUSTOMER_FILTERS);
  const [sort, setSort] = useState<CustomerSort>('recent');
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    setIsOwner(isOrgOwner(AuthService.getUser()));
    const saved = Number(localStorage.getItem(COMMISSION_RATE_KEY));
    if (Number.isFinite(saved) && saved > 0) setCommissionRate(saved);
  }, []);

  const query = useMemo<PerformanceQuery>(
    () => (preset === 'custom' ? { preset, startDate, endDate } : { preset }),
    [preset, startDate, endDate],
  );
  const customInvalid = preset === 'custom' && (!startDate || !endDate || startDate > endDate);

  const load = useCallback(async (): Promise<void> => {
    if (customInvalid || !staffId) return;
    setLoading(true);
    setError(null);
    try {
      setData(await StaffPerformanceService.getStaffCustomers(staffId, query));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu nhân viên');
    } finally {
      setLoading(false);
    }
  }, [staffId, query, customInvalid]);

  useEffect(() => {
    if (isOwner) void load();
    else if (isOwner === false) setLoading(false);
  }, [isOwner, load]);

  // Về trang 1 mỗi khi đổi bộ lọc / sắp xếp
  useEffect(() => setPage(1), [filters, sort, preset, startDate, endDate]);

  const platforms = useMemo(
    () => Array.from(new Set((data?.customers ?? []).map((c) => c.platform).filter((p): p is string => !!p))).sort(),
    [data],
  );
  const filtered = useMemo(
    () => sortCustomers(filterCustomers(data?.customers ?? [], filters), sort),
    [data, filters, sort],
  );
  const paged = useMemo(() => paginate(filtered, page, PAGE_SIZE), [filtered, page]);
  const filtersActive = JSON.stringify(filters) !== JSON.stringify(DEFAULT_CUSTOMER_FILTERS);

  const setFilter = <K extends keyof CustomerFilters>(key: K, value: CustomerFilters[K]): void =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const exportCsv = (): void => {
    const blob = new Blob([buildCustomersCsv(filtered)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `khach-hang-${data?.staff.name ?? 'nhan-vien'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportXlsx = async (): Promise<void> => {
    try {
      await downloadXlsx(
        buildCustomersRows(filtered),
        'Khach hang',
        `khach-hang-${data?.staff.name ?? 'nhan-vien'}.xlsx`,
      );
    } catch {
      setError('Không xuất được file Excel');
    }
  };

  if (isOwner === false) {
    return (
      <>
        <Topbar title="Chi tiết hiệu suất nhân viên" />
        <div className="flex-1 flex items-center justify-center p-6 bg-background">
          <Card className="max-w-md w-full border-border text-center p-6">
            <CardContent className="p-0 space-y-3">
              <Award className="w-10 h-10 mx-auto text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">Chỉ Chủ doanh nghiệp xem được trang này</p>
              <Button size="sm" variant="outline" onClick={() => router.push('/dashboard')}>Về Tổng quan</Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  const summary = data?.summary;
  const backHref = `/dashboard/staff-performance`;

  return (
    <>
      <Topbar title="Chi tiết hiệu suất nhân viên" />
      <PageContainer className="space-y-4 sm:space-y-4">
        {/* Header nhân viên */}
        <div className="flex flex-wrap items-center gap-3">
          <Link href={backHref} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" /> Tất cả nhân viên
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {loading && !data ? (
            <Skeleton className="h-12 w-64 rounded-xl" />
          ) : (
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                {data?.staff.avatarUrl && <AvatarImage src={data.staff.avatarUrl} alt={data.staff.name} />}
                <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                  {(data?.staff.name ?? '?').charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-lg font-bold leading-tight">{data?.staff.name ?? 'Nhân viên'}</h1>
                <p className="text-xs text-muted-foreground capitalize">{data?.staff.role ?? ''}</p>
              </div>
            </div>
          )}
          <div className="ml-auto flex items-center gap-2">
            <Button size="sm" variant="outline" className="h-9" onClick={() => void load()} disabled={loading || customInvalid}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={exportCsv} disabled={filtered.length === 0}>
              <Download className="w-3.5 h-3.5" /> CSV
            </Button>
            <Button size="sm" className="h-9 gap-1.5" onClick={() => void exportXlsx()} disabled={filtered.length === 0}>
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel
            </Button>
          </div>
        </div>

        {/* Thời gian */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-border bg-card p-1 gap-1">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPreset(p.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  preset === p.value ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <Input type="date" value={startDate} max={endDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 w-40 text-xs" />
              <span className="text-xs text-muted-foreground">→</span>
              <Input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 w-40 text-xs" />
            </div>
          )}
          {customInvalid && <span className="text-xs text-destructive">Khoảng ngày không hợp lệ</span>}
        </div>

        {/* KPI */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <Kpi icon={Users} label="Khách chăm sóc" value={String(summary.caredCustomers)} accent="text-primary bg-primary/10" />
            <Kpi icon={Target} label={`Ra đơn · ${summary.conversionRate}%`} value={String(summary.orderedCustomers)} accent="text-emerald-600 bg-emerald-500/10" />
            <Kpi icon={ShoppingBag} label="Đơn tính công" value={String(summary.orders)} accent="text-sky-600 bg-sky-500/10" />
            <Kpi icon={Banknote} label="Doanh thu hoàn thành" value={formatVnd(summary.completedRevenue)} accent="text-violet-600 bg-violet-500/10" />
            <Kpi icon={Award} label={`Hoa hồng (${commissionRate}%)`} value={formatVnd(calcCommission(summary.completedRevenue, commissionRate))} accent="text-amber-600 bg-amber-500/10" />
          </div>
        )}

        {/* Bộ lọc bảng */}
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-3 flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={filters.search}
                onChange={(e) => setFilter('search', e.target.value)}
                placeholder="Tìm tên, SĐT, mã đơn..."
                className="h-9 pl-8 text-xs"
              />
            </div>
            <select className={selectClass} value={filters.order} onChange={(e) => setFilter('order', e.target.value as OrderFilter)} aria-label="Trạng thái ra đơn">
              <option value="all">Tất cả khách</option>
              <option value="ordered">Đã ra đơn</option>
              <option value="not_ordered">Chưa ra đơn</option>
              <option value="cancelled_only">Chỉ có đơn đã hủy</option>
            </select>
            <select className={selectClass} value={filters.platform} onChange={(e) => setFilter('platform', e.target.value)} aria-label="Kênh">
              <option value="all">Tất cả kênh</option>
              {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select className={selectClass} value={filters.source} onChange={(e) => setFilter('source', e.target.value as OrderSourceFilter)} aria-label="Nguồn đơn">
              <option value="all">Mọi nguồn đơn</option>
              <option value="STAFF">Đơn NV tạo</option>
              <option value="AI">Đơn AI chốt</option>
            </select>
            <select className={`${selectClass} ml-auto`} value={sort} onChange={(e) => setSort(e.target.value as CustomerSort)} aria-label="Sắp xếp">
              <option value="recent">Hoạt động gần nhất</option>
              <option value="revenue_desc">Doanh thu cao → thấp</option>
              <option value="messages_desc">Nhiều tin nhắn nhất</option>
              <option value="name_asc">Tên A → Z</option>
            </select>
            {filtersActive && (
              <Button size="sm" variant="ghost" className="h-9 gap-1 text-xs" onClick={() => setFilters(DEFAULT_CUSTOMER_FILTERS)}>
                <X className="w-3.5 h-3.5" /> Xóa lọc
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Bảng khách hàng */}
        {error ? (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4 flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="w-4 h-4" /> {error}
              <Button size="sm" variant="outline" className="ml-auto" onClick={() => void load()}>Thử lại</Button>
            </CardContent>
          </Card>
        ) : loading && !data ? (
          <Skeleton className="h-64 w-full rounded-xl" />
        ) : filtered.length === 0 ? (
          <Card className="border-border p-12 text-center">
            <CardContent className="p-0 space-y-2">
              <UserRound className="w-8 h-8 mx-auto text-muted-foreground/60" />
              <p className="text-sm font-semibold text-foreground">
                {filtersActive ? 'Không có khách nào khớp bộ lọc' : 'Nhân viên chưa chăm sóc khách nào trong khoảng thời gian này'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-border bg-card overflow-hidden shadow-xs">
            <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border">
                    {['Khách hàng', 'Kênh', 'Nhận lúc', 'Hoạt động cuối', 'Tin NV gửi', 'Ra đơn', 'Đơn hàng', 'Doanh thu'].map((h, i) => (
                      <TableHead key={h} className={`text-xs font-semibold uppercase tracking-wider ${i >= 4 && i !== 5 && i !== 6 ? 'text-right' : ''}`}>{h}</TableHead>
                    ))}
                    <TableHead className="text-xs font-semibold uppercase tracking-wider text-right pr-5">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.items.map((c) => (
                    <TableRow key={c.key} className="hover:bg-muted/40 align-top">
                      <TableCell>
                        <div className="flex items-center gap-2.5 min-w-[180px]">
                          <Avatar className="h-8 w-8">
                            {c.customerAvatar && <AvatarImage src={c.customerAvatar} alt={c.customerName} />}
                            <AvatarFallback className="bg-muted text-xs"><UserRound className="w-4 h-4 text-muted-foreground" /></AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">{c.customerName}</p>
                            <p className="text-[11px] text-muted-foreground">{c.customerPhone || 'Chưa có SĐT'}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{c.platform ?? '—'}</TableCell>
                      <TableCell className="text-[11px] text-muted-foreground font-mono whitespace-nowrap">{formatDateTime(c.firstAssignedAt)}</TableCell>
                      <TableCell className="text-[11px] text-muted-foreground font-mono whitespace-nowrap">{formatDateTime(c.lastActivityAt)}</TableCell>
                      <TableCell className="text-right text-xs">{c.outboundCount}</TableCell>
                      <TableCell>
                        {c.hasOrder ? (
                          <Badge className="gap-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/10">
                            <CheckCircle2 className="w-3 h-3" /> Có
                          </Badge>
                        ) : c.orders.length > 0 ? (
                          <Badge variant="outline" className="text-muted-foreground">Chỉ đơn hủy</Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">Chưa</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {c.orders.length === 0 ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <div className="space-y-1 min-w-[190px]">
                            {c.orders.map((o) => (
                              <div key={o.id} className="flex items-center gap-2 text-[11px]">
                                <span className={`font-mono font-semibold ${o.countable ? '' : 'line-through text-muted-foreground'}`}>{o.orderCode}</span>
                                <span className="text-muted-foreground">
                                  {ORDER_STATUS_LABEL[o.status] ?? o.status} · {o.source === 'AI' ? 'AI' : 'NV'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                        {c.orderRevenue > 0 ? formatVnd(c.orderRevenue) : '—'}
                      </TableCell>
                      <TableCell className="text-right pr-5">
                        {c.conversationId ? (
                          <Link href={inboxLink(c.conversationId)} target="_blank">
                            <Button size="sm" variant="outline" className="h-7 gap-1.5 text-xs">
                              <MessageCircle className="w-3.5 h-3.5" /> Mở chat <ExternalLink className="w-3 h-3" />
                            </Button>
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-border text-xs text-muted-foreground">
              <span>
                Hiển thị {(paged.page - 1) * PAGE_SIZE + 1}–{Math.min(paged.page * PAGE_SIZE, filtered.length)} / {filtered.length} khách
                {filtersActive && data ? ` (tổng ${data.customers.length})` : ''}
              </span>
              <div className="flex items-center gap-1.5">
                <Button size="icon" variant="outline" className="h-7 w-7" disabled={paged.page <= 1} onClick={() => setPage(paged.page - 1)} aria-label="Trang trước">
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <span className="px-1">Trang {paged.page}/{paged.totalPages}</span>
                <Button size="icon" variant="outline" className="h-7 w-7" disabled={paged.page >= paged.totalPages} onClick={() => setPage(paged.page + 1)} aria-label="Trang sau">
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        )}
      </PageContainer>
    </>
  );
}

export default function StaffPerformanceDetailPage(): React.JSX.Element {
  return (
    <Suspense fallback={<Skeleton className="m-6 h-64 rounded-xl" />}>
      <StaffDetailContent />
    </Suspense>
  );
}
