'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import {
  BusinessHoursService,
  BusinessHoursConfig,
  HolidayRule,
  CompensatoryWorkDay,
} from '@/services/business-hours.service';
import {
  Clock, Check, Loader2, Info, Moon, Sun, MessageSquare, ShieldCheck,
  Sparkles, Calendar, ArrowRight, Bot, User, CheckCircle2, AlertCircle,
  HelpCircle, Plus, Trash2, CalendarDays, Flag, Briefcase, CalendarCheck,
  CalendarOff, Palmtree, X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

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

// Danh mục ngày nghỉ lễ chính thức cả năm tại Việt Nam
const VIETNAM_PUBLIC_HOLIDAYS_PRESET: HolidayRule[] = [
  {
    name: 'Tết Dương Lịch',
    startDate: '2026-01-01',
    endDate: '2026-01-01',
    isAnnualRecurring: true,
  },
  {
    name: 'Tết Nguyên Đán (Tết Âm Lịch)',
    startDate: '2026-02-16',
    endDate: '2026-02-22',
    isAnnualRecurring: false,
  },
  {
    name: 'Giỗ Tổ Hùng Vương (10/03 ÂL)',
    startDate: '2026-04-26',
    endDate: '2026-04-26',
    isAnnualRecurring: false,
  },
  {
    name: 'Ngày Chiến Thắng (30/04)',
    startDate: '2026-04-30',
    endDate: '2026-04-30',
    isAnnualRecurring: true,
  },
  {
    name: 'Quốc Tế Lao Động (01/05)',
    startDate: '2026-05-01',
    endDate: '2026-05-01',
    isAnnualRecurring: true,
  },
  {
    name: 'Quốc Khánh Nước CHXHCN Việt Nam (02/09)',
    startDate: '2026-09-01',
    endDate: '2026-09-02',
    isAnnualRecurring: true,
  },
];

function formatDateDisplay(ymd: string): string {
  if (!ymd) return '';
  const parts = ymd.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return ymd;
}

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
  const canEdit = currentRole === 'orgadmin' || currentRole === 'manager';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [activeDays, setActiveDays] = useState<Set<number>>(new Set([1, 2, 3, 4, 5]));
  const [start, setStart] = useState(DEFAULT_START);
  const [end, setEnd] = useState(DEFAULT_END);
  const [autoReplyMessage, setAutoReplyMessage] = useState(DEFAULT_AUTO_REPLY);
  const [timezone, setTimezone] = useState('Asia/Ho_Chi_Minh');
  const [togglingEnabled, setTogglingEnabled] = useState(false);

  // Holidays & Compensatory Days State
  const [holidays, setHolidays] = useState<HolidayRule[]>([]);
  const [compensatoryDays, setCompensatoryDays] = useState<CompensatoryWorkDay[]>([]);

  // Holiday Modal State
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayStartDate, setNewHolidayStartDate] = useState('');
  const [newHolidayEndDate, setNewHolidayEndDate] = useState('');
  const [newHolidayRecurring, setNewHolidayRecurring] = useState(false);

  // Compensatory Work Day Modal State
  const [showCompModal, setShowCompModal] = useState(false);
  const [newCompDate, setNewCompDate] = useState('');
  const [newCompNote, setNewCompNote] = useState('');
  const [newCompStart, setNewCompStart] = useState(DEFAULT_START);
  const [newCompEnd, setNewCompEnd] = useState(DEFAULT_END);

  useEffect(() => {
    BusinessHoursService.getConfig()
      .then((config) => {
        setEnabled(config.enabled);
        setTimezone(config.timezone || 'Asia/Ho_Chi_Minh');
        setAutoReplyMessage(config.autoReplyMessage || DEFAULT_AUTO_REPLY);
        setHolidays(config.holidays || []);
        setCompensatoryDays(config.compensatoryDays || []);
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

  const handlePreloadVietnamHolidays = () => {
    const existingNames = new Set(holidays.map((h) => h.name.trim().toLowerCase()));
    const toAdd = VIETNAM_PUBLIC_HOLIDAYS_PRESET.filter(
      (p) => !existingNames.has(p.name.trim().toLowerCase())
    );

    if (toAdd.length === 0) {
      toast('Tất cả ngày lễ chính thức đã có trong danh sách!', { icon: 'ℹ️' });
      return;
    }

    setHolidays((prev) => [...prev, ...toAdd]);
    toast.success(`Đã thêm ${toAdd.length} ngày lễ chính thức Việt Nam. Nhớ bấm "Lưu cấu hình"!`);
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHolidayName.trim()) {
      toast.error('Nhập tên ngày nghỉ lễ');
      return;
    }
    if (!newHolidayStartDate) {
      toast.error('Chọn ngày bắt đầu nghỉ');
      return;
    }
    const endDate = newHolidayEndDate || newHolidayStartDate;
    if (newHolidayStartDate > endDate) {
      toast.error('Ngày bắt đầu không được sau ngày kết thúc');
      return;
    }

    const newRule: HolidayRule = {
      name: newHolidayName.trim(),
      startDate: newHolidayStartDate,
      endDate,
      isAnnualRecurring: newHolidayRecurring,
    };

    setHolidays((prev) => [...prev, newRule]);
    setShowHolidayModal(false);
    setNewHolidayName('');
    setNewHolidayStartDate('');
    setNewHolidayEndDate('');
    setNewHolidayRecurring(false);
    toast.success('Đã thêm ngày nghỉ lễ vào danh sách tạm');
  };

  const handleDeleteHoliday = (index: number) => {
    setHolidays((prev) => prev.filter((_, i) => i !== index));
    toast.success('Đã xóa ngày nghỉ khỏi danh sách');
  };

  const handleAddCompensatoryDay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompDate) {
      toast.error('Chọn ngày đi làm bù');
      return;
    }
    if (newCompStart >= newCompEnd) {
      toast.error('Giờ bắt đầu làm bù phải trước giờ kết thúc');
      return;
    }

    const newComp: CompensatoryWorkDay = {
      date: newCompDate,
      note: newCompNote.trim() || undefined,
      start: newCompStart,
      end: newCompEnd,
    };

    setCompensatoryDays((prev) => [...prev, newComp]);
    setShowCompModal(false);
    setNewCompDate('');
    setNewCompNote('');
    setNewCompStart(DEFAULT_START);
    setNewCompEnd(DEFAULT_END);
    toast.success('Đã thêm ngày làm bù vào danh sách tạm');
  };

  const handleDeleteCompensatoryDay = (index: number) => {
    setCompensatoryDays((prev) => prev.filter((_, i) => i !== index));
    toast.success('Đã xóa ngày làm bù khỏi danh sách');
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
        holidays,
        compensatoryDays,
        autoReplyMessage,
      });
      setEnabled(updated.enabled);
      toast.success('Đã lưu cấu hình giờ hành chính & ngày nghỉ thành công');
    } catch (err) {
      toast.error((err as Error).message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  // Real-time calculation: Is currently within business hours?
  const currentStatus = useMemo(() => {
    if (!enabled) {
      return {
        working: true,
        reason: 'Chế độ 24/7 (Không giới hạn giờ làm việc)',
      };
    }

    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const todayStr = `${y}-${m}-${d}`;
    const curTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    // 1. Kiểm tra Lịch làm bù (Compensatory Work Day)
    const comp = compensatoryDays.find((c) => c.date === todayStr);
    if (comp) {
      const inCompHours = curTime >= comp.start && curTime <= comp.end;
      return {
        working: inCompHours,
        isCompensatory: true,
        reason: inCompHours
          ? `Hôm nay đi làm bù: ${comp.note || 'Lịch làm bù'} (${comp.start} - ${comp.end})`
          : `Ngoài khung giờ làm bù hôm nay (${comp.start} - ${comp.end})`,
      };
    }

    // 2. Kiểm tra Ngày nghỉ lễ (Holiday)
    const holiday = holidays.find((h) => {
      if (h.isAnnualRecurring) {
        const todayMMDD = `${m}-${d}`;
        return todayMMDD >= h.startDate.slice(5) && todayMMDD <= h.endDate.slice(5);
      }
      return todayStr >= h.startDate && todayStr <= h.endDate;
    });

    if (holiday) {
      return {
        working: false,
        isHoliday: true,
        reason: `Đang trong kỳ nghỉ lễ: ${holiday.name} (${formatDateDisplay(holiday.startDate)} - ${formatDateDisplay(holiday.endDate)})`,
      };
    }

    // 3. Khung giờ tuần bình thường
    const currentDay = now.getDay();
    if (!activeDays.has(currentDay)) {
      return {
        working: false,
        reason: 'Hôm nay là ngày nghỉ trong tuần (không có lịch làm việc)',
      };
    }

    const inWorkingHours = curTime >= start && curTime <= end;
    return {
      working: inWorkingHours,
      reason: inWorkingHours
        ? `Đang trong giờ làm việc (${start} - ${end})`
        : `Ngoài giờ làm việc (Khung làm việc: ${start} - ${end})`,
    };
  }, [enabled, activeDays, start, end, holidays, compensatoryDays]);

  return (
    <>
      <Topbar title="Giờ hành chính" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Info Banner */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-xl border border-border bg-muted/40">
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
            className={`text-xs px-3 py-1 font-semibold whitespace-nowrap shrink-0 ${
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          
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

                {/* Holidays & Annual Vacation Rules Card */}
                <Card className="border-border bg-card shadow-xs">
                  <CardHeader className="pb-3 border-b border-border">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                        <Palmtree className="w-4 h-4 text-primary" />
                        <span>Lịch nghỉ Lễ &amp; Ngày nghỉ trong năm ({holidays.length})</span>
                      </CardTitle>
                      {canEdit && (
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handlePreloadVietnamHolidays}
                            className="h-8 text-xs gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
                            title="Tự động thêm các ngày nghỉ lễ chính thức theo luật lao động Việt Nam"
                          >
                            <Flag className="w-3.5 h-3.5 text-red-500" />
                            <span>Nạp ngày Lễ VN (Cả năm)</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setShowHolidayModal(true)}
                            className="h-8 text-xs gap-1 shadow-xs"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Thêm ngày nghỉ</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-5 space-y-3">
                    <p className="text-[11px] text-muted-foreground">
                      Vào các ngày nghỉ lễ này, hệ thống sẽ tự động coi như ngoài giờ làm việc để gửi tin báo bận cho khách hàng và tạm dừng phân phối hội thoại.
                    </p>

                    {holidays.length === 0 ? (
                      <div className="text-center py-6 border border-dashed border-border rounded-xl bg-muted/20 space-y-2">
                        <CalendarOff className="w-8 h-8 mx-auto text-muted-foreground/60" />
                        <p className="text-xs font-semibold text-foreground">Chưa có ngày nghỉ lễ nào được thiết lập</p>
                        <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                          Bấm nút &quot;Nạp ngày Lễ VN&quot; bên trên để tự động tải toàn bộ các kỳ nghỉ lễ lớn trong năm của Việt Nam.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {holidays.map((h, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-foreground">{h.name}</span>
                                {h.isAnnualRecurring && (
                                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-blue-500/10 text-blue-600 border-blue-500/20">
                                    Lặp lại hàng năm
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <CalendarDays className="w-3.5 h-3.5 text-primary" />
                                <span>
                                  {formatDateDisplay(h.startDate)}
                                  {h.endDate !== h.startDate && ` → ${formatDateDisplay(h.endDate)}`}
                                </span>
                              </div>
                            </div>

                            {canEdit && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteHoliday(idx)}
                                className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                                title="Xóa ngày nghỉ này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Compensatory Work Days Card */}
                <Card className="border-border bg-card shadow-xs">
                  <CardHeader className="pb-3 border-b border-border">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                        <Briefcase className="w-4 h-4 text-primary" />
                        <span>Lịch đi làm bù ({compensatoryDays.length})</span>
                      </CardTitle>
                      {canEdit && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setShowCompModal(true)}
                          className="h-8 text-xs gap-1 shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Thêm ngày làm bù</span>
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-5 space-y-3">
                    <p className="text-[11px] text-muted-foreground">
                      Ngày làm bù (ví dụ rơi vào Thứ Bảy, Chủ Nhật) có độ ưu tiên cao nhất: hệ thống sẽ mở giờ làm việc bình thường bất kể lịch tuần.
                    </p>

                    {compensatoryDays.length === 0 ? (
                      <div className="text-center py-5 border border-dashed border-border rounded-xl bg-muted/20 space-y-1">
                        <CalendarCheck className="w-7 h-7 mx-auto text-muted-foreground/60" />
                        <p className="text-xs font-semibold text-foreground">Chưa có lịch đi làm bù nào</p>
                        <p className="text-[11px] text-muted-foreground">
                          Thiết lập ngày làm bù khi doanh nghiệp đổi ca hoặc làm bù sau các đợt nghỉ lễ dài.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {compensatoryDays.map((c, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-foreground">
                                  {formatDateDisplay(c.date)}
                                </span>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                  Làm việc: {c.start} - {c.end}
                                </Badge>
                              </div>
                              {c.note && (
                                <p className="text-[11px] text-muted-foreground truncate">{c.note}</p>
                              )}
                            </div>

                            {canEdit && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteCompensatoryDay(idx)}
                                className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                                title="Xóa lịch làm bù này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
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
                    currentStatus.working
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : currentStatus.isHoliday
                      ? 'border-purple-500/30 bg-purple-500/10 text-purple-800 dark:text-purple-300'
                      : 'border-indigo-500/30 bg-indigo-500/10 text-indigo-800 dark:text-indigo-300'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      currentStatus.working
                        ? 'bg-emerald-500 text-white'
                        : currentStatus.isHoliday
                        ? 'bg-purple-500 text-white'
                        : 'bg-indigo-500 text-white'
                    }`}
                  >
                    {currentStatus.working ? (
                      <Sun className="w-5 h-5" />
                    ) : currentStatus.isHoliday ? (
                      <Palmtree className="w-5 h-5" />
                    ) : (
                      <Moon className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold">
                      {currentStatus.working
                        ? '🟢 Đang trong giờ làm việc'
                        : currentStatus.isHoliday
                        ? '🏖️ Đang trong kỳ nghỉ lễ'
                        : '🌙 Đang ngoài khung giờ làm việc'}
                    </p>
                    <p className="text-[11px] opacity-90 mt-0.5">
                      {currentStatus.reason}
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
                        <Sparkles className="w-3 h-3" /> ViChat Tự động trả lời:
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
                  <span>Quy trình vận hành ngoài giờ &amp; Ngày lễ</span>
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
                    <strong>Tạm dừng phân bổ tự động:</strong> Giúp nhân viên nghỉ ngơi trong ngày lễ và buổi tối, tránh bị chuông thông báo làm phiền.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </div>
                  <p>
                    <strong>Tiếp quản đầu ca làm bù/ca sáng:</strong> Hội thoại sẵn sàng trong hàng chờ để nhân viên ưu tiên xử lý ngay khi mở ca.
                  </p>
                </div>
              </CardContent>
            </Card>

          </div>

        </div>

      </div>

      {/* Add Holiday Dialog */}
      <Dialog open={showHolidayModal} onOpenChange={setShowHolidayModal}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Palmtree className="w-4 h-4 text-primary" />
              <span>Thêm ngày nghỉ Lễ / Kỳ nghỉ</span>
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddHoliday} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="holidayName" className="text-xs font-semibold">
                Tên ngày nghỉ Lễ <span className="text-destructive">*</span>
              </Label>
              <Input
                id="holidayName"
                placeholder="vd: Du lịch công ty 2026, Tết Trung Thu..."
                value={newHolidayName}
                onChange={(e) => setNewHolidayName(e.target.value)}
                className="text-xs h-9"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="holidayStart" className="text-xs font-semibold">
                  Từ ngày <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="holidayStart"
                  type="date"
                  value={newHolidayStartDate}
                  onChange={(e) => setNewHolidayStartDate(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="holidayEnd" className="text-xs font-semibold">Đến ngày</Label>
                <Input
                  id="holidayEnd"
                  type="date"
                  value={newHolidayEndDate}
                  onChange={(e) => setNewHolidayEndDate(e.target.value)}
                  className="text-xs h-9"
                  placeholder="Để trống nếu nghỉ 1 ngày"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs pt-1">
              <Checkbox
                checked={newHolidayRecurring}
                onCheckedChange={(checked) => setNewHolidayRecurring(!!checked)}
              />
              <span className="text-muted-foreground">Lặp lại hằng năm (Tự động áp dụng vào các năm sau)</span>
            </label>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowHolidayModal(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button type="submit" size="sm" className="text-xs font-semibold gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Thêm vào danh sách</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Compensatory Work Day Dialog */}
      <Dialog open={showCompModal} onOpenChange={setShowCompModal}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary" />
              <span>Thêm lịch đi làm bù</span>
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddCompensatoryDay} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="compDate" className="text-xs font-semibold">
                Ngày đi làm bù <span className="text-destructive">*</span>
              </Label>
              <Input
                id="compDate"
                type="date"
                value={newCompDate}
                onChange={(e) => setNewCompDate(e.target.value)}
                className="text-xs h-9"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="compStart" className="text-xs font-semibold">Giờ bắt đầu</Label>
                <Input
                  id="compStart"
                  type="time"
                  value={newCompStart}
                  onChange={(e) => setNewCompStart(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="compEnd" className="text-xs font-semibold">Giờ kết thúc</Label>
                <Input
                  id="compEnd"
                  type="time"
                  value={newCompEnd}
                  onChange={(e) => setNewCompEnd(e.target.value)}
                  className="text-xs h-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="compNote" className="text-xs font-semibold">Ghi chú lý do</Label>
              <Input
                id="compNote"
                placeholder="vd: Làm bù cho kỳ nghỉ lễ 30/04 kéo dài..."
                value={newCompNote}
                onChange={(e) => setNewCompNote(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowCompModal(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button type="submit" size="sm" className="text-xs font-semibold gap-1.5">
                <Check className="w-3.5 h-3.5" />
                <span>Thêm lịch làm bù</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
