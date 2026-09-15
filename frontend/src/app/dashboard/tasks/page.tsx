'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import { TaskService, StaffTaskGroup } from '@/services/task.service';
import {
  ClipboardCheck, UserCheck, Clock, MessageCircle, CheckCircle2,
  AlertCircle, Users, Bell, ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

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

  useEffect(() => {
    if (forbidden) {
      setLoading(false);
      return;
    }
    async function loadTasks() {
      setLoading(true);
      try {
        const res = await TaskService.getAssignedTasks();
        setData(res);
      } catch (err) {
        console.error('Failed to load tasks', err);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
  }, [forbidden]);

  if (forbidden) {
    return (
      <>
        <Topbar title="Giao việc" />
        <div className="flex-1 flex items-center justify-center p-6 bg-background">
          <Card className="max-w-md w-full border-border text-center p-6">
            <CardContent className="p-0 space-y-3">
              <ClipboardCheck className="w-10 h-10 mx-auto text-muted-foreground" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">Chỉ Quản lý / Chủ doanh nghiệp xem được trang này</p>
                <p className="text-xs text-muted-foreground">Trang này theo dõi khách hàng đã giao cho từng nhân viên trong toàn tenant.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <Topbar title="Giao việc" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {/* Header Description Subtext */}
        <div className="text-[11px] sm:text-xs text-muted-foreground font-normal leading-relaxed bg-muted/40 p-3 sm:p-3.5 rounded-xl border border-border">
          Theo dõi khách hàng đã giao cho từng nhân viên — ai <strong>đã xem</strong>, ai <strong>chưa xem</strong>. Khi bạn gán KH cho NV, NV nhận thông báo 🔔; NV mở KH lên là chuyển sang <strong>Đã xem</strong>.
        </div>

        {/* Metric Overview Cards (3 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
          {/* Card 1: Total Assigned */}
          <Card className="border-border bg-card shadow-xs">
            <CardContent className="p-3 sm:p-4 flex flex-col justify-between min-h-[75px] sm:min-h-[90px]">
              <span className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                {data.totalAssigned}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium mt-1">Tổng KH đã giao</span>
            </CardContent>
          </Card>

          {/* Card 2: Unviewed */}
          <Card className="border-border bg-card shadow-xs">
            <CardContent className="p-3 sm:p-4 flex flex-col justify-between min-h-[75px] sm:min-h-[90px]">
              <span
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  data.unviewedCount > 0 ? 'text-amber-500' : 'text-foreground'
                }`}
              >
                {data.unviewedCount}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium mt-1">Chưa được NV xem</span>
            </CardContent>
          </Card>

          {/* Card 3: Active Staff Count */}
          <Card className="border-border bg-card shadow-xs">
            <CardContent className="p-3 sm:p-4 flex flex-col justify-between min-h-[75px] sm:min-h-[90px]">
              <span className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                {data.activeStaffCount}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium mt-1">Nhân viên có việc</span>
            </CardContent>
          </Card>
        </div>

        {/* Staff Grouped Tables */}
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        ) : data.groups.length === 0 ? (
          <Card className="border-border p-12 text-center text-muted-foreground">
            <CardContent className="p-0 space-y-2">
              <Users className="w-8 h-8 mx-auto text-muted-foreground/60" />
              <p className="text-sm font-semibold text-foreground">Chưa có khách hàng nào được giao</p>
              <p className="text-xs text-muted-foreground">Gán khách hàng cho nhân viên ở trang Khách hàng để theo dõi tại đây.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 sm:space-y-5">
            {data.groups.map((group) => (
              <Card
                key={group.staffId}
                className="border-border bg-card overflow-hidden shadow-xs"
              >
                {/* Staff Group Header Bar */}
                <div className="flex items-center justify-between px-3.5 sm:px-5 py-2.5 sm:py-3.5 bg-muted/40 border-b border-border flex-wrap gap-2">
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">
                        {group.avatar || group.staffName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-semibold text-xs sm:text-sm text-foreground">{group.staffName}</span>
                    <Badge variant="outline" className="text-[10px] sm:text-[11px] font-medium border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span>{group.viewedCount} đã xem</span>
                    </Badge>
                  </div>

                  <span className="text-xs font-medium text-muted-foreground">
                    {group.totalCount} khách
                  </span>
                </div>

                {/* Staff Task Table */}
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-card">
                        <TableHead className="text-xs font-semibold uppercase tracking-wider">KHÁCH HÀNG</TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider">TÀI KHOẢN</TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider">GIAO LÚC</TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider">TRẠNG THÁI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase tracking-wider text-right pr-6">THAO TÁC</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {group.tasks.map((task) => (
                        <TableRow key={task.id} className="hover:bg-muted/40">
                          {/* Customer Name */}
                          <TableCell className="font-medium text-xs text-foreground">
                            {task.customerName}
                          </TableCell>

                          {/* Account */}
                          <TableCell className="text-xs text-muted-foreground">
                            {task.accountName}
                          </TableCell>

                          {/* Assigned At */}
                          <TableCell className="text-muted-foreground font-mono text-[11px]">
                            {formatDateTime(task.assignedAt)}
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            {task.status === 'viewed' ? (
                              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium text-xs">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                <span>Đã xem · {formatDateTime(task.viewedAt)}</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium text-xs">
                                <Bell className="w-4 h-4 text-amber-500 shrink-0" />
                                <span>Chưa được NV xem</span>
                              </div>
                            )}
                          </TableCell>

                          {/* Action Button */}
                          <TableCell className="text-right pr-6">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => router.push('/dashboard/inbox')}
                              className="h-7 text-xs font-medium gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Mở</span>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
