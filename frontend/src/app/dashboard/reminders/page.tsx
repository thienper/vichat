'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { ReminderService, TaskItem } from '@/services/reminder.service';
import { StaffService, StaffMember } from '@/services/staff.service';
import {
  ListChecks, Plus, Check, X, Loader2, Trash2, Clock, AlertTriangle, Users, User as UserIcon,
} from 'lucide-react';

// Giá trị đặc biệt cho lựa chọn "Tất cả nhân viên" trong dropdown "Giao cho" —
// tách biệt với id thật của user để không thể trùng.
const ASSIGN_ALL_VALUE = '__all__';

const STATUS_TABS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'todo', label: 'Chưa làm' },
  { id: 'doing', label: 'Đang làm' },
  { id: 'done', label: 'Đã xong' },
];

const PRIORITY_LABEL: Record<string, { label: string; className: string }> = {
  low: { label: 'Thấp', className: 'bg-slate-100 text-slate-600' },
  normal: { label: 'Bình thường', className: 'bg-blue-100 text-blue-700' },
  high: { label: 'Cao', className: 'bg-red-100 text-red-700' },
};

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
      // Loại chính mình ra khỏi danh sách — đã có sẵn lựa chọn "Chính tôi" ở
      // đầu dropdown, để cả 2 sẽ bị trùng/hiện 2 lần cho cùng 1 người.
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
      <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="text-xs text-slate-500 font-medium leading-relaxed bg-white/70 p-3 rounded-xl border border-slate-200/80 shadow-2xs">
            Việc cần làm độc lập với hội thoại — vd "gọi lại khách sau 3 ngày", "gửi báo giá". Khác với "Giao việc" (theo dõi khách hàng đã giao) ở menu bên cạnh.
          </div>

          {/* Toolbar */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl p-1">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${statusTab === tab.id ? 'bg-primary-500 text-white' : 'text-slate-500 hover:bg-slate-100'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {canAssignOthers && (
                <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
                  <button
                    onClick={() => setScope('mine')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer ${scope === 'mine' ? 'bg-violet-500 text-white' : 'text-slate-500 hover:bg-slate-100'
                      }`}
                  >
                    <UserIcon className="w-3 h-3" /> Của tôi
                  </button>
                  <button
                    onClick={() => setScope('all')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer ${scope === 'all' ? 'bg-violet-500 text-white' : 'text-slate-500 hover:bg-slate-100'
                      }`}
                  >
                    <Users className="w-3 h-3" /> Cả nhóm
                  </button>
                </div>
              )}
              <button
                onClick={() => setShowForm((v) => !v)}
                className="px-3.5 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/20"
              >
                <Plus className="w-4 h-4" /> Tạo việc mới
              </button>
            </div>
          </div>

          {/* Create form */}
          {showForm && (
            <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Việc cần làm là gì? (vd: Gọi lại khách hàng Hương lúc 14h)"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-sm font-medium outline-none"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 mb-1 block">Hạn chót</label>
                  <input
                    type="datetime-local"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 mb-1 block">Ưu tiên</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as 'low' | 'normal' | 'high')}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium outline-none focus:border-primary-500 bg-white"
                  >
                    <option value="low">Thấp</option>
                    <option value="normal">Bình thường</option>
                    <option value="high">Cao</option>
                  </select>
                </div>
                {canAssignOthers && (
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 mb-1 block">Giao cho</label>
                    <select
                      value={assignedUserId}
                      onChange={(e) => setAssignedUserId(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium outline-none focus:border-primary-500 bg-white"
                    >
                      <option value="">Chính tôi</option>
                      <option value={ASSIGN_ALL_VALUE}>👥 Tất cả nhân viên</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>{s.displayName || s.username}</option>
                      ))}
                    </select>
                    {assignedUserId === ASSIGN_ALL_VALUE && (
                      <p className="text-[10px] text-primary-600 font-semibold mt-1">
                        Mỗi nhân viên sẽ có 1 bản việc riêng, tự đánh dấu xong độc lập.
                      </p>
                    )}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-1.5 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5 disabled:opacity-70"
                >
                  {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Tạo việc
                </button>
              </div>
            </form>
          )}

          {/* List */}
          {loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
              Đang tải...
            </div>
          ) : tasks.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400">
              <ListChecks className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-semibold text-slate-500">Chưa có việc nào</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => {
                const overdue = isOverdue(task);
                const pr = PRIORITY_LABEL[task.priority] || PRIORITY_LABEL.normal;
                return (
                  <div
                    key={task.id}
                    className={`bg-white border rounded-2xl p-3.5 flex items-start gap-3 shadow-2xs ${overdue ? 'border-red-200' : 'border-slate-200'
                      }`}
                  >
                    <button
                      onClick={() => handleToggleDone(task)}
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition ${task.status === 'done' ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 hover:border-primary-400'
                        }`}
                      title={task.status === 'done' ? 'Đánh dấu chưa xong' : 'Đánh dấu đã xong'}
                    >
                      {task.status === 'done' && <Check className="w-3 h-3 text-white" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-bold ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                        {task.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {task.dueAt && (
                          <span className={`text-[10px] font-bold flex items-center gap-1 ${overdue ? 'text-red-600' : 'text-slate-400'}`}>
                            {overdue ? <AlertTriangle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                            {formatDueDate(task.dueAt)} {overdue && '(quá hạn)'}
                          </span>
                        )}
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${pr.className}`}>{pr.label}</span>
                        {scope === 'all' && task.assignedUser && (
                          <span className="text-[10px] text-slate-400 font-medium">
                            👤 {task.assignedUser.displayName || task.assignedUser.username}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleDelete(task.id)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 cursor-pointer transition shrink-0"
                      title="Xóa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
