'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { ReminderService, TaskItem } from '@/services/reminder.service';
import { StaffService, StaffMember } from '@/services/staff.service';
import {
  ListChecks, Plus, Check, X, Loader2, Trash2, Clock, AlertTriangle, Users, User as UserIcon,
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
  return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

function isOverdue(task: TaskItem): boolean {
  return !!task.dueAt && task.status !== 'done' && new Date(task.dueAt).getTime() < Date.now();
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
  }, [canAssignOthers]);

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

  const handleDelete = async (taskId: string) => {
    try {
      await ReminderService.remove(taskId);
      toast.success('Đã xóa việc cần làm');
      loadTasks();
    } catch (err) {
      toast.error((err as Error).message || 'Không thể xóa');
    }
  };

  return (
    <>
      <Topbar title="Nhắc việc" />
      <div className="flex-1 overflow-y-auto p-6 bg-background text-foreground transition-colors duration-200">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Notice info */}
          <div className="text-xs text-muted-foreground font-normal leading-relaxed bg-muted/40 p-3.5 rounded-lg border border-border">
            Việc cần làm độc lập với hội thoại — ví dụ: &quot;gọi lại khách sau 3 ngày&quot;, &quot;gửi báo giá&quot;. Khác với &quot;Giao việc&quot; (theo dõi khách hàng đã giao) ở menu bên cạnh.
          </div>

          {/* Toolbar */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-1 bg-card border border-border rounded-lg p-1">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusTab(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                    statusTab === tab.id
                      ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {canAssignOthers && (
                <div className="flex items-center gap-1 bg-card border border-border rounded-lg p-1">
                  <button
                    onClick={() => setScope('mine')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
                      scope === 'mine'
                        ? 'bg-secondary text-secondary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    <UserIcon className="w-3 h-3" /> Của tôi
                  </button>
                  <button
                    onClick={() => setScope('all')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
                      scope === 'all'
                        ? 'bg-secondary text-secondary-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                  >
                    <Users className="w-3 h-3" /> Cả nhóm
                  </button>
                </div>
              )}
              <Button
                onClick={() => setShowForm(true)}
                size="sm"
                className="text-xs font-medium gap-1.5 h-8"
              >
                <Plus className="w-4 h-4" /> Tạo việc mới
              </Button>
            </div>
          </div>

          {/* Create Modal Dialog */}
          <Dialog open={showForm} onOpenChange={setShowForm}>
            <DialogContent className="sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle className="text-base font-semibold">Tạo việc cần làm mới</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="title" className="text-xs font-medium">Tiêu đề việc *</Label>
                  <Input
                    id="title"
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="vd: Gọi lại khách hàng Hương lúc 14h"
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="dueAt" className="text-xs font-medium">Hạn chót</Label>
                    <Input
                      id="dueAt"
                      type="datetime-local"
                      value={dueAt}
                      onChange={(e) => setDueAt(e.target.value)}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Mức độ ưu tiên</Label>
                    <Select value={priority} onValueChange={(val) => setPriority(val as 'low' | 'normal' | 'high')}>
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue placeholder="Chọn ưu tiên" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low" className="text-xs">Thấp</SelectItem>
                        <SelectItem value="normal" className="text-xs">Bình thường</SelectItem>
                        <SelectItem value="high" className="text-xs">Cao</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {canAssignOthers && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Giao cho nhân viên</Label>
                    <Select value={assignedUserId} onValueChange={setAssignedUserId}>
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue placeholder="Chính tôi" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="" className="text-xs">Chính tôi</SelectItem>
                        <SelectItem value={ASSIGN_ALL_VALUE} className="text-xs">👥 Tất cả nhân viên</SelectItem>
                        {staffList.map((s) => (
                          <SelectItem key={s.id} value={s.id} className="text-xs">
                            {s.displayName || s.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {assignedUserId === ASSIGN_ALL_VALUE && (
                      <p className="text-[11px] text-muted-foreground">
                        Mỗi nhân viên sẽ có 1 bản việc riêng, tự đánh dấu xong độc lập.
                      </p>
                    )}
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
                    className="text-xs gap-1.5"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Tạo việc
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* List */}
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : tasks.length === 0 ? (
            <Card className="border-border p-12 text-center text-muted-foreground">
              <CardContent className="p-0 space-y-2">
                <ListChecks className="w-8 h-8 mx-auto text-muted-foreground/60" />
                <p className="text-sm font-semibold text-foreground">Chưa có việc nào</p>
                <p className="text-xs text-muted-foreground">Bấm &quot;Tạo việc mới&quot; để thêm lời nhắc công việc.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => {
                const overdue = isOverdue(task);
                return (
                  <Card
                    key={task.id}
                    className={`border-border bg-card shadow-xs transition-colors ${
                      overdue ? 'border-destructive/40 bg-destructive/5' : ''
                    }`}
                  >
                    <CardContent className="p-3.5 flex items-start gap-3">
                      <button
                        onClick={() => handleToggleDone(task)}
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition ${
                          task.status === 'done'
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-muted-foreground/40 hover:border-primary'
                        }`}
                        title={task.status === 'done' ? 'Đánh dấu chưa xong' : 'Đánh dấu đã xong'}
                      >
                        {task.status === 'done' && <Check className="w-3 h-3" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-semibold ${
                          task.status === 'done' ? 'text-muted-foreground line-through' : 'text-foreground'
                        }`}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                          {task.dueAt && (
                            <span className={`text-[10px] font-medium flex items-center gap-1 ${
                              overdue ? 'text-destructive font-semibold' : 'text-muted-foreground'
                            }`}>
                              {overdue ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                              {formatDueDate(task.dueAt)} {overdue && '(quá hạn)'}
                            </span>
                          )}
                          <Badge
                            variant={
                              task.priority === 'high'
                                ? 'destructive'
                                : task.priority === 'low'
                                ? 'secondary'
                                : 'outline'
                            }
                            className="text-[9px] px-1.5 py-0 font-medium"
                          >
                            {task.priority === 'high' ? 'Cao' : task.priority === 'low' ? 'Thấp' : 'Bình thường'}
                          </Badge>
                          {scope === 'all' && task.assignedUser && (
                            <span className="text-[10px] text-muted-foreground font-medium">
                              👤 {task.assignedUser.displayName || task.assignedUser.username}
                            </span>
                          )}
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(task.id)}
                        className="h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                        title="Xóa"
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
      </div>
    </>
  );
}
