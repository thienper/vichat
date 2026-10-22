'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Award, Banknote, Download, FileSpreadsheet, RefreshCw, ShoppingBag, Target, TrendingUp, Users } from 'lucide-react';
import Topbar from '@/components/layout/Topbar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

interface KpiCardProps {
  icon: React.ElementType;
  label: string;
  value: string;
  accent?: string;
}

function KpiCard({ icon: Icon, label, value, accent = 'text-primary bg-primary/10' }: KpiCardProps): React.JSX.Element {
  return (
    <Card className="border-border bg-card shadow-xs">
      <CardContent className="p-3.5 sm:p-4 flex items-center gap-3">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-lg sm:text-xl font-bold text-foreground tracking-tight truncate">{value}</p>
          <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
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

  if (isOwner === false) {
    return (
      <>
        <Topbar title="Hiệu suất nhân viên" />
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

  const totalCommission = data ? data.staff.reduce((s, x) => s + calcCommission(x.completedRevenue, commissionRate), 0) : 0;

  return (
    <>
      <Topbar title="Hiệu suất nhân viên" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-5 bg-background text-foreground">
        <div className="text-[11px] sm:text-xs text-muted-foreground leading-relaxed bg-muted/40 p-3 rounded-xl border border-border">
          Theo dõi nhân viên đang chăm sóc khách nào, khách đó có <strong>ra đơn</strong> hay không để tính công/hoa hồng.
          Đơn <strong>đã hủy</strong> không được tính. Hoa hồng tính trên doanh thu đơn <strong>hoàn thành</strong>.
        </div>

        {/* Bộ lọc thời gian */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="inline-flex rounded-xl border border-border bg-card p-1 gap-1">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                id={`preset-${p.value}`}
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
        {loading && !data ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[74px] rounded-xl" />)}
          </div>
        ) : (
          data && (
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <KpiCard icon={Users} label="Khách đang chăm sóc" value={String(data.totals.caredCustomers)} />
              <KpiCard icon={Target} label="Khách đã ra đơn" value={String(data.totals.orderedCustomers)} accent="text-emerald-600 bg-emerald-500/10" />
              <KpiCard icon={ShoppingBag} label="Đơn tính công" value={String(data.totals.orders)} accent="text-sky-600 bg-sky-500/10" />
              <KpiCard icon={TrendingUp} label="Tổng doanh thu" value={formatVnd(data.totals.revenue)} accent="text-violet-600 bg-violet-500/10" />
              <KpiCard icon={Banknote} label={`Hoa hồng tạm tính (${commissionRate}%)`} value={formatVnd(totalCommission)} accent="text-amber-600 bg-amber-500/10" />
            </div>
          )
        )}

        {/* Bảng nhân viên */}
        {error ? (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4 flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="w-4 h-4" /> {error}
              <Button size="sm" variant="outline" className="ml-auto" onClick={() => void load()}>Thử lại</Button>
            </CardContent>
          </Card>
        ) : loading && !data ? (
          <Skeleton className="h-56 w-full rounded-xl" />
        ) : data && data.staff.length === 0 ? (
          <Card className="border-border p-12 text-center text-muted-foreground">
            <CardContent className="p-0 space-y-2">
              <Users className="w-8 h-8 mx-auto text-muted-foreground/60" />
              <p className="text-sm font-semibold text-foreground">Chưa có nhân viên nào</p>
            </CardContent>
          </Card>
        ) : (
          data && (
            <Card className="border-border bg-card overflow-hidden shadow-xs">
              <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border">
                      <TableHead className="text-xs font-semibold uppercase tracking-wider">Nhân viên</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Khách CS</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Ra đơn</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Tỷ lệ chốt</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Đơn</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Doanh thu</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-right">Hoàn thành</TableHead>
                      <TableHead className="text-xs font-semibold uppercase tracking-wider text-right pr-5">Hoa hồng</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.staff.map((s) => (
                      <TableRow
                        key={s.staffId}
                        onClick={() => router.push(detailHref(s.staffId))}
                        className="cursor-pointer hover:bg-muted/40"
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-8 w-8">
                              {s.avatarUrl && <AvatarImage src={s.avatarUrl} alt={s.name} />}
                              <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                                {s.name.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-semibold text-foreground">{s.name}</p>
                              {!s.isActive && <p className="text-[10px] text-muted-foreground">Đã khóa</p>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-xs">{s.caredCustomers}</TableCell>
                        <TableCell className="text-right text-xs font-semibold text-emerald-600 dark:text-emerald-400">{s.orderedCustomers}</TableCell>
                        <TableCell className="text-right text-xs">{s.conversionRate}%</TableCell>
                        <TableCell className="text-right text-xs">
                          {s.orders}
                          {s.cancelledOrders > 0 && <span className="ml-1 text-[10px] text-muted-foreground">(-{s.cancelledOrders} hủy)</span>}
                        </TableCell>
                        <TableCell className="text-right text-xs">{formatVnd(s.revenue)}</TableCell>
                        <TableCell className="text-right text-xs">{formatVnd(s.completedRevenue)}</TableCell>
                        <TableCell className="text-right text-xs font-bold text-amber-600 dark:text-amber-400 pr-5">
                          {formatVnd(calcCommission(s.completedRevenue, commissionRate))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )
        )}
      </div>
    </>
  );
}
