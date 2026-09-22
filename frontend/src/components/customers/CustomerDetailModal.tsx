'use client';

import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  User,
  Tag as TagIcon,
  FileText,
  Plus,
  Trash2,
  Clock,
  CheckCircle2,
  Merge,
  History,
  Undo2,
  AlertTriangle,
  Loader2,
  Save,
  MessageCircle,
  Cake,
  Globe,
  Lock,
} from 'lucide-react';
import {
  CustomerService,
  Customer,
  CustomerNoteItem,
  MergeLogItem,
} from '@/services/customer.service';
import { SUPPORTED_LANGUAGES } from '@/types/translation';
import { useTagCache } from '@/components/tags/useTagCache';
import type { TagSummary } from '@/types/tag';
import { cn } from '@/lib/utils';

export interface CustomerDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  /** Tùy chọn channelId để lọc nhãn theo phạm vi kênh */
  channelId?: string | null;
  /** Tùy chọn tên tài khoản/kênh kết nối */
  channelName?: string | null;
  /** Tùy chọn nền tảng */
  platform?: string | null;
  /** Cho phép gộp khách hàng trùng SĐT (chỉ orgadmin/manager) */
  canMerge?: boolean;
  /** Callback mở inbox trò chuyện */
  onOpenInbox?: (customer: Customer) => void;
  /** Callback sau khi lưu thành công */
  onSuccess?: (updatedCustomer: Customer, tagIds: number[]) => void;
}

/**
 * Filter danh sách nhãn theo kênh chat
 */
function filterTagsByChannel(
  tagMap: Map<number, TagSummary>,
  channelId?: string | null,
): TagSummary[] {
  if (!channelId) {
    return Array.from(tagMap.values()).filter(
      (t) => !t.channelIds || t.channelIds.length === 0,
    );
  }
  return Array.from(tagMap.values()).filter((t) => {
    const scope = t.channelIds ?? [];
    return scope.length === 0 || scope.includes(channelId);
  });
}

/**
 * Format ngày sang định dạng YYYY-MM-DD cho input type="date"
 */
