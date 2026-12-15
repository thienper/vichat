'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import { TaskService, StaffTaskGroup, TaskAssignment } from '@/services/task.service';
import { ClipboardCheck, MessageCircle, CheckCircle2, Users, Bell, UserCheck, Eye, EyeOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import UnassignedQueue from '@/components/tasks/UnassignedQueue';
import {
  PageContainer,
  InfoBanner,
  SegmentedTabs,
  StatCard,
  StatGrid,
  DataTable,
  EmptyState,
  type DataTableColumn,
} from '@/components/shared';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

type TasksView = 'unassigned' | 'assigned';

export default function TasksPage() {
  const router = useRouter();
  const [data, setData] = useState<{
    totalAssigned: number;
    unviewedCount: number;
    activeStaffCount: number;
    groups: StaffTaskGroup[];
  }>({
    totalAssigned: 0,
    unviewedCount: 0,
    activeStaffCount: 0,
    groups: [],
  });
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<TasksView>('unassigned');
  const [unassignedTotal, setUnassignedTotal] = useState<number | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reloadTasks = useCallback(() => setReloadKey((k) => k + 1), []);

  // Chỉ orgadmin/manager xem được trang này (backend cũng tự chặn staff bằng
  // ForbiddenException) — kiểm tra trước ở client để không gọi API vô ích và
  // hiện đúng thông báo thay vì màn trống.
  const currentRole = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('user');
      return raw ? (JSON.parse(raw)?.role || '').toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const forbidden = currentRole !== '' && currentRole !== 'orgadmin' && currentRole !== 'manager';

  // `loading` khởi tạo = true (skeleton lần đầu); các lần làm mới sau khi giao việc cập nhật ngầm.
  useEffect(() => {
    if (forbidden) return; // màn "không có quyền" được render sớm, không cần tải dữ liệu
    let cancelled = false;
    (async () => {
      try {
        const res = await TaskService.getAssignedTasks();
        if (!cancelled) setData(res);
      } catch (err) {
        console.error('Failed to load tasks', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [forbidden, reloadKey]);

  const columns = useMemo<DataTableColumn<TaskAssignment>[]>(
    () => [
      {
        key: 'customer',
        header: 'Khách hàng',
        cell: (t) => <span className="font-medium text-foreground">{t.customerName}</span>,
      },
      {
        key: 'account',
        header: 'Tài khoản',
        cell: (t) => <span className="text-muted-foreground">{t.accountName}</span>,
      },
      {
        key: 'assignedAt',
        header: 'Giao lúc',
        cell: (t) => (
          <span className="text-muted-foreground font-mono text-[11px]">{formatDateTime(t.assignedAt)}</span>
        ),
      },
      {
        key: 'status',
        header: 'Trạng thái',
        cell: (t) =>
          t.status === 'viewed' ? (
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Đã xem · {formatDateTime(t.viewedAt)}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
              <Bell className="w-4 h-4 shrink-0" />
              <span>Chưa được NV xem</span>
            </div>
          ),
      },
      {
        key: 'actions',
        header: 'Thao tác',
        align: 'right',
        cell: () => (
          <Button
            size="sm"
            variant="outline"
            onClick={() => router.push('/dashboard/inbox')}
            className="h-7 text-xs font-medium gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Mở</span>
          </Button>
        ),
      },
    ],
    [router],
  );

  if (forbidden) {
    return (
      <>
        <Topbar title="Giao việc" />
        <PageContainer className="flex items-center justify-center">
          <EmptyState
            icon={ClipboardCheck}
            title="Chỉ Quản lý / Chủ doanh nghiệp xem được trang này"
            description="Trang này theo dõi khách hàng đã giao cho từng nhân viên trong toàn tenant."
            className="max-w-md"
          />
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <Topbar title="Giao việc" />
      <PageContainer>
        <SegmentedTabs<TasksView>
          aria-label="Chế độ xem giao việc"
          value={view}
          onChange={setView}
          showZeroCount
          items={[
            { value: 'unassigned', label: 'Chưa ai nhận', count: unassignedTotal, attention: true },
            { value: 'assigned', label: 'Đã giao', count: data.totalAssigned },
          ]}
        />

        {/* Hàng chờ: hội thoại chưa ai nhận — chỉ cho chọn nhân viên có quyền đúng kênh */}
        <div className={view === 'unassigned' ? 'space-y-4' : 'hidden'}>
          <InfoBanner>
            Các cuộc hội thoại <strong>chưa có ai phụ trách</strong>. Mỗi hội thoại chỉ giao được cho nhân viên đã được cấp
            quyền quản lý <strong>đúng kênh</strong> đó — danh sách chọn tự lọc theo kênh nên không thể giao nhầm kênh.
          </InfoBanner>
          <UnassignedQueue onAssigned={reloadTasks} onTotalChange={setUnassignedTotal} />
        </div>

        <div className={view === 'assigned' ? 'space-y-4 sm:space-y-5' : 'hidden'}>
          <InfoBanner>
            Theo dõi khách hàng đã giao cho từng nhân viên — ai <strong>đã xem</strong>, ai <strong>chưa xem</strong>. Khi
            bạn gán KH cho NV, NV nhận thông báo 🔔; NV mở KH lên là chuyển sang <strong>Đã xem</strong>.
          </InfoBanner>

          <StatGrid cols={3}>
            <StatCard label="Tổng KH đã giao" value={data.totalAssigned} icon={UserCheck} tone="primary" />
            <StatCard
              label="Chưa được NV xem"
              value={data.unviewedCount}
              icon={EyeOff}
              tone={data.unviewedCount > 0 ? 'amber' : 'slate'}
              colorValue={data.unviewedCount > 0}
            />
            <StatCard label="Nhân viên có việc" value={data.activeStaffCount} icon={Users} tone="blue" />
          </StatGrid>

          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : data.groups.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Chưa có khách hàng nào được giao"
              description="Gán khách hàng cho nhân viên ở trang Khách hàng để theo dõi tại đây."
            />
          ) : (
            <div className="space-y-4 sm:space-y-5">
              {data.groups.map((group) => (
                <section key={group.staffId} className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap px-1">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                          {group.avatar || group.staffName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-semibold text-sm text-foreground">{group.staffName}</span>
                      <Badge
                        variant="outline"
                        className="text-[11px] font-medium border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>{group.viewedCount} đã xem</span>
                      </Badge>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">{group.totalCount} khách</span>
                  </div>
                  <DataTable columns={columns} rows={group.tasks} rowKey={(t) => t.id} />
                </section>
              ))}
            </div>
          )}
        </div>
      </PageContainer>
    </>
  );
}
