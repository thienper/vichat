'use client';

import React, { useEffect, useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { SlaService, SlaConfig } from '@/services/sla.service';
import { Timer, Loader2, Info } from 'lucide-react';

const DEFAULT_MINUTES = 15;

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
  const canEdit = currentRole === 'orgadmin';

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingEnabled, setTogglingEnabled] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);

  useEffect(() => {
    SlaService.getConfig()
      .then((config) => {
        setEnabled(config.enabled);
        setMinutes(config.firstResponseMinutes);
      })
      .catch(() => toast.error('Không tải được cấu hình SLA'))
      .finally(() => setLoading(false));
  }, []);

  // Công tắc bật/tắt lưu ngay khi bấm — cùng cách làm với trang Giờ hành chính,
  // tránh lỗi "tưởng đã tắt nhưng F5 lại bật" do phải bấm Lưu riêng.
  const handleToggleEnabled = async () => {
    if (!canEdit || togglingEnabled) return;
    const next = !enabled;
    setEnabled(next);
    setTogglingEnabled(true);
    try {
      const updated = await SlaService.updateConfig({ enabled: next });
      setEnabled(updated.enabled);
      toast.success(updated.enabled ? 'Đã BẬT theo dõi SLA' : 'Đã TẮT theo dõi SLA');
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
      toast.success('Đã lưu ngưỡng SLA');
    } catch (err) {
      toast.error((err as Error).message || 'Không thể lưu cấu hình');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar title="SLA phản hồi" />
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="text-xs text-slate-500 font-medium leading-relaxed bg-white/70 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
            Tính từ lúc 1 hội thoại được <strong>gán</strong> cho nhân viên tới lúc họ gửi tin đầu tiên. Quá ngưỡng mà chưa trả lời, hệ thống báo 1 lần cho Quản lý/Chủ doanh nghiệp.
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
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-primary-500" />
                  <span className="text-sm font-bold text-slate-800">Theo dõi SLA phản hồi đầu tiên</span>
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
                {enabled ? 'Đang bật — đổi trạng thái này lưu ngay lập tức.' : 'Đang tắt — không theo dõi gì (mặc định). Đổi trạng thái này lưu ngay lập tức.'}
              </p>

              <div>
                <label className="text-xs font-bold text-slate-600 mb-1.5 block">Ngưỡng phản hồi (phút)</label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  disabled={!canEdit}
                  value={minutes}
                  onChange={(e) => setMinutes(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-sm font-medium outline-none disabled:opacity-60 disabled:cursor-not-allowed"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Vd: 15 nghĩa là nhân viên có 15 phút kể từ lúc được gán để gửi tin trả lời đầu tiên.
                </p>
              </div>

              {canEdit && (
                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    onClick={handleSaveThreshold}
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                    <span>Lưu ngưỡng SLA</span>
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
