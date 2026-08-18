'use client';

import React, { useEffect, useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { BusinessHoursService, BusinessHoursConfig } from '@/services/business-hours.service';
import { Clock, Check, Loader2, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const WEEKDAY_LABELS = [
  { value: 1, label: 'Thứ 2' },
  { value: 2, label: 'Thứ 3' },
  { value: 3, label: 'Thứ 4' },
  { value: 4, label: 'Thứ 5' },
  { value: 5, label: 'Thứ 6' },
  { value: 6, label: 'Thứ 7' },
  { value: 0, label: 'Chủ nhật' },
];

const DEFAULT_START = '08:00';
const DEFAULT_END = '18:00';
const DEFAULT_AUTO_REPLY =
  'Cảm ơn bạn đã nhắn tin! Hiện đang ngoài giờ làm việc, chúng tôi sẽ phản hồi sớm nhất có thể trong giờ hành chính.';

export default function BusinessHoursSettingsPage() {
  const currentRole = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('user');
      return raw ? (JSON.parse(raw)?.role || '').toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const canEdit = currentRole === 'orgadmin';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [activeDays, setActiveDays] = useState<Set<number>>(new Set([1, 2, 3, 4, 5]));
  const [start, setStart] = useState(DEFAULT_START);
  const [end, setEnd] = useState(DEFAULT_END);
  const [autoReplyMessage, setAutoReplyMessage] = useState(DEFAULT_AUTO_REPLY);
  const [timezone, setTimezone] = useState('Asia/Ho_Chi_Minh');

  useEffect(() => {
    BusinessHoursService.getConfig()
      .then((config) => {
        setEnabled(config.enabled);
        setTimezone(config.timezone);
        setAutoReplyMessage(config.autoReplyMessage);
        if (config.schedule.length > 0) {
          setActiveDays(new Set(config.schedule.map((d) => d.dayOfWeek)));
          setStart(config.schedule[0].start);
          setEnd(config.schedule[0].end);
        }
      })
      .catch(() => toast.error('Không tải được cấu hình giờ hành chính'))
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (day: number) => {
    setActiveDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  const [togglingEnabled, setTogglingEnabled] = useState(false);
  const handleToggleEnabled = async () => {
    if (!canEdit || togglingEnabled) return;
    const next = !enabled;
    setEnabled(next);
    setTogglingEnabled(true);
    try {
      const updated = await BusinessHoursService.updateConfig({ enabled: next });
      setEnabled(updated.enabled);
      toast.success(updated.enabled ? 'Đã BẬT giới hạn giờ hành chính' : 'Đã TẮT giới hạn giờ hành chính');
    } catch (err) {
      setEnabled(!next);
      toast.error((err as Error).message || 'Không thể lưu trạng thái bật/tắt');
    } finally {
      setTogglingEnabled(false);
    }
  };

  const handleSave = async () => {
    if (enabled && activeDays.size === 0) {
      toast.error('Chọn ít nhất 1 ngày làm việc trong tuần');
      return;
    }
    if (start >= end) {
      toast.error('Giờ bắt đầu phải trước giờ kết thúc');
      return;
    }
    setSaving(true);
    try {
      const schedule = Array.from(activeDays).map((dayOfWeek) => ({ dayOfWeek, start, end }));
      const updated: BusinessHoursConfig = await BusinessHoursService.updateConfig({
        enabled,
        timezone,
        schedule,
        autoReplyMessage,
      });
      setEnabled(updated.enabled);
      toast.success('Đã lưu cấu hình giờ hành chính');
    } catch (err) {
      toast.error((err as Error).message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar title="Giờ hành chính" />
      <div className="flex-1 overflow-y-auto p-6 bg-background text-foreground transition-colors duration-200">
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="text-xs text-muted-foreground font-normal leading-relaxed bg-muted/40 p-3.5 rounded-lg border border-border">
            Ngoài khung giờ này, khách nhắn tin sẽ nhận tin tự động báo bận, và hệ thống sẽ{' '}
            <strong>tạm ngừng tự động phân công</strong> hội thoại mới (hội thoại vẫn vào hàng chờ &quot;Chưa ai nhận&quot; như bình thường, chỉ không tự chọn người).
          </div>

          {!canEdit && (
            <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
              <Info className="w-4 h-4 shrink-0" />
              Chỉ Chủ doanh nghiệp mới chỉnh được cấu hình này — bạn đang xem ở chế độ chỉ đọc.
            </div>
          )}

          {loading ? (
            <Card className="border-border p-8">
              <Skeleton className="h-40 w-full" />
            </Card>
          ) : (
            <Card className="border-border bg-card shadow-xs">
              <CardContent className="p-6 space-y-5">
                {/* Switch */}
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      <Label htmlFor="bh-switch" className="text-sm font-semibold cursor-pointer">
                        Giới hạn theo giờ hành chính
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {enabled
                        ? 'Đang bật — chỉ áp dụng tự động trả lời + tạm ngừng auto-assign ngoài khung giờ.'
                        : 'Đang tắt — hoạt động 24/7 như trước, không giới hạn.'}
                    </p>
                  </div>
                  <Switch
                    id="bh-switch"
                    disabled={!canEdit || togglingEnabled}
                    checked={enabled}
                    onCheckedChange={handleToggleEnabled}
                  />
                </div>

                {/* Days */}
                <div className="space-y-2 pt-2 border-t border-border">
                  <Label className="text-xs font-semibold">Ngày làm việc trong tuần</Label>
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAY_LABELS.map((d) => (
                      <Button
                        key={d.value}
                        type="button"
                        variant={activeDays.has(d.value) ? 'default' : 'outline'}
                        size="sm"
                        disabled={!canEdit}
                        onClick={() => toggleDay(d.value)}
                        className="text-xs font-medium h-8"
                      >
                        {d.label}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Hours */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Giờ bắt đầu</Label>
                    <Input
                      type="time"
                      disabled={!canEdit}
                      value={start}
                      onChange={(e) => setStart(e.target.value)}
                      className="text-xs h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Giờ kết thúc</Label>
                    <Input
                      type="time"
                      disabled={!canEdit}
                      value={end}
                      onChange={(e) => setEnd(e.target.value)}
                      className="text-xs h-9"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground font-mono">Múi giờ: {timezone} (giờ Việt Nam)</p>

                {/* Auto Reply */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tin nhắn tự động trả lời ngoài giờ</Label>
                  <Textarea
                    disabled={!canEdit}
                    value={autoReplyMessage}
                    onChange={(e) => setAutoReplyMessage(e.target.value)}
                    rows={3}
                    maxLength={1000}
                    className="text-xs resize-none"
                  />
                </div>

                {canEdit && (
                  <div className="flex justify-end pt-2 border-t border-border">
                    <Button
                      onClick={handleSave}
                      disabled={saving}
                      size="sm"
                      className="text-xs font-semibold gap-1.5"
                    >
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      <span>Lưu cấu hình</span>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