function formatDateForInput(dateVal?: string | Date | null): string {
  if (!dateVal) return '';
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

export function CustomerDetailModal({
  isOpen,
  onClose,
  customer,
  channelId,
  channelName,
  platform,
  canMerge = false,
  onOpenInbox,
  onSuccess,
}: CustomerDetailModalProps) {
  const effectiveChannelId = channelId || customer?.channelId || undefined;
  const { tagMap } = useTagCache(effectiveChannelId);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDateOfBirth, setEditDateOfBirth] = useState('');
  const [editTags, setEditTags] = useState<number[]>([]);
  const [detailNotes, setDetailNotes] = useState<CustomerNoteItem[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [updatingDetail, setUpdatingDetail] = useState(false);

  // BR-04: xóa ghi chú khách hàng — chỉ chủ note (createdBy === currentUserId) hoặc
  // OrgAdmin/Manager. BE đã chặn 403 nếu vi phạm; FE ẩn nút để khỏi bấm nhầm.
  const currentUserId = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('user');
      return raw ? (JSON.parse(raw)?.id ?? '') : '';
    } catch {
      return '';
    }
  })();
  const currentUserRole = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('user');
      return raw ? ((JSON.parse(raw)?.role ?? '') as string).toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const canDeleteAnyNote = currentUserRole === 'orgadmin' || currentUserRole === 'manager';
  const canDeleteNote = (note: CustomerNoteItem) =>
    canDeleteAnyNote || note.createdBy === currentUserId;

  // P2: Gộp khách hàng trùng SĐT
  const [duplicateCandidates, setDuplicateCandidates] = useState<Array<{
    id: string;
    name: string | null;
    phone: string | null;
    avatarUrl: string | null;
    platform: string | null;
    channelId: string | null;
    createdAt: string;
  }>>([]);
  const [mergeHistory, setMergeHistory] = useState<MergeLogItem[]>([]);
  const [merging, setMerging] = useState<string | null>(null);
  const [undoingLogId, setUndoingLogId] = useState<string | null>(null);

  // Multi-language profile state
  const [editPreferredLanguage, setEditPreferredLanguage] = useState<string>('');
  const [languageSource, setLanguageSource] = useState<string>('UNKNOWN');
  const [autoDetectedLanguage, setAutoDetectedLanguage] = useState<string>('');

  // Nạp dữ liệu chi tiết khi mở modal
  useEffect(() => {
    if (!isOpen || !customer) {
      setEditName('');
      setEditPhone('');
      setEditDateOfBirth('');
      setEditTags([]);
      setDetailNotes([]);
      setNewNoteText('');
      setDuplicateCandidates([]);
      setMergeHistory([]);
      setEditPreferredLanguage('');
      setLanguageSource('UNKNOWN');
      setAutoDetectedLanguage('');
      return;
    }

    setEditName(customer.name || '');
    setEditPhone(customer.phone || '');
    setEditDateOfBirth(formatDateForInput(customer.dateOfBirth));
    setEditTags(customer.tagIds || []);
    setDetailNotes(customer.notes || []);
    setNewNoteText('');
    setEditPreferredLanguage(customer.preferredLanguage || '');
    setLanguageSource(customer.languageSource || 'UNKNOWN');
    setAutoDetectedLanguage(customer.autoDetectedLanguage || '');

    if (customer.id) {
      let cancelled = false;
      CustomerService.getCustomerDetail(customer.id)
        .then((detail) => {
          if (!cancelled && detail) {
            if (detail.name) setEditName(detail.name);
            if (detail.phone) setEditPhone(detail.phone);
            if (detail.dateOfBirth) {
              setEditDateOfBirth(formatDateForInput(detail.dateOfBirth));
            }
            if (detail.tagIds) setEditTags(detail.tagIds);
            if (detail.notes) setDetailNotes(detail.notes);
            if (detail.preferredLanguage !== undefined) setEditPreferredLanguage(detail.preferredLanguage || '');
            if (detail.languageSource !== undefined) setLanguageSource(detail.languageSource || 'UNKNOWN');
            if (detail.autoDetectedLanguage !== undefined) setAutoDetectedLanguage(detail.autoDetectedLanguage || '');
          }
        })
        .catch(() => undefined);

      if (canMerge) {
        CustomerService.getDuplicateCandidates(customer.id)
          .then((candidates) => {
            if (!cancelled) setDuplicateCandidates(candidates || []);
          })
          .catch(() => undefined);

        CustomerService.getMergeHistory(customer.id)
          .then((history) => {
            if (!cancelled) setMergeHistory(history || []);
          })
          .catch(() => undefined);
      }

      return () => {
        cancelled = true;
      };
    }
  }, [isOpen, customer, canMerge]);

  const toggleEditTag = (tagId: number) => {
    if (editTags.includes(tagId)) {
      setEditTags(editTags.filter((t) => t !== tagId));
    } else {
      setEditTags([...editTags, tagId]);
    }
  };

  const handleAddNote = async () => {
    if (!customer?.id || !newNoteText.trim()) return;
    setAddingNote(true);
    try {
      const newNote = await CustomerService.addNote(customer.id, newNoteText.trim());
      setDetailNotes((prev) => [newNote, ...prev]);
      setNewNoteText('');
      toast.success('Đã thêm ghi chú mới');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thêm ghi chú');
    } finally {
      setAddingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!customer?.id) return;
    try {
      await CustomerService.deleteNote(customer.id, noteId);
      setDetailNotes((prev) => prev.filter((n) => n.id !== noteId));
      toast.success('Đã xóa ghi chú');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa ghi chú');
    }
  };

  const handleMergeCustomer = async (secondaryId: string, secondaryLabel: string) => {
    if (!customer?.id) return;
    if (
      !window.confirm(
        `Gộp "${secondaryLabel}" vào khách hàng đang xem? Toàn bộ hội thoại/ghi chú/nhãn của "${secondaryLabel}" sẽ chuyển sang đây, và "${secondaryLabel}" sẽ bị xóa (mềm). Có thể "Tách ra" lại sau trong mục Lịch sử gộp.`,
      )
    ) {
      return;
    }
    setMerging(secondaryId);
    try {
      await CustomerService.mergeCustomers(customer.id, secondaryId);
      toast.success('Đã gộp khách hàng thành công');
      setDuplicateCandidates((prev) => prev.filter((c) => c.id !== secondaryId));
      const history = await CustomerService.getMergeHistory(customer.id);
      setMergeHistory(history || []);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gộp khách hàng');
    } finally {
      setMerging(null);
    }
  };

  const handleUndoMerge = async (log: MergeLogItem) => {
    if (!customer?.id) return;
    if (!window.confirm('Tách khách hàng này ra? Các hội thoại ban đầu sẽ được khôi phục.')) return;
    setUndoingLogId(log.id);
    try {
      await CustomerService.undoMerge(log.id);
      toast.success('Đã tách khách hàng');
      const history = await CustomerService.getMergeHistory(customer.id);
      setMergeHistory(history || []);
      const candidates = await CustomerService.getDuplicateCandidates(customer.id);
      setDuplicateCandidates(candidates || []);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tách khách hàng');
    } finally {
      setUndoingLogId(null);
    }
  };

  const handleSaveCustomer = async () => {
    if (!customer) return;
    setUpdatingDetail(true);
    try {
      let updatedCust = customer;
      if (customer.id) {
        updatedCust = await CustomerService.updateCustomer(customer.id, {
          name: editName,
          phone: editPhone,
          dateOfBirth: editDateOfBirth || null,
          tagIds: editTags,
          tags: editTags,
          preferredLanguage: editPreferredLanguage || null,
          languageSource: editPreferredLanguage ? 'MANUAL' : 'UNKNOWN',
        });
      }

      toast.success('Đã cập nhật thông tin khách hàng');
      onSuccess?.(
        {
          ...updatedCust,
          name: editName,
          phone: editPhone,
          dateOfBirth: editDateOfBirth || null,
          tagIds: editTags,
          notes: detailNotes,
          preferredLanguage: editPreferredLanguage || null,
          languageSource: editPreferredLanguage ? 'MANUAL' : 'UNKNOWN',
        },
        editTags,
      );
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể cập nhật thông tin');
    } finally {
      setUpdatingDetail(false);
    }
  };

  if (!customer) return null;

  const displayPlatform = platform || customer.platform || customer.source || '—';
  const displayChannelName = channelName || customer.accountName || 'Tất cả';
  const displayCreatedAt = customer.createdAt
    ? new Date(customer.createdAt).toLocaleString('vi-VN')
    : '—';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b shrink-0 bg-muted/20">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-semibold">
                  {editName || customer.name || 'Thông tin chi tiết khách hàng'}
                </DialogTitle>
                {!!customer.mergedCount && customer.mergedCount > 0 && (
                  <span
                    className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold shrink-0"
                    title={`Đã gộp từ ${customer.mergedCount} khách hàng khác`}
                  >
                    <Merge className="w-3 h-3" />
                    Đã gộp {customer.mergedCount}
                  </span>
                )}
              </div>
              <DialogDescription className="text-xs">
                Chỉnh sửa thông tin, gán nhiều nhãn &amp; ghi chú cho khách hàng
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Form Row: Name & Phone */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Họ và tên khách hàng</Label>
              <Input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nhập họ tên khách hàng..."
                className="font-semibold text-xs h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Số điện thoại liên hệ</Label>
              <Input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Nhập số điện thoại..."
                className="font-mono text-xs h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium flex items-center gap-1">
                Ngày sinh
              </Label>
              <Input
                type="date"
                value={editDateOfBirth}
                onChange={(e) => setEditDateOfBirth(e.target.value)}
                className="text-xs h-9"
              />
            </div>
          </div>

          {/* Form Row: Language & Communication Profile */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-primary-500" /> Ngôn ngữ giao tiếp ưa thích:
                </span>
                {languageSource === 'MANUAL' ? (
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    <Lock className="w-2.5 h-2.5" /> Đã xác nhận thủ công
                  </span>
                ) : autoDetectedLanguage ? (
                  <span className="text-[10px] text-slate-500 italic bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                    Tự nhận diện ({autoDetectedLanguage})
                  </span>
                ) : null}
              </Label>
              <select
                value={editPreferredLanguage}
                onChange={(e) => {
                  setEditPreferredLanguage(e.target.value);
                  setLanguageSource('MANUAL');
                }}
                className="w-full text-xs h-9 px-3 rounded-md border border-input bg-background font-medium focus:ring-1 focus:ring-primary-500 outline-none cursor-pointer"
              >
                <option value="">-- Mặc định (Tự nhận diện theo tin nhắn) --</option>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.flag} {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Multiple Tags Selection */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium flex items-center gap-1.5">
                <TagIcon className="w-3.5 h-3.5 text-amber-500" /> Nhãn cuộc hội thoại (Gán nhiều nhãn cho 1 KH):
              </Label>
              <span className="text-[11px] text-muted-foreground font-semibold">
                Đã chọn: {editTags.length} nhãn
              </span>
            </div>

            <div className="flex gap-1.5 flex-wrap bg-muted/40 p-3 rounded-lg border border-border max-h-36 overflow-y-auto">
              {filterTagsByChannel(tagMap, effectiveChannelId).map((tagObj) => {
                const isSelected = editTags.includes(tagObj.id);
                return (
                  <Button
                    key={tagObj.id}
                    type="button"
                    variant={isSelected ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => toggleEditTag(tagObj.id)}
                    className="rounded-lg text-xs h-7 gap-1.5"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: tagObj.color }}
                    />
                    <span>{tagObj.name}</span>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 ml-0.5" />}
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Customer Notes */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-500" /> Ghi chú thông tin khách hàng (Có thể thêm 1 hoặc nhiều ghi chú)
              </Label>
              <span className="text-[11px] text-muted-foreground font-semibold">
                {detailNotes.length} ghi chú
              </span>
            </div>

            {/* Add Note Input */}
            <div className="space-y-2 p-3 bg-muted/20 rounded-lg border border-border">
              <Textarea
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder="Nhập ghi chú mới cho khách hàng (ví dụ: Đã báo giá 5TR, hẹn tư vấn lại)..."
                rows={2}
                className="text-xs resize-none bg-background"
              />
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddNote}
                  disabled={addingNote || !newNoteText.trim() || !customer.id}
                  className="text-[11px] h-7 bg-amber-500 hover:bg-amber-600 text-white font-semibold gap-1"
                >
                  {addingNote ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                  <span>Thêm ghi chú</span>
                </Button>
              </div>
            </div>

            {/* Notes List */}
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {detailNotes.length > 0 ? (
                detailNotes.map((note) => (
                  <div
                    key={note.id}
                    className="p-2.5 rounded-lg border border-border bg-card flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <p className="text-foreground whitespace-pre-wrap font-medium">{note.content}</p>
                      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(note.createdAt).toLocaleString('vi-VN')}</span>
                        <span>·</span>
                        <span>Bởi: {note.createdBy || 'Nhân viên'}</span>
                      </div>
                    </div>
                    {customer.id && canDeleteNote(note) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteNote(note.id)}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-rose-500 shrink-0"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-center py-2 text-[11px] text-muted-foreground italic">
                  Chưa có ghi chú nào. Hãy nhập ghi chú ở trên để lưu lại thông tin.
                </p>
              )}
            </div>
          </div>

          {/* P2 Duplicate Candidates Alert */}
          {duplicateCandidates.length > 0 && canMerge && (
            <Alert className="border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 space-y-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <AlertDescription className="text-amber-800 dark:text-amber-300 font-semibold text-[11px]">
                Có thể trùng với {duplicateCandidates.length} khách hàng khác (cùng SĐT)
              </AlertDescription>
              <div className="space-y-2">
                {duplicateCandidates.map((c) => {
                  const label = c.name || c.phone || c.id;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 bg-background rounded-lg border border-amber-200/70 dark:border-amber-900/50 px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{label}</p>
                        <p className="text-[10px] text-muted-foreground uppercase">{c.platform || 'Không rõ kênh'}</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        disabled={merging === c.id}
                        onClick={() => handleMergeCustomer(c.id, label)}
                        className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white h-7 text-xs"
                        title="Gộp khách hàng này vào khách đang xem"
                      >
                        {merging === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Merge className="w-3 h-3" />}
                        Gộp
                      </Button>
                    </div>
                  );
                })}
              </div>
            </Alert>
          )}

          {/* P2 Merge History */}
          {mergeHistory.length > 0 && (
            <div className="p-3 bg-muted/30 rounded-lg border space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                <History className="w-3.5 h-3.5" />
                Lịch sử gộp
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {mergeHistory.map((log) => {
                  const isPrimarySide = log.primaryId === customer.id;
                  const otherLabel = isPrimarySide
                    ? (log.secondaryName || log.secondaryId)
                    : (log.primaryName || log.primaryId);
                  const otherPlatform = isPrimarySide ? log.secondaryPlatform : log.primaryPlatform;
                  const description = isPrimarySide
                    ? `Đã gộp "${otherLabel}" (${otherPlatform || 'không rõ kênh'}) vào khách này`
                    : `Khách này đã bị gộp vào "${otherLabel}" (${otherPlatform || 'không rõ kênh'})`;
                  return (
                    <div
                      key={log.id}
                      className={cn(
                        'flex items-center justify-between gap-2 bg-background rounded-lg border px-2.5 py-1.5 text-xs',
                        log.undone && 'opacity-60',
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-foreground truncate">{description}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">
                          {new Date(log.mergedAt).toLocaleString('vi-VN')}
                          {log.undone && ' · Đã tách'}
                        </p>
                      </div>
                      {!log.undone && canMerge && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={undoingLogId === log.id}
                          onClick={() => handleUndoMerge(log)}
                          className="shrink-0 gap-1 h-7 text-xs"
                          title="Tách khách hàng này ra"
                        >
                          {undoingLogId === log.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Undo2 className="w-3 h-3" />}
                          Tách ra
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Channel & Metadata Box */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border text-[11px] space-y-1 text-muted-foreground">
            <div>Nền tảng: <strong className="uppercase text-foreground font-mono">{displayPlatform}</strong></div>
            <div>Kênh chat: <strong className="text-foreground">{displayChannelName}</strong></div>
            <div>Ngày khởi tạo: <strong className="text-foreground">{displayCreatedAt}</strong></div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border bg-muted/20 flex items-center justify-between shrink-0">
          <div>
            {onOpenInbox && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenInbox(customer);
                }}
                className="text-xs h-8 gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Mở nhắn tin
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs h-8"
            >
              Hủy
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleSaveCustomer}
              disabled={updatingDetail}
              className="text-xs h-8 font-semibold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {updatingDetail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{updatingDetail ? 'Đang lưu...' : 'Cập nhật thông tin'}</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
