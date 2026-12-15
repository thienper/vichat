'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, CheckCircle2, Inbox, Loader2, Lock, MessageCircle, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DataTable, EmptyState, ErrorState, type DataTableColumn } from '@/components/shared';
import {
  TaskService,
  type EligibleAssignee,
  type UnassignedChannel,
  type UnassignedConversation,
  type UnassignedQueue as UnassignedQueueData,
} from '@/services/task.service';

const PLATFORM_LABEL: Record<string, string> = {
  zalo: 'Zalo',
  fb_official: 'Facebook',
  fb_cookie: 'Facebook',
  telegram: 'Telegram',
  instagram: 'Instagram',
};

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

function assigneeLabel(a: EligibleAssignee): string {
  const load =
    a.maxConcurrent != null ? `${a.openCount}/${a.maxConcurrent}` : `${a.openCount} đang giữ`;
  return `${a.displayName} · ${load}${a.isFull ? ' (đầy tải)' : ''}`;
}

const selectClass =
  'h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground outline-none focus:ring-2 focus:ring-ring/40 disabled:opacity-50 max-w-[220px]';

interface Props {
  /** Gọi sau khi giao thành công để trang cha làm mới số liệu "Đã giao". */
  onAssigned?: () => void;
  /** Báo số hội thoại chưa ai nhận lên trang cha (hiện trên tab). */
  onTotalChange?: (total: number) => void;
}

