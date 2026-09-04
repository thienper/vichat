'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Topbar from '@/components/layout/Topbar';
import { FeatureGate } from '@/components/common/FeatureGate';
import toast from 'react-hot-toast';
import { ReminderService, TaskItem } from '@/services/reminder.service';
import { StaffService, StaffMember } from '@/services/staff.service';
import {
  ListChecks, Plus, Check, X, Loader2, Trash2, Clock, AlertTriangle, Users, User as UserIcon,
  Search, Calendar, Filter, CheckCircle2, PlayCircle, ListTodo, Sparkles, ArrowRight,
  ChevronDown, CheckCheck, RefreshCw, AlertCircle, TrendingUp, ShieldAlert,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';

// Giá trị đặc biệt cho lựa chọn "Tất cả nhân viên" trong dropdown "Giao cho"
const ASSIGN_ALL_VALUE = '__all__';

const STATUS_TABS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'todo', label: 'Chưa làm' },
  { id: 'doing', label: 'Đang làm' },
  { id: 'done', label: 'Đã xong' },
];

function formatDueDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function isOverdue(task: TaskItem): boolean {
  return !!task.dueAt && task.status !== 'done' && new Date(task.dueAt).getTime() < Date.now();
}

function isDueToday(task: TaskItem): boolean {
  if (!task.dueAt || task.status === 'done') return false;
  const dueDate = new Date(task.dueAt);
  const now = new Date();
  return (
    dueDate.getDate() === now.getDate() &&
    dueDate.getMonth() === now.getMonth() &&
    dueDate.getFullYear() === now.getFullYear()
  );
}

