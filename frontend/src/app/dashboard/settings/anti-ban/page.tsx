'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { AntiBanService, AntiBanConfig, AntiBanStats } from '@/services/anti-ban.service';
import {
  ShieldCheck, ShieldAlert, Clock, Check, AlertTriangle, Info, Save, RotateCcw,
  Zap, Flame, Shield, ArrowUpRight, BarChart3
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
    minIntervalSec: 10,
    warmUpDays: 40,
    warmUpCapDays1to7: 58,
    warmUpCapDays8to40: 500,
    burstMaxMessages: 40,
    burstSec: 240,
    duplicateMaxCustomers: 5,
    duplicateSec: 3600,
    phoneLookupMaxPer10Min: 5,
    bannerBurstRed: 8,
    bannerCapPercentRed: 80,
    bannerCapPercentYellow: 50,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Status Dashboard Banner */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <Card className="border-border bg-card shadow-xs">
              <CardContent className="p-3.5 sm:p-4 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                    <BarChart3 className="w-3.5 h-3.5 text-primary" /> Đã gửi hôm nay
                  </span>
                  <p className="text-lg sm:text-xl font-bold text-foreground">
                    {stats.todayOutboundCount} <span className="text-xs font-normal text-muted-foreground">/ {stats.config.dailyCapOut} tin</span>
                  </p>
                </div>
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
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-xs">
              <CardContent className="p-3.5 sm:p-4 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-primary" /> Khung giờ an toàn
                  </span>
                  <p className="text-xs sm:text-sm font-semibold text-foreground">
                    {stats.config.workHoursFrom} - {stats.config.workHoursTo}
                  </p>
                </div>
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
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-xs sm:col-span-2 lg:col-span-1">
              <CardContent className="p-3.5 sm:p-4 flex items-center justify-between">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Trạng thái Anti-Ban
                  </span>
                  <p className="text-xs sm:text-sm font-semibold text-foreground">
                    {stats.config.enabled ? 'Đang bảo vệ 24/7' : 'Đã tắt bảo vệ'}
                  </p>
                </div>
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
              </CardContent>
            </Card>
          </div>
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
                      <Label className="text-xs font-medium">Khoảng cách tối thiểu giữa 2 tin (giây)</Label>
                      <Input
                        type="number"
                        value={config.minIntervalSec}
                        onChange={(e) => setConfig({ ...config, minIntervalSec: Number(e.target.value) })}
                        min={1}
                        className={`text-xs h-9 ${config.minIntervalSec < 10 ? 'border-amber-500 text-amber-600 dark:text-amber-400' : ''}`}
                      />
                      <span className="text-[11px] text-muted-foreground">Khuyến nghị: 10 - 30 giây để tránh bị nền tảng quét spam.</span>

                      {config.minIntervalSec < 10 && (
                        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-[11px] mt-1.5 animate-in fade-in duration-200">
                          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <strong>Cảnh báo nguy cơ khóa tài khoản (Anti-Ban Alert):</strong>
                            <p className="mt-0.5 leading-relaxed">
                              Khoảng cách dưới <strong>10 giây/tin</strong> rất dễ bị thuật toán Zalo/Facebook phát hiện hành vi tự động bất thường và tạm khóa tài khoản (Checkpoint/Khóa 24h). Khuyến nghị an toàn: <strong>Từ 10 đến 30 giây</strong>.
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

                {/* Section 3: Nuôi tài khoản & Chống Burst */}
                <div className="space-y-4 pt-4 border-t border-border">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-500" /> Nuôi tài khoản (Warm-up) &amp; Chống gửi nhanh dồn dập (Anti-Burst)
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Số ngày Warm-up (tài khoản mới)</Label>
                      <Input
                        type="number"
                        value={config.warmUpDays}
                        onChange={(e) => setConfig({ ...config, warmUpDays: Number(e.target.value) })}
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Hạn mức Ngày 1 - 7 (tin/ngày)</Label>
                      <Input
                        type="number"
                        value={config.warmUpCapDays1to7}
                        onChange={(e) => setConfig({ ...config, warmUpCapDays1to7: Number(e.target.value) })}
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Tin tối đa chu kỳ gửi nhanh (Burst)</Label>
                      <Input
                        type="number"
                        value={config.burstMaxMessages}
                        onChange={(e) => setConfig({ ...config, burstMaxMessages: Number(e.target.value) })}
                        className="text-xs h-9"
                      />
                    </div>
                  </div>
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
      </div>
    </>
  );
}