export default function UnassignedQueue({ onAssigned, onTotalChange }: Props) {
  const [queue, setQueue] = useState<UnassignedQueueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rowAssignee, setRowAssignee] = useState<Record<string, string>>({});
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  // `loading` bắt đầu = true nên lần tải đầu có skeleton; các lần làm mới sau
  // (sau khi giao việc) cập nhật ngầm, không nháy lại cả màn hình.
  const [reloadKey, setReloadKey] = useState(0);
  const load = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await TaskService.getUnassignedQueue();
        if (cancelled) return;
        setError(null);
        setQueue(data);
        onTotalChange?.(data.total);
        // Bỏ các lựa chọn không còn nằm trong hàng chờ (đã có người khác nhận).
        const stillThere = new Set(data.conversations.map((c) => c.id));
        setSelected((prev) => new Set([...prev].filter((id) => stillThere.has(id))));
      } catch (err) {
        if (cancelled) return;
        setError((err as Error).message || 'Không tải được danh sách hội thoại chưa ai nhận');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey, onTotalChange]);

  const channelMap = useMemo(() => {
    const m = new Map<string, UnassignedChannel>();
    queue?.channels.forEach((c) => m.set(c.id, c));
    return m;
  }, [queue]);

  const visible = useMemo(
    () =>
      (queue?.conversations ?? []).filter(
        (c) => channelFilter === 'all' || c.channelId === channelFilter,
      ),
    [queue, channelFilter],
  );

  // Giao hàng loạt: chỉ những người có quyền trên MỌI kênh của các hội thoại đã chọn.
  const bulkOptions = useMemo<EligibleAssignee[]>(() => {
    if (!queue || selected.size === 0) return [];
    const channelIdsOfSelected = Array.from(
      new Set(
        queue.conversations.filter((c) => selected.has(c.id)).map((c) => c.channelId),
      ),
    );
    let common: EligibleAssignee[] | null = null;
    for (const chId of channelIdsOfSelected) {
      const list = channelMap.get(chId)?.assignees ?? [];
      common = common === null ? list : common.filter((a) => list.some((x) => x.id === a.id));
    }
    return common ?? [];
  }, [queue, selected, channelMap]);

  // Người đã chọn không còn hợp lệ sau khi đổi lựa chọn hội thoại → coi như chưa chọn.
  const effectiveBulkAssignee = bulkOptions.some((a) => a.id === bulkAssignee) ? bulkAssignee : '';

  const runAssign = useCallback(
    async (ids: string[], assigneeId: string) => {
      setBusyIds((prev) => new Set([...prev, ...ids]));
      try {
        const res = await TaskService.assignUnassigned(ids, assigneeId);
        if (res.assignedIds.length > 0) {
          toast.success(`Đã giao ${res.assignedIds.length} hội thoại`);
        }
        res.failed.forEach((f) => {
          const title = queue?.conversations.find((c) => c.id === f.id)?.title || 'Hội thoại';
          toast.error(`${title}: ${f.message}`);
        });
        if (res.assignedIds.length > 0) {
          setSelected((prev) => new Set([...prev].filter((id) => !res.assignedIds.includes(id))));
          onAssigned?.();
        }
        load();
      } catch (err) {
        toast.error((err as Error).message || 'Không thể giao việc');
      } finally {
        setBusyIds((prev) => {
          const next = new Set(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
      }
    },
    [queue, onAssigned, load],
  );

  const columns = useMemo<DataTableColumn<UnassignedConversation>[]>(
    () => [
      {
        key: 'customer',
        header: 'Khách hàng',
        cell: (c) => (
          <div className="flex items-center gap-2.5 min-w-[160px]">
            <Avatar className="h-7 w-7">
              {c.avatarUrl && <AvatarImage src={c.avatarUrl} alt={c.title} />}
              <AvatarFallback className="text-xs font-bold">{c.title.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-medium text-foreground truncate max-w-[160px]">{c.title}</span>
              {c.unreadCount > 0 && <Badge className="h-4 px-1.5 text-[10px]">{c.unreadCount}</Badge>}
              {c.isGroup && (
                <Badge variant="outline" className="h-4 px-1.5 text-[10px]">
                  Nhóm
                </Badge>
              )}
              {c.isLocked && <Lock className="w-3 h-3 text-amber-500 shrink-0" aria-label="Đang khóa" />}
            </div>
          </div>
        ),
      },
      {
        key: 'channel',
        header: 'Kênh',
        cell: (c) => (
          <div className="flex flex-col text-muted-foreground">
            <span className="text-foreground">{channelMap.get(c.channelId)?.name ?? 'Không rõ'}</span>
            <span className="text-[10px]">{PLATFORM_LABEL[c.platform] ?? c.platform}</span>
          </div>
        ),
      },
      {
        key: 'last',
        header: 'Tin nhắn cuối',
        className: 'max-w-[260px]',
        cell: (c) => (
          <div className="text-muted-foreground">
            <div className="truncate">{c.lastMessageText || '—'}</div>
            <div className="font-mono text-[10px]">{formatDateTime(c.lastMessageAt)}</div>
          </div>
        ),
      },
      {
        key: 'assignee',
        header: 'Giao cho',
        cell: (c) => {
          const options = channelMap.get(c.channelId)?.assignees ?? [];
          if (options.length === 0) {
            return (
              <span className="text-[11px] text-amber-600 dark:text-amber-400">
                Chưa có nhân viên nào được cấp quyền kênh này
              </span>
            );
          }
          return (
            <select
              className={selectClass}
              value={rowAssignee[c.id] ?? ''}
              disabled={busyIds.has(c.id)}
              onChange={(e) => setRowAssignee((prev) => ({ ...prev, [c.id]: e.target.value }))}
              aria-label={`Chọn nhân viên cho ${c.title}`}
            >
              <option value="">— Chọn nhân viên —</option>
              {options.map((a) => (
                <option key={a.id} value={a.id}>
                  {assigneeLabel(a)}
                </option>
              ))}
            </select>
          );
        },
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        cell: (c) => {
          const chosen = rowAssignee[c.id] ?? '';
          const busy = busyIds.has(c.id);
          return (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs font-medium gap-1.5"
              disabled={!chosen || busy}
              onClick={() => runAssign([c.id], chosen)}
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageCircle className="w-3.5 h-3.5" />}
              <span>Giao</span>
            </Button>
          );
        },
      },
    ],
    [channelMap, rowAssignee, busyIds, runAssign],
  );

  if (loading && !queue) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  if (error && !queue) {
    return <ErrorState message={error} onRetry={load} />;
  }

  if (!queue || queue.conversations.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="Không có hội thoại nào đang chờ nhận"
        description="Mọi hội thoại thuộc các kênh bạn quản lý đều đã có người phụ trách."
      />
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Thanh lọc kênh + tổng */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Inbox className="w-4 h-4" />
          <span>
            <strong className="text-foreground">{queue.total}</strong> hội thoại chưa ai nhận
            {queue.total > queue.conversations.length && <> (hiển thị {queue.conversations.length} mới nhất)</>}
          </span>
        </div>
        <select
          className={selectClass}
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          aria-label="Lọc theo kênh"
        >
          <option value="all">Tất cả kênh ({queue.channels.length})</option>
          {queue.channels.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {ch.name}
            </option>
          ))}
        </select>
      </div>

      {/* Thanh giao hàng loạt */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3 shadow-xs">
          <span className="text-xs font-semibold text-foreground">Đã chọn {selected.size} hội thoại</span>
          {bulkOptions.length === 0 ? (
            <span className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Không có nhân viên nào quản lý chung tất cả các kênh đã chọn — hãy chọn ít kênh hơn hoặc giao từng hội thoại.
            </span>
          ) : (
            <>
              <select
                className={selectClass}
                value={effectiveBulkAssignee}
                onChange={(e) => setBulkAssignee(e.target.value)}
                aria-label="Chọn nhân viên nhận việc"
              >
                <option value="">— Chọn nhân viên —</option>
                {bulkOptions.map((a) => (
                  <option key={a.id} value={a.id}>
                    {assigneeLabel(a)}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                className="h-8 text-xs"
                disabled={!effectiveBulkAssignee || busyIds.size > 0}
                onClick={() => runAssign([...selected], effectiveBulkAssignee)}
              >
                {busyIds.size > 0 ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Users className="w-3.5 h-3.5" />}
                <span>Giao {selected.size} hội thoại</span>
              </Button>
            </>
          )}
          <Button size="sm" variant="ghost" className="h-8 text-xs ml-auto" onClick={() => setSelected(new Set())}>
            Bỏ chọn
          </Button>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={visible}
        rowKey={(c) => c.id}
        selection={{ selected, onChange: setSelected }}
        empty={<EmptyState bare icon={Inbox} title="Không có hội thoại nào ở kênh này" />}
      />
    </div>
  );
}