export default function RemindersPage() {
  const currentUser = (() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();
  const currentRole = (currentUser?.role || '').toLowerCase();
  const canAssignOthers = currentRole === 'orgadmin' || currentRole === 'manager';

  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'normal' | 'low'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [staffList, setStaffList] = useState<StaffMember[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high'>('normal');
  const [assignedUserId, setAssignedUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ReminderService.list({
        status: statusTab === 'all' ? undefined : statusTab,
        scope: canAssignOthers ? scope : undefined,
      });
      setTasks(data);
    } catch (err) {
      toast.error((err as Error).message || 'Không tải được danh sách việc');
    } finally {
      setLoading(false);
    }
  }, [statusTab, scope, canAssignOthers]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    if (canAssignOthers) {
      StaffService.list({ status: 'active' })
        .then((list) => setStaffList(list.filter((s) => s.id !== currentUser?.id)))
        .catch(() => undefined);
    }
  }, [canAssignOthers, currentUser?.id]);

  // Quick preset dates for create modal
  const setPresetDate = (hoursFromNow: number, targetHour?: number) => {
    const d = new Date();
    if (targetHour !== undefined) {
      d.setDate(d.getDate() + Math.floor(hoursFromNow / 24));
      d.setHours(targetHour, 0, 0, 0);
    } else {
      d.setHours(d.getHours() + hoursFromNow);
    }
    // Format to YYYY-MM-DDTHH:mm
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    setDueAt(`${year}-${month}-${day}T${hours}:${minutes}`);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Nhập tiêu đề việc cần làm');
      return;
    }
    setSubmitting(true);
    try {
      if (assignedUserId === ASSIGN_ALL_VALUE) {
        const result = await ReminderService.createForAll({
          title: title.trim(),
          dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
          priority,
        });
        toast.success(`Đã giao việc cho ${result.count} nhân viên`);
      } else {
        await ReminderService.create({
          title: title.trim(),
          dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
          priority,
          assignedUserId: assignedUserId || undefined,
        });
        toast.success('Đã tạo việc cần làm');
      }
      setTitle('');
      setDueAt('');
      setPriority('normal');
      setAssignedUserId('');
      setShowForm(false);
      loadTasks();
    } catch (err) {
      toast.error((err as Error).message || 'Không thể tạo việc');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDone = async (task: TaskItem) => {
    try {
      if (task.status === 'done') {
        await ReminderService.update(task.id, { status: 'todo' });
      } else {
        await ReminderService.complete(task.id);
      }
      loadTasks();
    } catch (err) {
      toast.error((err as Error).message || 'Không thể cập nhật');
    }
  };

  const handleStatusChange = async (task: TaskItem, newStatus: 'todo' | 'doing' | 'done') => {
    try {
      if (newStatus === 'done') {
        await ReminderService.complete(task.id);
      } else {
        await ReminderService.update(task.id, { status: newStatus });
      }
      toast.success('Đã cập nhật trạng thái việc');
      loadTasks();
    } catch (err) {
      toast.error((err as Error).message || 'Không thể cập nhật trạng thái');
    }
  };

  const handleDelete = async (taskId: string) => {
    try {
      await ReminderService.remove(taskId);
      toast.success('Đã xóa việc cần làm');
      loadTasks();
    } catch (err) {
      toast.error((err as Error).message || 'Không thể xóa');
    }
  };

  // Filtered tasks based on search and priority filter
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchAssignee =
          t.assignedUser?.displayName?.toLowerCase().includes(q) ||
          t.assignedUser?.username?.toLowerCase().includes(q);
        if (!matchTitle && !matchAssignee) return false;
      }
      return true;
    });
  }, [tasks, priorityFilter, searchQuery]);

  // Metrics calculation
  const metrics = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === 'todo').length;
    const doing = tasks.filter((t) => t.status === 'doing').length;
    const done = tasks.filter((t) => t.status === 'done').length;
    const overdue = tasks.filter((t) => isOverdue(t)).length;
    const dueToday = tasks.filter((t) => isDueToday(t)).length;

    const highCount = tasks.filter((t) => t.priority === 'high' && t.status !== 'done').length;
    const normalCount = tasks.filter((t) => t.priority === 'normal' && t.status !== 'done').length;
    const lowCount = tasks.filter((t) => t.priority === 'low' && t.status !== 'done').length;

    return { total, todo, doing, done, overdue, dueToday, highCount, normalCount, lowCount };
  }, [tasks]);

  const urgentTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'done' && (isOverdue(t) || isDueToday(t) || t.priority === 'high'))
      .slice(0, 5);
  }, [tasks]);

  return (
    <>
      <Topbar title="Nhắc việc" />
      <FeatureGate featureKey="reminders">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Notice Info Banner */}
        <div className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border bg-muted/40 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <ListTodo className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-foreground">
                Quản lý công việc &amp; Lịch nhắc nhở nội bộ
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Việc cần làm độc lập với hội thoại — ví dụ: &quot;gọi lại khách sau 3 ngày&quot;, &quot;gửi báo giá hợp đồng&quot;. Khác với &quot;Giao việc&quot; (theo dõi khách hàng đã phân công) ở menu bên cạnh.
              </p>
            </div>
          </div>
          <Button
            onClick={() => setShowForm(true)}
            size="sm"
            className="text-xs font-semibold gap-1.5 h-9 shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4" /> Tạo việc mới
          </Button>
        </div>

        {/* 4 Metric Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-border bg-card shadow-xs hover:border-primary/40 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Tổng công việc</p>
                <p className="text-2xl font-bold text-foreground tracking-tight">{metrics.total}</p>
                <p className="text-[11px] text-muted-foreground">
                  {metrics.overdue > 0 ? (
                    <span className="text-destructive font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {metrics.overdue} việc quá hạn
                    </span>
                  ) : (
                    'Tiến độ ổn định'
                  )}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <ListChecks className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs hover:border-amber-500/40 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Chưa thực hiện</p>
                <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 tracking-tight">{metrics.todo}</p>
                <p className="text-[11px] text-muted-foreground">
                  {metrics.dueToday > 0 ? `${metrics.dueToday} việc cần xong hôm nay` : 'Đang chờ bắt đầu'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs hover:border-blue-500/40 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Đang xử lý</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 tracking-tight">{metrics.doing}</p>
                <p className="text-[11px] text-muted-foreground">Đang trong tiến trình</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <PlayCircle className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-xs hover:border-emerald-500/40 transition-colors">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Đã hoàn thành</p>
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">{metrics.done}</p>
                <p className="text-[11px] text-muted-foreground">
                  {metrics.total > 0 ? `${Math.round((metrics.done / metrics.total) * 100)}% hoàn tất` : '0%'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 2-Column Responsive Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Main Column: Filters & Task List (lg:col-span-8) */}
          <div className="lg:col-span-8 space-y-4">
            
            {/* Filter & Search Bar */}
            <Card className="border-border bg-card shadow-xs">
              <CardContent className="p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  {/* Status Tabs */}
                  <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border">
                    {STATUS_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setStatusTab(tab.id)}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                          statusTab === tab.id
                            ? 'bg-card text-foreground font-semibold shadow-xs border border-border'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Scope Selector (Mine vs Team) */}
                  {canAssignOthers && (
                    <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border">
                      <button
                        onClick={() => setScope('mine')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                          scope === 'mine'
                            ? 'bg-card text-foreground font-semibold shadow-xs border border-border'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <UserIcon className="w-3 h-3" /> Của tôi
                      </button>
                      <button
                        onClick={() => setScope('all')}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                          scope === 'all'
                            ? 'bg-card text-foreground font-semibold shadow-xs border border-border'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Users className="w-3 h-3" /> Cả nhóm
                      </button>
                    </div>
                  )}
                </div>

                {/* Secondary Search & Priority Row */}
                <div className="flex items-center gap-2.5 flex-wrap pt-2 border-t border-border/60">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Tìm theo tiêu đề hoặc người thực hiện..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 text-xs h-8 bg-background border-border"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-muted-foreground font-medium mr-1">Ưu tiên:</span>
                    {(['all', 'high', 'normal', 'low'] as const).map((p) => (
                      <button
                        key={p}
                        onClick={() => setPriorityFilter(p)}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition cursor-pointer ${
                          priorityFilter === p
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                      >
                        {p === 'all' ? 'Tất cả' : p === 'high' ? 'Cao' : p === 'normal' ? 'Thường' : 'Thấp'}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Task List */}
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : filteredTasks.length === 0 ? (
              <Card className="border-border bg-card p-12 text-center text-muted-foreground shadow-xs">
                <CardContent className="p-0 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                    <ListChecks className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      {searchQuery || priorityFilter !== 'all'
                        ? 'Không tìm thấy công việc phù hợp với bộ lọc'
                        : 'Chưa có việc nào cần thực hiện'}
                    </p>
                    <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                      {searchQuery || priorityFilter !== 'all'
                        ? 'Thử xóa từ khóa tìm kiếm hoặc đổi mức độ ưu tiên để hiển thị công việc.'
                        : 'Bấm "+ Tạo việc mới" để thêm lời nhắc công việc và hạn chót cho bạn hoặc nhân viên.'}
                    </p>
                  </div>
                  {(!searchQuery && priorityFilter === 'all') && (
                    <Button
                      onClick={() => setShowForm(true)}
                      size="sm"
                      className="text-xs font-semibold gap-1.5 mt-2"
                    >
                      <Plus className="w-3.5 h-3.5" /> Tạo việc mới ngay
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2.5">
                {filteredTasks.map((task) => {
                  const overdue = isOverdue(task);
                  const dueToday = isDueToday(task);

                  return (
                    <Card
                      key={task.id}
                      className={`border-border bg-card shadow-xs transition-all hover:shadow-sm ${
                        overdue
                          ? 'border-destructive/40 bg-destructive/5'
                          : task.status === 'done'
                          ? 'opacity-70 bg-muted/20'
                          : ''
                      }`}
                    >
                      <CardContent className="p-4 flex items-start gap-3.5">
                        {/* Checkbox button */}
                        <button
                          onClick={() => handleToggleDone(task)}
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition ${
                            task.status === 'done'
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-muted-foreground/40 hover:border-primary hover:bg-primary/5'
                          }`}
                          title={task.status === 'done' ? 'Đánh dấu chưa xong' : 'Đánh dấu đã hoàn thành'}
                        >
                          {task.status === 'done' && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </button>

                        {/* Title & Metadata */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <p
                              className={`text-xs font-semibold leading-snug ${
                                task.status === 'done'
                                  ? 'text-muted-foreground line-through'
                                  : 'text-foreground'
                              }`}
                            >
                              {task.title}
                            </p>

                            {/* Status Pill Actions */}
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => handleStatusChange(task, 'todo')}
                                className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                                  task.status === 'todo'
                                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold border border-amber-500/30'
                                    : 'text-muted-foreground hover:bg-muted'
                                }`}
                              >
                                Chưa làm
                              </button>
                              <button
                                onClick={() => handleStatusChange(task, 'doing')}
                                className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                                  task.status === 'doing'
                                    ? 'bg-blue-500/20 text-blue-700 dark:text-blue-300 font-semibold border border-blue-500/30'
                                    : 'text-muted-foreground hover:bg-muted'
                                }`}
                              >
                                Đang làm
                              </button>
                              <button
                                onClick={() => handleStatusChange(task, 'done')}
                                className={`px-2 py-0.5 rounded text-[10px] font-medium transition ${
                                  task.status === 'done'
                                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/30'
                                    : 'text-muted-foreground hover:bg-muted'
                                }`}
                              >
                                Đã xong
                              </button>
                            </div>
                          </div>

                          {/* Sub metadata */}
                          <div className="flex items-center gap-2 mt-2 flex-wrap text-xs">
                            {task.dueAt && (
                              <span
                                className={`text-[11px] font-medium flex items-center gap-1.5 px-2 py-0.5 rounded-md ${
                                  overdue
                                    ? 'bg-destructive/15 text-destructive font-semibold'
                                    : dueToday
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold'
                                    : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {overdue ? (
                                  <AlertTriangle className="w-3 h-3 text-destructive" />
                                ) : (
                                  <Clock className="w-3 h-3" />
                                )}
                                <span>Hạn chót: {formatDueDate(task.dueAt)}</span>
                                {overdue && <span className="font-bold">(Quá hạn)</span>}
                                {dueToday && !overdue && <span className="font-bold">(Hôm nay)</span>}
                              </span>
                            )}

                            {/* Priority Badge */}
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-2 py-0.5 font-semibold ${
                                task.priority === 'high'
                                  ? 'border-destructive/40 bg-destructive/10 text-destructive'
                                  : task.priority === 'low'
                                  ? 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-400'
                                  : 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                              }`}
                            >
                              {task.priority === 'high' ? '🔥 Ưu tiên cao' : task.priority === 'low' ? 'Ưu tiên thấp' : 'Bình thường'}
                            </Badge>

                            {/* Assignee Badge */}
                            {task.assignedUser && (
                              <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1 bg-muted/60 px-2 py-0.5 rounded-md">
                                <UserIcon className="w-3 h-3 text-primary" />
                                {task.assignedUser.displayName || task.assignedUser.username}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Delete Button */}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(task.id)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                          title="Xóa công việc"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Side Column: Widgets & Focus List (lg:col-span-4) */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Urgent & Today Tasks Widget */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                  <span>Việc cần lưu ý gấp ({urgentTasks.length})</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                {urgentTasks.length === 0 ? (
                  <div className="text-center py-5 text-muted-foreground space-y-1">
                    <CheckCheck className="w-7 h-7 mx-auto text-emerald-500" />
                    <p className="text-xs font-semibold text-foreground">Không có việc quá hạn hay gấp!</p>
                    <p className="text-[11px]">Tất cả công việc đều trong tiến độ an toàn.</p>
                  </div>
                ) : (
                  urgentTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-lg border border-border bg-muted/30 hover:bg-muted/60 transition flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-foreground truncate">{t.title}</p>
                        <div className="flex items-center gap-1.5 mt-1 text-[10px]">
                          {isOverdue(t) ? (
                            <span className="text-destructive font-bold flex items-center gap-0.5">
                              <AlertTriangle className="w-2.5 h-2.5" /> Quá hạn
                            </span>
                          ) : (
                            <span className="text-amber-600 dark:text-amber-400 font-semibold">Hôm nay</span>
                          )}
                          <span className="text-muted-foreground">•</span>
                          <span className="text-muted-foreground">
                            {t.priority === 'high' ? 'Ưu tiên cao' : 'Bình thường'}
                          </span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleStatusChange(t, 'done')}
                        className="h-6 text-[10px] px-2 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10 shrink-0"
                      >
                        Xong
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Priority Distribution Widget */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <span>Phân bổ mức độ ưu tiên</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-medium mb-1">
                    <span className="text-destructive font-semibold flex items-center gap-1">
                      🔥 Ưu tiên cao
                    </span>
                    <span className="text-muted-foreground">{metrics.highCount} việc</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-destructive transition-all duration-300"
                      style={{
                        width: `${metrics.total > 0 ? (metrics.highCount / metrics.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-medium mb-1">
                    <span className="text-blue-600 dark:text-blue-400 font-semibold">
                      ⚡ Bình thường
                    </span>
                    <span className="text-muted-foreground">{metrics.normalCount} việc</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{
                        width: `${metrics.total > 0 ? (metrics.normalCount / metrics.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-medium mb-1">
                    <span className="text-muted-foreground font-semibold">🌱 Ưu tiên thấp</span>
                    <span className="text-muted-foreground">{metrics.lowCount} việc</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-slate-400 transition-all duration-300"
                      style={{
                        width: `${metrics.total > 0 ? (metrics.lowCount / metrics.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Productivity Tips Card */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Mẹo tăng hiệu suất</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-2.5 text-xs text-muted-foreground leading-relaxed">
                <p>
                  💡 <strong>Đặt hạn chót rõ ràng:</strong> Đặt giờ cụ thể giúp hệ thống gửi cảnh báo đúng lúc trước khi khách hàng bị quên lãng.
                </p>
                <p>
                  👥 <strong>Giao việc cho cả nhóm:</strong> Chọn &quot;Tất cả nhân viên&quot; khi có thông báo chính sách bán hàng hoặc nhiệm vụ chung đầu tuần.
                </p>
              </CardContent>
            </Card>

          </div>

        </div>
      </div>
      </FeatureGate>

        {/* Create Modal Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold flex items-center gap-2">
                <ListTodo className="w-4 h-4 text-primary" />
                <span>Tạo việc cần làm mới</span>
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-xs font-semibold">
                  Tiêu đề công việc <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="title"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="vd: Gọi lại khách hàng Hương lúc 14h xác nhận đơn"
                  className="text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="dueAt" className="text-xs font-semibold">Hạn chót</Label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPresetDate(0, 17)}
                      className="text-[10px] text-primary hover:underline bg-primary/10 px-1.5 py-0.5 rounded"
                    >
                      Hôm nay 17h
                    </button>
                    <button
                      type="button"
                      onClick={() => setPresetDate(24, 9)}
                      className="text-[10px] text-primary hover:underline bg-primary/10 px-1.5 py-0.5 rounded"
                    >
                      Sáng mai 9h
                    </button>
                    <button
                      type="button"
                      onClick={() => setPresetDate(72, 17)}
                      className="text-[10px] text-primary hover:underline bg-primary/10 px-1.5 py-0.5 rounded"
                    >
                      Sau 3 ngày
                    </button>
                  </div>
                </div>
                <Input
                  id="dueAt"
                  type="datetime-local"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Mức độ ưu tiên</Label>
                  <Select
                    value={priority}
                    onValueChange={(val) => setPriority(val as 'low' | 'normal' | 'high')}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Chọn ưu tiên" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low" className="text-xs">🌱 Thấp</SelectItem>
                      <SelectItem value="normal" className="text-xs">⚡ Bình thường</SelectItem>
                      <SelectItem value="high" className="text-xs">🔥 Cao (Khẩn cấp)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {canAssignOthers && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Giao cho nhân viên</Label>
                    <Select value={assignedUserId} onValueChange={setAssignedUserId}>
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue placeholder="Chính tôi" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="" className="text-xs">👤 Chính tôi</SelectItem>
                        <SelectItem value={ASSIGN_ALL_VALUE} className="text-xs font-semibold text-primary">
                          👥 Tất cả nhân viên
                        </SelectItem>
                        {staffList.map((s) => (
                          <SelectItem key={s.id} value={s.id} className="text-xs">
                            {s.displayName || s.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {assignedUserId === ASSIGN_ALL_VALUE && (
                <div className="p-2.5 rounded-lg border border-primary/20 bg-primary/5 text-[11px] text-muted-foreground flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary shrink-0" />
                  <span>Mỗi nhân viên trong hệ thống sẽ nhận được 1 bản sao việc riêng để tự đánh dấu hoàn tất.</span>
                </div>
              )}

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowForm(false)}
                  className="text-xs"
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submitting}
                  className="text-xs gap-1.5 font-semibold"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  Tạo việc
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
    </>
  );
}
