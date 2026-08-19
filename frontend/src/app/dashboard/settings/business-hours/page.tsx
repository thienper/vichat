'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { BusinessHoursService, BusinessHoursConfig } from '@/services/business-hours.service';
import {
  Clock, Check, Loader2, Info, Moon, Sun, MessageSquare, ShieldCheck,
  Sparkles, Calendar, ArrowRight, Bot, User, CheckCircle2, AlertCircle,
  HelpCircle,
} from 'lucide-react';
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

const TEMPLATES = [
  {
    title: 'Tiêu chuẩn',
    text: 'Cảm ơn bạn đã nhắn tin! Hiện đang ngoài giờ làm việc, chúng tôi sẽ phản hồi sớm nhất có thể trong giờ hành chính.',
  },
  {
    title: 'Hẹn sáng mai',
    text: 'Chào bạn! Shop đã kết thúc ca làm việc hôm nay. Chuyên viên tư vấn sẽ liên hệ lại với bạn vào 08:30 sáng mai nhé!',
  },
  {
    title: 'Kèm Hotline gấp',
    text: 'Chào bạn, hiện ngoài giờ làm việc. Nếu cần hỗ trợ khẩn cấp về đơn hàng, vui lòng gọi Hotline/Zalo: 0988.xxx.xxx. Xin cảm ơn!',
  },
];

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
  const [togglingEnabled, setTogglingEnabled] = useState(false);

  useEffect(() => {
    BusinessHoursService.getConfig()
      .then((config) => {
        setEnabled(config.enabled);
        setTimezone(config.timezone || 'Asia/Ho_Chi_Minh');
        setAutoReplyMessage(config.autoReplyMessage || DEFAULT_AUTO_REPLY);
        if (config.schedule && config.schedule.length > 0) {
          setActiveDays(new Set(config.schedule.map((d) => d.dayOfWeek)));
          setStart(config.schedule[0].start || DEFAULT_START);
          setEnd(config.schedule[0].end || DEFAULT_END);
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

  const setPresetDays = (type: 'all' | 'workdays' | 'mon-sat') => {
    if (type === 'all') setActiveDays(new Set([0, 1, 2, 3, 4, 5, 6]));
    if (type === 'workdays') setActiveDays(new Set([1, 2, 3, 4, 5]));
    if (type === 'mon-sat') setActiveDays(new Set([1, 2, 3, 4, 5, 6]));
  };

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
      toast.success('Đã lưu cấu hình giờ hành chính thành công');
    } catch (err) {
      toast.error((err as Error).message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  // Real-time calculation: Is currently within business hours?
  const isCurrentlyWorking = useMemo(() => {
    if (!enabled) return true; // Always 24/7 if disabled
    const now = new Date();
    const currentDay = now.getDay();
    if (!activeDays.has(currentDay)) return false;

    const currentHourMin = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return currentHourMin >= start && currentHourMin <= end;
  }, [enabled, activeDays, start, end]);

  return (
    <>
      <Topbar title="Giờ hành chính" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Info Banner */}
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-muted/40 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                Cấu hình Khung giờ Làm việc &amp; Tự động phản hồi Ngoài giờ
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Ngoài khung giờ này, khách nhắn tin sẽ nhận tin tự động báo bận, và hệ thống sẽ <strong>tạm ngừng tự động phân công</strong> hội thoại mới (hội thoại vẫn vào hàng chờ &quot;Chưa ai nhận&quot; như bình thường, chỉ không tự chọn người).
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={`text-xs px-3 py-1 font-semibold ${
              enabled
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-slate-500/30 bg-slate-500/10 text-muted-foreground'
            }`}
          >
            {enabled ? '● Đang kích hoạt' : '○ Chế độ 24/7 (Không giới hạn)'}
          </Badge>
        </div>

        {!canEdit && (
          <div className="flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3.5">
            <Info className="w-4 h-4 shrink-0" />
            Chỉ Chủ doanh nghiệp (OrgAdmin) mới chỉnh được cấu hình này — bạn đang xem ở chế độ chỉ đọc.
          </div>
        )}

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Form Settings (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            
            {loading ? (
              <Card className="border-border p-8">
                <Skeleton className="h-64 w-full" />
              </Card>
            ) : (
              <>
                {/* Schedule Card */}
                <Card className="border-border bg-card shadow-xs">
                  <CardHeader className="pb-3 border-b border-border">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                        <Calendar className="w-4 h-4 text-primary" />
                        <span>Lịch làm việc trong tuần</span>
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Label htmlFor="bh-switch" className="text-xs font-medium cursor-pointer text-muted-foreground">
                          {enabled ? 'Bật giới hạn' : 'Tắt'}
                        </Label>
                        <Switch
                          id="bh-switch"
                          disabled={!canEdit || togglingEnabled}
                          checked={enabled}
                          onCheckedChange={handleToggleEnabled}
                        />
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="p-5 space-y-5">
                    {/* Day Selection */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">Các ngày làm việc</Label>
                        {canEdit && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPresetDays('workdays')}
                              className="text-[10px] text-primary hover:underline bg-primary/10 px-2 py-0.5 rounded font-medium"
                            >
                              Thứ 2 - Thứ 6
                            </button>
                            <button
                              type="button"
                              onClick={() => setPresetDays('mon-sat')}
                              className="text-[10px] text-primary hover:underline bg-primary/10 px-2 py-0.5 rounded font-medium"
                            >
                              Thứ 2 - Thứ 7
                            </button>
                            <button
                              type="button"
                              onClick={() => setPresetDays('all')}
                              className="text-[10px] text-primary hover:underline bg-primary/10 px-2 py-0.5 rounded font-medium"
                            >
                              Cả tuần
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 pt-1">
                        {WEEKDAY_LABELS.map((d) => (
                          <Button
                            key={d.value}
                            type="button"
                            variant={activeDays.has(d.value) ? 'default' : 'outline'}
                            size="sm"
                            disabled={!canEdit || !enabled}
                            onClick={() => toggleDay(d.value)}
                            className="text-xs font-semibold h-9"
                          >
                            {d.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    {/* Time Inputs */}
                    <div className="space-y-2 pt-3 border-t border-border">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">Khung giờ hoạt động mỗi ngày</Label>
                        {canEdit && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => { setStart('08:00'); setEnd('17:30'); }}
                              className="text-[10px] text-primary hover:underline bg-primary/10 px-2 py-0.5 rounded font-medium"
                            >
                              08:00 - 17:30
                            </button>
                            <button
                              type="button"
                              onClick={() => { setStart('08:30'); setEnd('18:00'); }}
                              className="text-[10px] text-primary hover:underline bg-primary/10 px-2 py-0.5 rounded font-medium"
                            >
                              08:30 - 18:00
                            </button>
                            <button
                              type="button"
                              onClick={() => { setStart('08:00'); setEnd('22:00'); }}
                              className="text-[10px] text-primary hover:underline bg-primary/10 px-2 py-0.5 rounded font-medium"
                            >
                              08:00 - 22:00
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">Giờ bắt đầu ca</Label>
                          <Input
                            type="time"
                            disabled={!canEdit || !enabled}
                            value={start}
                            onChange={(e) => setStart(e.target.value)}
                            className="text-xs h-9 bg-background"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium text-muted-foreground">Giờ kết thúc ca</Label>
                          <Input
                            type="time"
                            disabled={!canEdit || !enabled}
                            value={end}
                            onChange={(e) => setEnd(e.target.value)}
                            className="text-xs h-9 bg-background"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-muted-foreground pt-1">
                        Múi giờ chuẩn: <span className="font-mono font-medium text-foreground">{timezone}</span> (Việt Nam UTC+7)
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Auto Reply Message Card */}
                <Card className="border-border bg-card shadow-xs">
                  <CardHeader className="pb-3 border-b border-border">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                      <MessageSquare className="w-4 h-4 text-primary" />
                      <span>Tin nhắn tự động phản hồi ngoài giờ</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">Nội dung tin nhắn trả lời tự động</Label>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {autoReplyMessage.length}/1000
                        </span>
                      </div>

                      <Textarea
                        disabled={!canEdit}
                        value={autoReplyMessage}
                        onChange={(e) => setAutoReplyMessage(e.target.value)}
                        rows={4}
                        maxLength={1000}
                        placeholder="Nhập nội dung tin nhắn tự động khi khách hàng nhắn tin ngoài giờ..."
                        className="text-xs resize-none bg-background"
                      />
                    </div>

                    {/* Quick Template Chips */}
                    {canEdit && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] text-muted-foreground font-medium">Gợi ý mẫu tin:</span>
                        <div className="flex flex-wrap gap-2">
                          {TEMPLATES.map((tmpl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setAutoReplyMessage(tmpl.text)}
                              className="text-xs px-2.5 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted hover:border-primary/40 text-foreground transition text-left"
                            >
                              ✨ {tmpl.title}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {canEdit && (
                      <div className="flex justify-end pt-3 border-t border-border">
                        <Button
                          onClick={handleSave}
                          disabled={saving}
                          size="sm"
                          className="text-xs font-semibold gap-1.5 shadow-xs"
                        >
                          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                          <span>Lưu cấu hình giờ hành chính</span>
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

          </div>

          {/* Right Column: Live Chat Preview & Realtime Status (lg:col-span-5) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Realtime Status Indicator Card */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Clock className="w-4 h-4 text-primary" />
                  <span>Trạng thái hệ thống hiện tại</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div
                  className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                    isCurrentlyWorking
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-indigo-500/30 bg-indigo-500/10 text-indigo-800 dark:text-indigo-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isCurrentlyWorking ? 'bg-emerald-500 text-white' : 'bg-indigo-500 text-white'
                    }`}
                  >
                    {isCurrentlyWorking ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-xs font-bold">
                      {isCurrentlyWorking ? '🟢 Đang trong giờ làm việc' : '🌙 Đang ngoài khung giờ làm việc'}
                    </p>
                    <p className="text-[11px] opacity-90 mt-0.5">
                      {isCurrentlyWorking
                        ? 'Tin nhắn khách đến sẽ được tiếp nhận và phân công nhân viên bình thường.'
                        : 'Hệ thống sẽ gửi ngay tin nhắn tự động báo bận và đưa vào hàng chờ.'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Live Chat Bubble Preview */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Bot className="w-4 h-4 text-primary" />
                  <span>Mô phỏng tin nhắn phản hồi (Live Preview)</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="p-4 rounded-xl bg-slate-900 text-slate-100 space-y-3 shadow-inner border border-slate-800">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800 pb-2">
                    <span className="flex items-center gap-1 font-medium">
                      <User className="w-3 h-3 text-blue-400" /> Khách hàng nhắn tin lúc 21:30 (Ngoài giờ)
                    </span>
                    <span>Hôm nay</span>
                  </div>

                  {/* Customer Inbound Bubble */}
                  <div className="flex items-start gap-2">
                    <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                      KH
                    </div>
                    <div className="bg-slate-800 text-slate-200 text-xs px-3 py-2 rounded-2xl rounded-tl-none max-w-[85%] leading-relaxed">
                      Shop ơi còn mẫu đầm dạ hội màu xanh size M không ạ?
                    </div>
                  </div>

                  {/* System Outbound Auto-Reply Bubble */}
                  <div className="flex items-start gap-2 justify-end pt-1">
                    <div className="bg-primary text-primary-foreground text-xs px-3.5 py-2.5 rounded-2xl rounded-tr-none max-w-[88%] leading-relaxed shadow-sm">
                      <div className="flex items-center gap-1 text-[10px] opacity-80 font-semibold mb-1">
                        <Sparkles className="w-3 h-3" /> VieChat Tự động trả lời:
                      </div>
                      <p className="whitespace-pre-line text-xs font-medium">
                        {autoReplyMessage || '...'}
                      </p>
                    </div>
                    <div className="w-6 h-6 rounded-full bg-primary/20 text-primary-foreground flex items-center justify-center text-[10px] font-bold shrink-0">
                      🤖
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-500 text-center pt-1 italic">
                    ⚡ Phản hồi lập tức trong vòng 1-2 giây
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Workflow Guide */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Quy trình vận hành ngoài giờ</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs text-muted-foreground leading-relaxed">
                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[11px]">
                    1
                  </div>
                  <p>
                    <strong>Gửi tin báo bận tức thì:</strong> Khách hàng an tâm vì biết shop nhận được tin và sẽ xử lý sớm.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[11px]">
                    2
                  </div>
                  <p>
                    <strong>Tạm dừng phân bổ tự động:</strong> Giúp nhân viên nghỉ ngơi, tránh bị chuông thông báo làm phiền ban đêm.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </div>
                  <p>
                    <strong>Tiếp quản đầu ca sáng:</strong> Hội thoại sẵn sàng trong hàng chờ để nhân viên ưu tiên xử lý ngay khi mở ca.
                  </p>
                </div>
              </CardContent>
            </Card>

          </div>

        </div>

      </div>
    </>
  );
}
