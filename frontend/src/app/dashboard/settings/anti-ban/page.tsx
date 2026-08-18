'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { AntiBanService, AntiBanConfig } from '@/services/anti-ban.service';
import {
  ShieldCheck, ShieldAlert, Clock, Check, AlertTriangle, Info, Save, RotateCcw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

export default function AntiBanSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<AntiBanConfig>({
    enabled: true,
    workHoursEnabled: true,
    workHoursFrom: '07:00 AM',
    workHoursTo: '11:30 PM',
    dailyCapOut: 500,
    minIntervalSec: 3,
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

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await AntiBanService.getConfig();
        setConfig(data);
      } catch (err) {
        console.error('Failed to load anti-ban config', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await AntiBanService.saveConfig(config);
      toast.success('Đã lưu cấu hình chống khóa tài khoản (anti-ban)!');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar title="Cấu hình anti-ban" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="pb-3 border-b border-border">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <span>Bảo vệ tài khoản &amp; Giới hạn gửi tin an toàn</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {loading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/20">
                  <div className="space-y-0.5">
                    <Label htmlFor="master-antiban" className="text-xs font-semibold cursor-pointer">
                      Bật hệ thống Anti-ban
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Tự động giãn cách thời gian gửi tin, chống spam và khóa tài khoản Zalo / Facebook.
                    </p>
                  </div>
                  <Switch
                    id="master-antiban"
                    checked={config.enabled}
                    onCheckedChange={(checked) => setConfig({ ...config, enabled: checked })}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Giới hạn tin gửi tối đa / ngày</Label>
                    <Input
                      type="number"
                      value={config.dailyCapOut}
                      onChange={(e) => setConfig({ ...config, dailyCapOut: Number(e.target.value) })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Khoảng cách tối thiểu giữa 2 tin (giây)</Label>
                    <Input
                      type="number"
                      value={config.minIntervalSec}
                      onChange={(e) => setConfig({ ...config, minIntervalSec: Number(e.target.value) })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Số ngày Warm-up cho tài khoản mới</Label>
                    <Input
                      type="number"
                      value={config.warmUpDays}
                      onChange={(e) => setConfig({ ...config, warmUpDays: Number(e.target.value) })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Tin tối đa trong chu kỳ gửi nhanh (Burst)</Label>
                    <Input
                      type="number"
                      value={config.burstMaxMessages}
                      onChange={(e) => setConfig({ ...config, burstMaxMessages: Number(e.target.value) })}
                      className="text-xs h-9"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t border-border">
                  <Button type="submit" disabled={saving} size="sm" className="text-xs font-semibold gap-1.5">
                    <Save className="w-3.5 h-3.5" />
                    <span>Lưu cấu hình</span>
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
