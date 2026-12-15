'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Banknote, Download, FileSpreadsheet, RefreshCw, ShoppingBag, Target, TrendingUp, Users } from 'lucide-react';
import Topbar from '@/components/layout/Topbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  PageContainer,
  InfoBanner,
  SegmentedTabs,
  StatCard,
  StatGrid,
  DataTable,
  EmptyState,
  ErrorState,
  type DataTableColumn,
} from '@/components/shared';
import { AuthService } from '@/services/auth.service';
import {
  StaffPerformanceService,
  type PerformancePreset,
  type PerformanceQuery,
  type StaffPerformanceSummary,
} from '@/services/staff-performance.service';
import { buildCommissionCsv, buildCommissionRows, calcCommission, downloadXlsx, formatVnd, isOrgOwner } from '@/lib/staff-performance';

const PRESETS: { value: PerformancePreset; label: string }[] = [
  { value: 'today', label: 'Hôm nay' },
  { value: '7d', label: '7 ngày' },
  { value: 'month', label: 'Tháng này' },
  { value: 'custom', label: 'Tùy chọn' },
];

const COMMISSION_RATE_KEY = 'staff_performance_commission_rate';

function todayIso(): string {
  const d = new Date(Date.now() + 7 * 60 * 60 * 1000); // ngày theo giờ VN
  return d.toISOString().slice(0, 10);
}

