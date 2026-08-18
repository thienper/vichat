'use client';

import React, { useEffect, useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { SlaService, SlaConfig } from '@/services/sla.service';
import { Timer, Loader2, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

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
      <div className="flex-1 overflow-y-auto p-6 bg-background text-foreground transition-colors duration-200">
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="text-xs text-muted-foreground font-normal leading-relaxed bg-muted/40 p-3.5 rounded-lg border border-border">
            Tính từ lúc 1 hội thoại được <strong>gán</strong> cho nhân viên tới lúc họ gửi tin đầu tiên. Quá ngưỡng mà chưa trả lời, hệ thống báo 1 lần cho Quản lý/Chủ doanh nghiệp.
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
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Timer className="w-4 h-4 text-primary" />
                      <Label htmlFor="sla-switch" className="text-sm font-semibold cursor-pointer">
                        Theo dõi SLA phản hồi đầu tiên
                      </Label>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {enabled ? 'Đang bật — đổi trạng thái này lưu ngay lập tức.' : 'Đang tắt — không theo dõi (mặc định).'}
                    </p>
                  </div>
                  <Switch
                    id="sla-switch"
                    disabled={!canEdit || togglingEnabled}
                    checked={enabled}
                    onCheckedChange={handleToggleEnabled}
                  />
                </div>

                <div className="space-y-1.5 pt-2 border-t border-border">
                  <Label className="text-xs font-medium">Ngưỡng phản hồi (phút)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={1440}
                    disabled={!canEdit}
                    value={minutes}
                    onChange={(e) => setMinutes(parseInt(e.target.value, 10) || 0)}
                    className="text-xs h-9"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Ví dụ: 15 nghĩa là nhân viên có 15 phút kể từ lúc được gán để gửi tin trả lời đầu tiên.
                  </p>
                </div>

                {canEdit && (
                  <div className="flex justify-end pt-2 border-t border-border">
                    <Button
                      onClick={handleSaveThreshold}
                      disabled={saving}
                      size="sm"
                      className="text-xs font-semibold gap-1.5"
                    >
                      {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Lưu ngưỡng SLA</span>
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
