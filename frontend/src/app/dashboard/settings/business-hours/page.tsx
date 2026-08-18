'use client';

import React, { useEffect, useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { BusinessHoursService, BusinessHoursConfig } from '@/services/business-hours.service';
import { Clock, Check, Loader2, Info } from 'lucide-react';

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

  // Công tắc bật/tắt lưu NGAY khi bấm, không đợi nút "Lưu cấu hình" bên dưới —
  // trước đây chỉ đổi state cục bộ, khiến người dùng tưởng đã tắt nhưng F5/chuyển
  // tab lại thấy bật lại (vì chưa từng được gửi lên server).
  const [togglingEnabled, setTogglingEnabled] = useState(false);
  const handleToggleEnabled = async () => {
    if (!canEdit || togglingEnabled) return;
    const next = !enabled;
    setEnabled(next); // optimistic
    setTogglingEnabled(true);
    try {
      const updated = await BusinessHoursService.updateConfig({ enabled: next });
      setEnabled(updated.enabled);
      toast.success(updated.enabled ? 'Đã BẬT giới hạn giờ hành chính' : 'Đã TẮT giới hạn giờ hành chính');
    } catch (err) {
      setEnabled(!next); // revert nếu lưu thất bại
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
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="text-xs text-slate-500 font-medium leading-relaxed bg-white/70 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
            Ngoài khung giờ này, khách nhắn tin sẽ nhận tin tự động báo bận, và hệ thống sẽ{' '}
            <strong>tạm ngừng tự động phân công</strong> hội thoại mới (hội thoại vẫn vào hàng chờ "Chưa ai nhận" như bình thường, chỉ không tự chọn người).
          </div>

          {!canEdit && (
            <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
              <Info className="w-4 h-4 shrink-0" />
              Chỉ Chủ doanh nghiệp mới chỉnh được cấu hình này — bạn đang xem ở chế độ chỉ đọc.
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
              Đang tải cấu hình...
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-xs">
              {/* Bật/tắt */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary-500" />
                  <span className="text-sm font-bold text-slate-800">Giới hạn theo giờ hành chính</span>
                </div>
                <button
                  disabled={!canEdit || togglingEnabled}
                  onClick={handleToggleEnabled}
                  className={`w-11 h-6 rounded-full transition relative shrink-0 ${enabled ? 'bg-primary-500' : 'bg-slate-300'} ${canEdit ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'} ${togglingEnabled ? 'opacity-70' : ''}`}
                >
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${enabled ? 'left-5' : 'left-0.5'}`} />
                </button>
              </div>
              <p className="text-[11px] text-slate-400 -mt-3">
                {enabled
                  ? 'Đang bật — chỉ áp dụng tự động trả lời + tạm ngừng auto-assign ngoài khung giờ bên dưới. Đổi trạng thái này lưu ngay lập tức.'
                  : 'Đang tắt — hoạt động 24/7 như trước, không giới hạn gì (mặc định). Đổi trạng thái này lưu ngay lập tức.'}
              </p>

              {/* Ngày làm việc */}
              <div>
                <label className="text-xs font-bold text-slate-600 mb-2 block">Ngày làm việc trong tuần</label>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_LABELS.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleDay(d.value)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${activeDays.has(d.value)
                        ? 'bg-primary-500 text-white border-primary-500'
                        : 'bg-white text-slate-500 border-slate-200 hover:border-primary-300'
                        } ${canEdit ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'}`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Khung giờ */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1.5 block">Giờ bắt đầu</label>
                  <input
                    type="time"
                    disabled={!canEdit}
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-sm font-medium outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 mb-1.5 block">Giờ kết thúc</label>
                  <input
                    type="time"
                    disabled={!canEdit}
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-sm font-medium outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
              <p className="text-[10px] text-slate-400">Múi giờ: {timezone} (giờ Việt Nam)</p>

              {/* Tin tự động */}
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1.5 block">Tin nhắn tự động trả lời ngoài giờ</label>
                <textarea
                  disabled={!canEdit}
                  value={autoReplyMessage}
                  onChange={(e) => setAutoReplyMessage(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none resize-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
              </div>

              {canEdit && (
                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>Lưu cấu hình</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
