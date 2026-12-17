'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { PageContainer, StatCard, StatGrid } from '@/components/shared';
import toast from 'react-hot-toast';
import { AntiBanService, AntiBanConfig, AntiBanStats } from '@/services/anti-ban.service';
import {
  ShieldCheck, ShieldAlert, Clock, Check, AlertTriangle, Info, Save, RotateCcw,
  Zap, Shield, ArrowUpRight, BarChart3
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

export default function AntiBanSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<AntiBanStats | null>(null);
  const [config, setConfig] = useState<AntiBanConfig>({
    enabled: true,
    workHoursEnabled: true,
    workHoursFrom: '07:00 AM',
    workHoursTo: '11:30 PM',
    dailyCapOut: 500,
    minIntervalSec: 20,
    maxIntervalSec: 40,
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [cfgData, statsData] = await Promise.all([
        AntiBanService.getConfig(),
        AntiBanService.getStats(),
      ]);
      setConfig(cfgData);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to load anti-ban config', err);
      toast.error('Không thể tải cấu hình anti-ban');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const intervalInvalid = config.maxIntervalSec < config.minIntervalSec;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (intervalInvalid) {
      toast.error('Giãn cách không hợp lệ: giá trị "đến" phải lớn hơn hoặc bằng giá trị "từ"');
      return;
    }
    setSaving(true);
    try {
      await AntiBanService.saveConfig(config);
      toast.success('Đã lưu cấu hình chống khóa tài khoản (anti-ban) thành công!');
      // Refresh stats
      const statsData = await AntiBanService.getStats();
      setStats(statsData);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar title="Cấu hình Chống khóa Tài khoản (Anti-Ban)" />
      <PageContainer className="select-none">
        {/* Status Dashboard Banner */}
        {stats && (
          <StatGrid cols={3}>
            <StatCard
              icon={BarChart3}
              label="Đã gửi hôm nay"
              value={
                <>
                  {stats.todayOutboundCount} <span className="text-xs font-normal text-muted-foreground">/ {stats.config.dailyCapOut} tin</span>
                </>
              }
              aside={
                <Badge
                  variant="outline"
                  className={
                    stats.remainingQuota > 100
                      ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                      : stats.remainingQuota > 0
                      ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                      : 'border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10'
                  }
                >
                  Còn {stats.remainingQuota} tin
                </Badge>
              }
            />

            <StatCard
              icon={Clock}
              label="Khung giờ an toàn"
              value={`${stats.config.workHoursFrom} - ${stats.config.workHoursTo}`}
              aside={
                <Badge
                  variant="outline"
                  className={
                    stats.isWithinWorkHours
                      ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                      : 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                  }
                >
                  {stats.isWithinWorkHours ? 'Trong giờ' : 'Ngoài giờ'}
                </Badge>
              }
            />

            <StatCard
              icon={ShieldCheck}
              label="Trạng thái Anti-Ban"
              value={stats.config.enabled ? 'Đang bảo vệ 24/7' : 'Đã tắt bảo vệ'}
              aside={
                <Badge
                  variant="outline"
                  className={
                    stats.config.enabled
                      ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                      : 'border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10'
                  }
                >
                  {stats.config.enabled ? 'Hoạt động' : 'Tạm dừng'}
                </Badge>
              }
            />
          </StatGrid>
        )}

        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="p-4 sm:p-6 pb-3 sm:pb-4 border-b border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm sm:text-base font-semibold flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                <span>Bảo vệ tài khoản &amp; Giới hạn gửi tin an toàn</span>
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                Thuật toán bảo vệ tài khoản Zalo, Facebook Messenger và Telegram khỏi các bộ lọc spam.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={loading}
              className="text-xs h-8 shrink-0"
            >
              Làm mới
            </Button>
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Master Switch */}
                <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/20">
                  <div className="space-y-0.5">
                    <Label htmlFor="master-antiban" className="text-xs font-semibold cursor-pointer">
                      Bật hệ thống Anti-ban
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Tự động giãn cách thời gian gửi tin, giới hạn hạn mức ngày và bảo vệ tài khoản khỏi quét spam.
                    </p>
                  </div>
                  <Switch
                    id="master-antiban"
                    checked={config.enabled}
                    onCheckedChange={(checked) => setConfig({ ...config, enabled: checked })}
                  />
                </div>

                {/* Section 1: Hạn mức ngày & Giãn cách */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-primary" /> Giới hạn cơ bản &amp; Giãn cách tin nhắn
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Giới hạn tin gửi tối đa / ngày (Daily Cap)</Label>
                      <Input
                        type="number"
                        value={config.dailyCapOut}
                        onChange={(e) => setConfig({ ...config, dailyCapOut: Number(e.target.value) })}
                        className="text-xs h-9"
                      />
                      <span className="text-[11px] text-muted-foreground">Khuyến nghị: 300 - 500 tin/ngày cho tài khoản cá nhân.</span>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Giãn cách ngẫu nhiên giữa 2 tin (giây)</Label>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-muted-foreground">Từ</span>
                        <Input
                          type="number"
                          value={config.minIntervalSec}
                          onChange={(e) => setConfig({ ...config, minIntervalSec: Number(e.target.value) })}
                          min={1}
                          className={`text-xs h-9 ${intervalInvalid || config.minIntervalSec < 10 ? 'border-amber-500 text-amber-600 dark:text-amber-400' : ''}`}
                        />
                        <span className="text-[11px] text-muted-foreground">đến</span>
                        <Input
                          type="number"
                          value={config.maxIntervalSec}
                          onChange={(e) => setConfig({ ...config, maxIntervalSec: Number(e.target.value) })}
                          min={1}
                          className={`text-xs h-9 ${intervalInvalid ? 'border-rose-500 text-rose-600 dark:text-rose-400' : ''}`}
                        />
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        Sau mỗi tin, hệ thống đợi một khoảng ngẫu nhiên trong khoảng này mới gửi tin kế tiếp trên cùng kênh
                        (áp dụng cho Gửi hàng loạt, Follow-up và Sinh nhật). Khuyến nghị: 20 - 40 giây.
                      </span>

                      {intervalInvalid && (
                        <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                          Giá trị &quot;đến&quot; phải lớn hơn hoặc bằng giá trị &quot;từ&quot;.
                        </p>
                      )}

                      {!intervalInvalid && config.minIntervalSec < 10 && (
                        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-[11px] mt-1.5 animate-in fade-in duration-200">
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <strong>Cảnh báo nguy cơ khóa tài khoản (Anti-Ban Alert):</strong>
                            <p className="mt-0.5 leading-relaxed">
                              Khoảng cách dưới <strong>10 giây/tin</strong> rất dễ bị thuật toán Zalo/Facebook phát hiện hành vi tự động bất thường và tạm khóa tài khoản (Checkpoint/Khóa 24h). Khuyến nghị an toàn: <strong>Từ 20 đến 40 giây</strong>.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 2: Khung giờ làm việc an toàn */}
                <div className="space-y-4 pt-4 border-t border-border">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-primary" /> Khung giờ gửi tin an toàn (Work Hours)
                    </h3>
                    <div className="flex items-center gap-2">
                      <Switch
                        id="workhours-switch"
                        checked={config.workHoursEnabled}
                        onCheckedChange={(checked) => setConfig({ ...config, workHoursEnabled: checked })}
                      />
                      <Label htmlFor="workhours-switch" className="text-xs font-medium cursor-pointer">
                        {config.workHoursEnabled ? 'Đang bật' : 'Đang tắt'}
                      </Label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Bắt đầu từ</Label>
                      <Input
                        value={config.workHoursFrom}
                        onChange={(e) => setConfig({ ...config, workHoursFrom: e.target.value })}
                        placeholder="vd: 07:00 AM"
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Đến kết thúc lúc</Label>
                      <Input
                        value={config.workHoursTo}
                        onChange={(e) => setConfig({ ...config, workHoursTo: e.target.value })}
                        placeholder="vd: 11:30 PM"
                        className="text-xs h-9"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Ngoài khung giờ này, các chiến dịch gửi tin tự động &amp; follow-up sẽ tạm hoãn đến sáng hôm sau để tránh bị quét spam ban đêm.
                  </p>
                </div>

                {/* Submit Action */}
                <div className="flex justify-end pt-4 border-t border-border">
                  <Button type="submit" disabled={saving} size="sm" className="text-xs font-semibold gap-1.5">
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Đang lưu...' : 'Lưu cấu hình Anti-ban'}</span>
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </PageContainer>
    </>
  );
}
