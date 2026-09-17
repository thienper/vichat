'use client';

import React, { useEffect, useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { SlaService, SlaConfig } from '@/services/sla.service';
import {
  Timer, Loader2, Info, Check, ShieldCheck, AlertTriangle, Bell,
  TrendingUp, Zap, Clock, UserCheck, AlertCircle, Sparkles, CheckCircle2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const DEFAULT_MINUTES = 15;

const PRESET_MINUTES = [
  { value: 5, label: '⚡ 5 phút (Tốc độ cao)' },
  { value: 15, label: '⏱️ 15 phút (Chuẩn)' },
  { value: 30, label: '⏳ 30 phút (Linh hoạt)' },
  { value: 60, label: '🕐 60 phút' },
];

export default function SlaSettingsPage() {
  const currentRole = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('user');
      return raw ? (JSON.parse(raw)?.role || '').toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const canEdit = currentRole === 'orgadmin' || currentRole === 'manager';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingEnabled, setTogglingEnabled] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);

  useEffect(() => {
    SlaService.getConfig()
      .then((config) => {
        setEnabled(config.enabled);
        setMinutes(config.firstResponseMinutes || DEFAULT_MINUTES);
      })
      .catch(() => toast.error('Không tải được cấu hình SLA'))
      .finally(() => setLoading(false));
  }, []);

  const handleToggleEnabled = async () => {
    if (!canEdit || togglingEnabled) return;
    const next = !enabled;
    setEnabled(next);
    setTogglingEnabled(true);
    try {
      const updated = await SlaService.updateConfig({ enabled: next });
      setEnabled(updated.enabled);
      toast.success(updated.enabled ? 'Đã BẬT theo dõi SLA phản hồi' : 'Đã TẮT theo dõi SLA');
    } catch (err) {
      setEnabled(!next);
      toast.error((err as Error).message || 'Không thể lưu trạng thái bật/tắt');
    } finally {
      setTogglingEnabled(false);
    }
  };

  const handleSaveThreshold = async () => {
    if (!Number.isInteger(minutes) || minutes < 1) {
      toast.error('Ngưỡng SLA phải là số nguyên phút lớn hơn 0');
      return;
    }
    setSaving(true);
    try {
      const updated = await SlaService.updateConfig({ firstResponseMinutes: minutes });
      setMinutes(updated.firstResponseMinutes);
      toast.success('Đã lưu ngưỡng SLA phản hồi thành công');
    } catch (err) {
      toast.error((err as Error).message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar title="SLA phản hồi" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Info Banner */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border border-border bg-muted/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                Quản lý Tiêu chuẩn Thời gian Phản hồi Khách hàng (SLA)
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Tính từ lúc 1 hội thoại được <strong>gán</strong> cho nhân viên tới lúc họ gửi tin nhắn đầu tiên. Quá ngưỡng mà chưa trả lời, hệ thống sẽ cảnh báo cho Quản lý / Chủ doanh nghiệp.
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={`text-xs px-3 py-1 font-semibold whitespace-nowrap shrink-0 ${
              enabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-slate-500/30 bg-slate-500/10 text-muted-foreground'
            }`}
          >
            {enabled ? '● Đang giám sát SLA' : '○ Đang tắt giám sát'}
          </Badge>
        </div>

        {!canEdit && (
          <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3.5">
            <Info className="w-4 h-4 shrink-0" />
            Chỉ Chủ doanh nghiệp (OrgAdmin) mới chỉnh được cấu hình này — bạn đang xem ở chế độ chỉ đọc.
          </div>
        )}

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          
          {/* Left Column: SLA Form Settings (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            
            {loading ? (
              <Card className="border-border p-8">
                <Skeleton className="h-64 w-full" />
              </Card>
            ) : (
              <>
                {/* Main Threshold Configuration Card */}
                <Card className="border-border bg-card shadow-xs">
                  <CardHeader className="pb-3 border-b border-border">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                        <Timer className="w-4 h-4 text-primary" />
                        <span>Thiết lập Theo dõi SLA Phản hồi đầu tiên</span>
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Label htmlFor="sla-switch" className="text-xs font-medium cursor-pointer text-muted-foreground">
                          {enabled ? 'Đang bật' : 'Đang tắt'}
                        </Label>
                        <Switch
                          id="sla-switch"
                          disabled={!canEdit || togglingEnabled}
                          checked={enabled}
                          onCheckedChange={handleToggleEnabled}
                        />
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 space-y-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">Ngưỡng phản hồi tối đa (Phút)</Label>
                        <span className="text-[11px] text-muted-foreground">
                          Tương đương: <strong className="text-foreground">{minutes} phút</strong> ({Math.floor(minutes / 60)} giờ {minutes % 60} phút)
                        </span>
                      </div>

                      <Input
                        type="number"
                        min={1}
                        max={1440}
                        disabled={!canEdit || !enabled}
                        value={minutes}
                        onChange={(e) => setMinutes(parseInt(e.target.value, 10) || 0)}
                        className="text-xs h-9 bg-background font-mono"
                      />

                      {/* Preset Shortcuts */}
                      {canEdit && enabled && (
                        <div className="space-y-1.5 pt-1">
                          <span className="text-[11px] text-muted-foreground font-medium">Chọn nhanh ngưỡng phổ biến:</span>
                          <div className="flex flex-wrap gap-2">
                            {PRESET_MINUTES.map((p) => (
                              <button
                                key={p.value}
                                type="button"
                                onClick={() => setMinutes(p.value)}
                                className={`text-xs px-2.5 py-1 rounded-md border transition ${
                                  minutes === p.value
                                    ? 'bg-primary text-primary-foreground font-semibold border-primary'
                                    : 'border-border bg-muted/40 hover:bg-muted text-foreground'
                                }`}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {canEdit && (
                      <div className="flex justify-end pt-3 border-t border-border">
                        <Button
                          onClick={handleSaveThreshold}
                          disabled={saving || !enabled}
                          size="sm"
                          className="text-xs font-semibold gap-1.5 shadow-xs"
                        >
                          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                          <span>Lưu ngưỡng SLA</span>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* SLA Warning Levels Card */}
                <Card className="border-border bg-card shadow-xs">
                  <CardHeader className="pb-3 border-b border-border">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      <span>Cấp độ Cảnh báo &amp; Phản hồi SLA</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-3">
                    <div className="p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 flex items-start gap-3 text-xs">
                      <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                        ✓
                      </div>
                      <div>
                        <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                          Khung An Toàn (&lt; 50% thời gian SLA)
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Nhân viên trả lời trong vòng <strong>{Math.ceil(minutes * 0.5)} phút đầu</strong>. Đạt chuẩn chất lượng dịch vụ xuất sắc.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-amber-500/20 bg-amber-500/5 flex items-start gap-3 text-xs">
                      <div className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                        !
                      </div>
                      <div>
                        <p className="font-semibold text-amber-800 dark:text-amber-300">
                          Khung Cảnh Báo Vàng (50% - 80% thời gian)
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Hệ thống đánh dấu hội thoại cần ưu tiên trong hộp thư của nhân viên để kịp phản hồi trước hạn.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg border border-destructive/20 bg-destructive/5 flex items-start gap-3 text-xs">
                      <div className="w-6 h-6 rounded-full bg-destructive text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                        ✕
                      </div>
                      <div>
                        <p className="font-semibold text-destructive">
                          Báo Động Đỏ — Vi Phạm SLA (&gt; {minutes} phút)
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Tự động gửi thông báo chuông 🔔 cho Quản lý / Chủ shop để can thiệp kịp thời, tránh mất khách.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </>
            )}

          </div>

          {/* Right Column: Timeline Simulation & Conversion Impact (lg:col-span-5) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* SLA Flow Timeline Simulation */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Zap className="w-4 h-4 text-primary" />
                  <span>Mô phỏng Quy trình Giám sát SLA</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3.5">
                <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                  
                  {/* Step 1 */}
                  <div className="relative">
                    <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-primary text-white flex items-center justify-center text-[9px] font-bold">
                      1
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Gán hội thoại cho Nhân viên</p>
                      <p className="text-[11px] text-muted-foreground">
                        Khách nhắn tin mới hoặc chuyển từ hàng chờ sang nhân viên phụ trách.
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="relative">
                    <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center text-[9px] font-bold">
                      2
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Đồng hồ đếm ngược SLA kích hoạt</p>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        Bắt đầu đếm ngược: {minutes}:00 phút
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="relative">
                    <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[9px] font-bold">
                      3
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground">Ghi nhận phản hồi đầu tiên</p>
                      <p className="text-[11px] text-muted-foreground">
                        Nhân viên gửi tin nhắn trả lời khách hàng ➔ SLA dừng đếm và ghi nhận tỷ lệ đạt chuẩn.
                      </p>
                    </div>
                  </div>

                </div>
              </CardContent>
            </Card>

            {/* Business Impact Metrics Card */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <span>Tác động của Tốc độ Phản hồi</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs">
                <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">Tỷ lệ chốt đơn</p>
                    <p className="text-[11px] text-muted-foreground">Khi phản hồi dưới 5 phút</p>
                  </div>
                  <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    +350%
                  </span>
                </div>

                <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">Tỷ lệ khách rời bỏ</p>
                    <p className="text-[11px] text-muted-foreground">Chuyển sang đối thủ cạnh tranh</p>
                  </div>
                  <span className="text-lg font-bold text-destructive font-mono">
                    -70%
                  </span>
                </div>

                <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">Mức độ hài lòng CSAT</p>
                    <p className="text-[11px] text-muted-foreground">Đánh giá trung bình từ khách hàng</p>
                  </div>
                  <span className="text-lg font-bold text-primary font-mono">
                    4.9 / 5.0
                  </span>
                </div>
              </CardContent>
            </Card>

          </div>

        </div>

      </div>
    </>
  );
}
