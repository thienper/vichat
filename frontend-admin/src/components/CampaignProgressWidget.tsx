'use client';

import { useEffect, useState, useCallback } from 'react';
import { AdminApiService } from '@/services/admin-api.service';
import {
  Mail,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronDown,
  Maximize2,
  Square,
  X,
  Play,
} from 'lucide-react';
import toast from 'react-hot-toast';

export interface CampaignJob {
  jobId: string;
  campaignId: string;
  campaignName: string;
  status: 'running' | 'completed' | 'stopped' | 'failed';
  total: number;
  processed: number;
  sent: number;
  failed: number;
  skipped: number;
  currentTenant?: string;
  currentEmail?: string;
  startedAt?: string;
  finishedAt?: string | null;
  stopped?: boolean;
}

export default function CampaignProgressWidget() {
  const [job, setJob] = useState<CampaignJob | null>(null);
  const [stopping, setStopping] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const fetchJobStatus = useCallback(async () => {
    try {
      const res = await AdminApiService.request<{ success: boolean; data: CampaignJob | null }>(
        '/admin/email/active-job',
      );
      if (res && res.data) {
        const activeJob = res.data;
        const storageKey = `dismissed_campaign_job_${activeJob.jobId}`;
        const isLocallyDismissed = typeof window !== 'undefined' && localStorage.getItem(storageKey) === 'true';

        if (activeJob.status === 'running') {
          if (typeof window !== 'undefined') localStorage.removeItem(storageKey);
          setDismissed(false);
          setJob(activeJob);
        } else {
          if (isLocallyDismissed) {
            setDismissed(true);
            setJob(null);
          } else {
            setJob(activeJob);
          }
        }
      } else {
        if (job?.status === 'running') {
          setJob(null);
        }
      }
    } catch {
      // Ignore background network blips
    }
  }, [job?.status]);

  useEffect(() => {
    fetchJobStatus();
    const intervalTime = job?.status === 'running' ? 1000 : 8000;
    const timer = setInterval(fetchJobStatus, intervalTime);
    return () => clearInterval(timer);
  }, [fetchJobStatus, job?.status]);

  const handleStopJob = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn dừng tiến trình gửi mail này? Những email chưa gửi sẽ bị hủy.')) {
      return;
    }

    try {
      setStopping(true);
      await AdminApiService.request('/admin/email/active-job/stop', {
        method: 'POST',
        body: JSON.stringify({ campaignId: job?.campaignId }),
      });
      toast.success('Đã yêu cầu dừng tiến trình');
      fetchJobStatus();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi dừng tiến trình');
    } finally {
      setStopping(false);
    }
  };

  const handleDismiss = async () => {
    if (job) {
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(`dismissed_campaign_job_${job.jobId}`, 'true');
        }
        await AdminApiService.request('/admin/email/active-job/dismiss', {
          method: 'POST',
          body: JSON.stringify({ campaignId: job.campaignId }),
        });
      } catch {
        // ignore
      }
    }
    setDismissed(true);
    setJob(null);
  };

  if (!job || dismissed) {
    return null;
  }

  const total = job.total || 1;
  const processed = job.processed || 0;
  const percentage = Math.min(100, Math.round((processed / total) * 100));

  const isRunning = job.status === 'running';
  const isCompleted = job.status === 'completed';
  const isStopped = job.status === 'stopped';

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-300 max-w-sm w-full">
      {/* Minimized Pill */}
      {isMinimized ? (
        <div
          onClick={() => setIsMinimized(false)}
          className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-2xl rounded-full p-2.5 px-4 flex items-center justify-between gap-3 cursor-pointer hover:border-purple-300 dark:hover:border-purple-700 transition-all active:scale-95"
        >
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isRunning
                  ? 'bg-purple-600 animate-ping'
                  : isCompleted
                  ? 'bg-emerald-500'
                  : isStopped
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              }`}
            />
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
              {job.campaignName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-purple-600 dark:text-purple-400 font-mono">
              {percentage}%
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsMinimized(false);
              }}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 text-xs"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* Expanded Floating Card */
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-[0_10px_35px_rgba(0,0,0,0.2)] rounded-2xl p-5 overflow-hidden transition-all">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3">
                {isRunning && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                )}
                <span
                  className={`relative inline-flex rounded-full h-3 w-3 ${
                    isRunning
                      ? 'bg-purple-600'
                      : isCompleted
                      ? 'bg-emerald-500'
                      : isStopped
                      ? 'bg-amber-500'
                      : 'bg-red-500'
                  }`}
                ></span>
              </span>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {isRunning
                    ? 'Tiến trình gửi mail nền'
                    : isCompleted
                    ? 'Đã hoàn tất'
                    : isStopped
                    ? 'Đã dừng'
                    : 'Gặp sự cố'}
                </h4>
                <p
                  className="text-sm font-extrabold text-slate-900 dark:text-white truncate max-w-[200px]"
                  title={job.campaignName}
                >
                  {job.campaignName}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(true)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                title="Thu nhỏ"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              {!isRunning && (
                <button
                  onClick={handleDismiss}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 text-lg font-bold"
                  title="Đóng thông báo"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Progress Bar & Details */}
          <div className="py-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-400">
                Tiến độ:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {processed} / {total}
                </strong>{' '}
                doanh nghiệp
              </span>
              <span className="font-mono font-bold text-purple-600 dark:text-purple-400">
                {percentage}%
              </span>
            </div>

            {/* Bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden shadow-inner">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  isRunning
                    ? 'bg-gradient-to-r from-purple-500 to-indigo-600 animate-pulse'
                    : isCompleted
                    ? 'bg-emerald-500'
                    : isStopped
                    ? 'bg-amber-500'
                    : 'bg-red-500'
                }`}
                style={{ width: `${percentage}%` }}
              />
            </div>

            {/* Sub Stats */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-semibold text-center">
              <div className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 p-1.5 rounded-lg border border-emerald-100 dark:border-emerald-900/30">
                ✓ {job.sent} gửi OK
              </div>
              <div className="bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 p-1.5 rounded-lg border border-red-100 dark:border-red-900/30">
                ✕ {job.failed} lỗi
              </div>
              <div className="bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 p-1.5 rounded-lg border border-amber-100 dark:border-amber-900/30">
                ⚠ {job.skipped} bỏ qua
              </div>
            </div>

            {/* Currently Processing */}
            {isRunning && job.currentTenant && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate pt-1 bg-slate-50 dark:bg-slate-800/60 p-1.5 rounded-lg">
                <span className="text-slate-400 font-semibold">Đang xử lý:</span>{' '}
                <span className="font-mono text-slate-700 dark:text-slate-300 font-medium">
                  {job.currentTenant} ({job.currentEmail})
                </span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            {isRunning ? (
              <button
                onClick={handleStopJob}
                disabled={stopping}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-3 rounded-xl text-xs font-bold transition shadow-sm hover:shadow active:scale-95 flex items-center justify-center gap-1.5"
              >
                {stopping ? (
                  <>
                    <span className="animate-spin text-white">⏳</span>
                    Đang dừng tiến trình...
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5 fill-white" />
                    Dừng Gửi (Hủy Tiến Trình)
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={handleDismiss}
                className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 py-2 px-3 rounded-xl text-xs font-semibold transition"
              >
                Đóng Thông Báo
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