export default function StaffPerformancePage(): React.JSX.Element {
  const router = useRouter();
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [preset, setPreset] = useState<PerformancePreset>('today');
  const [startDate, setStartDate] = useState<string>(todayIso());
  const [endDate, setEndDate] = useState<string>(todayIso());
  const [commissionRate, setCommissionRate] = useState<number>(5);
  const [data, setData] = useState<StaffPerformanceSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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

  const detailHref = (staffId: string): string => {
    const params = new URLSearchParams({ preset });
    if (preset === 'custom') {
      params.set('startDate', startDate);
      params.set('endDate', endDate);
    }
    return `/dashboard/staff-performance/${encodeURIComponent(staffId)}?${params.toString()}`;
  };

  const load = useCallback(async (): Promise<void> => {
    if (customInvalid) return;
    setLoading(true);
    setError(null);
    try {
      setData(await StaffPerformanceService.getSummary(query));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu hiệu suất');
    } finally {
      setLoading(false);
    }
  }, [query, customInvalid]);

  useEffect(() => {
    if (isOwner) void load();
    else if (isOwner === false) setLoading(false);
  }, [isOwner, load]);

  const updateRate = (raw: string): void => {
    const n = Math.min(Math.max(Number(raw) || 0, 0), 100);
    setCommissionRate(n);
    localStorage.setItem(COMMISSION_RATE_KEY, String(n));
  };

  const exportCsv = (): void => {
    if (!data) return;
    const blob = new Blob([buildCommissionCsv(data.staff, commissionRate)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hieu-suat-nhan-vien-${preset === 'custom' ? `${startDate}_${endDate}` : preset}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportXlsx = async (): Promise<void> => {
    if (!data) return;
    try {
      await downloadXlsx(
        buildCommissionRows(data.staff, commissionRate),
        'Hieu suat nhan vien',
        `hieu-suat-nhan-vien-${preset === 'custom' ? `${startDate}_${endDate}` : preset}.xlsx`,
      );
    } catch {
      setError('Không xuất được file Excel');
    }
  };

  const columns = useMemo<DataTableColumn<StaffPerformanceSummary['staff'][number]>[]>(
    () => [
      {
        key: 'staff',
        header: 'Nhân viên',
        cell: (s) => (
          <div className="flex items-center gap-2.5">
            <Avatar className="h-8 w-8">
              {s.avatarUrl && <AvatarImage src={s.avatarUrl} alt={s.name} />}
              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                {s.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold text-foreground">{s.name}</p>
              {!s.isActive && <p className="text-[10px] text-muted-foreground">Đã khóa</p>}
            </div>
          </div>
        ),
      },
      { key: 'cared', header: 'Khách CS', align: 'right', cell: (s) => s.caredCustomers },
      {
        key: 'ordered',
        header: 'Ra đơn',
        align: 'right',
        cell: (s) => (
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">{s.orderedCustomers}</span>
        ),
      },
      { key: 'rate', header: 'Tỷ lệ chốt', align: 'right', cell: (s) => `${s.conversionRate}%` },
      {
        key: 'orders',
        header: 'Đơn',
        align: 'right',
        cell: (s) => (
          <>
            {s.orders}
            {s.cancelledOrders > 0 && (
              <span className="ml-1 text-[10px] text-muted-foreground">(-{s.cancelledOrders} hủy)</span>
            )}
          </>
        ),
      },
      { key: 'revenue', header: 'Doanh thu', align: 'right', cell: (s) => formatVnd(s.revenue) },
      { key: 'completed', header: 'Hoàn thành', align: 'right', cell: (s) => formatVnd(s.completedRevenue) },
      {
        key: 'commission',
        header: 'Hoa hồng',
        align: 'right',
        cell: (s) => (
          <span className="font-bold text-amber-600 dark:text-amber-400">
            {formatVnd(calcCommission(s.completedRevenue, commissionRate))}
          </span>
        ),
      },
    ],
    [commissionRate],
  );

  if (isOwner === false) {
    return (
      <>
        <Topbar title="Hiệu suất nhân viên" />
        <PageContainer className="flex items-center justify-center">
          <EmptyState
            icon={Award}
            title="Chỉ Chủ doanh nghiệp xem được trang này"
            action={
              <Button size="sm" variant="outline" onClick={() => router.push('/dashboard')}>
                Về Tổng quan
              </Button>
            }
          />
        </PageContainer>
      </>
    );
  }

  const totalCommission = data ? data.staff.reduce((s, x) => s + calcCommission(x.completedRevenue, commissionRate), 0) : 0;

  return (
    <>
      <Topbar title="Hiệu suất nhân viên" />
      <PageContainer>
        <InfoBanner>
          Theo dõi nhân viên đang chăm sóc khách nào, khách đó có <strong>ra đơn</strong> hay không để tính công/hoa hồng.
          Đơn <strong>đã hủy</strong> không được tính. Hoa hồng tính trên doanh thu đơn <strong>hoàn thành</strong>.
        </InfoBanner>

        {/* Bộ lọc thời gian */}
        <div className="flex flex-wrap items-end gap-3">
          <SegmentedTabs<PerformancePreset>
            aria-label="Khoảng thời gian"
            items={PRESETS}
            value={preset}
            onChange={setPreset}
          />
          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <Input type="date" value={startDate} max={endDate} onChange={(e) => setStartDate(e.target.value)} className="h-9 w-40 text-xs" />
              <span className="text-xs text-muted-foreground">→</span>
              <Input type="date" value={endDate} min={startDate} onChange={(e) => setEndDate(e.target.value)} className="h-9 w-40 text-xs" />
            </div>
          )}
          <div className="flex items-center gap-2 ml-auto">
            <label htmlFor="commission-rate" className="text-xs font-medium text-muted-foreground">Hoa hồng</label>
            <Input
              id="commission-rate"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={commissionRate}
              onChange={(e) => updateRate(e.target.value)}
              className="h-9 w-20 text-xs"
            />
            <span className="text-xs text-muted-foreground">%</span>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={() => void load()} disabled={loading || customInvalid}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
            <Button size="sm" variant="outline" className="h-9 gap-1.5" onClick={exportCsv} disabled={!data || data.staff.length === 0}>
              <Download className="w-3.5 h-3.5" /> CSV
            </Button>
            <Button size="sm" className="h-9 gap-1.5" onClick={() => void exportXlsx()} disabled={!data || data.staff.length === 0}>
              <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel
            </Button>
          </div>
        </div>
        {customInvalid && <p className="text-xs text-destructive">Vui lòng chọn khoảng ngày hợp lệ (từ ngày ≤ đến ngày).</p>}

        {/* KPI */}
        <StatGrid cols={5}>
          <StatCard loading={loading && !data} icon={Users} label="Khách đang chăm sóc" value={data?.totals.caredCustomers ?? 0} />
          <StatCard loading={loading && !data} icon={Target} tone="emerald" label="Khách đã ra đơn" value={data?.totals.orderedCustomers ?? 0} />
          <StatCard loading={loading && !data} icon={ShoppingBag} tone="blue" label="Đơn tính công" value={data?.totals.orders ?? 0} />
          <StatCard loading={loading && !data} icon={TrendingUp} tone="violet" label="Tổng doanh thu" value={formatVnd(data?.totals.revenue ?? 0)} />
          <StatCard loading={loading && !data} icon={Banknote} tone="amber" label={`Hoa hồng tạm tính (${commissionRate}%)`} value={formatVnd(totalCommission)} />
        </StatGrid>

        {/* Bảng nhân viên */}
        {error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : (
          <div className={loading && data ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <DataTable
              columns={columns}
              rows={data?.staff ?? []}
              rowKey={(s) => s.staffId}
              loading={loading && !data}
              onRowClick={(s) => router.push(detailHref(s.staffId))}
              empty={<EmptyState bare icon={Users} title="Chưa có nhân viên nào" />}
            />
          </div>
        )}
      </PageContainer>
    </>
  );
}
