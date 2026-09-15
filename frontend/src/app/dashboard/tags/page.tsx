'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import Topbar from '@/components/layout/Topbar';
import ConfirmModal from '@/components/common/ConfirmModal';
import TagBadge from '@/components/tags/TagBadge';
import TagColorPicker from '@/components/tags/TagColorPicker';
import TagRow from '@/components/tags/TagRow';
import TagGroupsPanel from '@/components/tags/TagGroupsPanel';
import { TagService } from '@/services/tag.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import { invalidateTagCache } from '@/components/tags/useTagCache';
import type {
  Tag,
  TagGroup,
  CreateTagPayload,
  UpdateTagPayload,
} from '@/types/tag';
import {
  Tag as TagIcon,
  Sparkles,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  Check,
  X,
  Tag as LucideTag,
  Globe,
  Layers,
} from 'lucide-react';

// ── Confirm action union ────────────────────────────────────────────
type ConfirmAction =
  | { kind: 'archive'; tag: Tag }
  | { kind: 'restore'; tag: Tag }
  | { kind: 'hardDelete'; tag: Tag }
  | { kind: 'seed' }
  | { kind: 'deleteGroup'; group: TagGroup };

// ── RBAC helpers ────────────────────────────────────────────────────
function getCurrentRole(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return '';
    const u = JSON.parse(raw);
    return (u?.role || '').toString().toLowerCase();
  } catch {
    return '';
  }
}

// ── Default seed names (mirror backend DEFAULT_TAGS) ────────────────
const SEED_TAG_NAMES = [
  'Khách mới',
  'Đã liên hệ',
  'Quan tâm',
  'Đã báo giá',
  'Đã chốt',
  'Mất',
  'VIP',
];

export default function TagsPage() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [groups, setGroups] = useState<TagGroup[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<number | null>(null);
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeTab, setActiveTab] = useState<'tags' | 'groups'>('tags');

  // Form state
  const [editingTag, setEditingTag] = useState<Tag | null>(null);
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState('#3B82F6');
  const [formGroupId, setFormGroupId] = useState<number | null>(null);
  const [formDescription, setFormDescription] = useState('');
  // Phase 3: channel scope trong form. Mảng rỗng + formAllChannels=true = global.
  const [formChannelIds, setFormChannelIds] = useState<string[]>([]);
  const [formAllChannels, setFormAllChannels] = useState(true);

  // Confirm modal
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Reorder busy flag (prevent spam up/down)
  const [reorderingId, setReorderingId] = useState<number | null>(null);

  // RBAC
  const canManage = useMemo(() => {
    const r = getCurrentRole();
    return r === 'orgadmin' || r === 'manager';
  }, []);

  // ── Load data ───────────────────────────────────────────────────────
  const loadData = useCallback(
    async (showRefreshing = false) => {
      if (showRefreshing) setRefreshing(true);
      else setLoading(true);
      try {
        const archived = showArchived ? 'true' : 'false';
        const [tagRes, groupsRes, channelsRes] = await Promise.all([
          TagService.listTags({
            q: search || undefined,
            groupId: groupFilter ?? undefined,
            // Phase 3: filter theo channel — rỗng = tất cả, có giá trị = tag global HOẶC tag scoped tới channel đó
            channelId: channelFilter || undefined,
            archived,
            limit: 200,
          }),
          TagService.listGroups(),
          ChannelService.getChannels(),
        ]);
        setTags(tagRes.items);
        setGroups(groupsRes);
        setChannels(channelsRes);
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Không thể tải danh sách nhãn.',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, groupFilter, channelFilter, showArchived],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── Debounce search input (300ms) ───────────────────────────────────
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 300);
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, [searchInput]);

  // ── Form handlers ───────────────────────────────────────────────────
  const resetForm = () => {
    setEditingTag(null);
    setFormName('');
    setFormColor('#3B82F6');
    setFormGroupId(null);
    setFormDescription('');
    setFormChannelIds([]);
    setFormAllChannels(true);
  };

  const startEdit = (tag: Tag) => {
    setEditingTag(tag);
    setFormName(tag.name);
    setFormColor(tag.color);
    setFormGroupId(tag.groupId);
    setFormDescription(tag.description || '');
    setFormChannelIds(tag.channelIds ?? []);
    setFormAllChannels((tag.channelIds ?? []).length === 0);
    setActiveTab('tags');
    // Scroll form into view
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = formName.trim();
    if (!trimmed) {
      toast.error('Tên nhãn không được để trống.');
      return;
    }
    // Phase 3: nếu không tick "Tất cả kênh" mà cũng không tick kênh nào → reject
    if (!formAllChannels && formChannelIds.length === 0) {
      toast.error('Vui lòng tick ít nhất 1 kênh, hoặc chọn "Tất cả kênh".');
      return;
    }
    const finalChannelIds = formAllChannels ? [] : formChannelIds;
    setSubmitting(true);
    try {
      if (editingTag) {
        const payload: UpdateTagPayload = {
          name: trimmed,
          color: formColor,
          groupId: formGroupId,
          description: formDescription.trim() || null,
          channelIds: finalChannelIds,
        };
        const updated = await TagService.updateTag(editingTag.id, payload);
        invalidateTagCache();
        setTags((prev) =>
          prev.map((t) => (t.id === updated.id ? updated : t)),
        );
        // Phase 3: surface cascade count cho admin biết
        const anyUpdated = updated as Tag & { cascadeRemoved?: number };
        if (anyUpdated.cascadeRemoved && anyUpdated.cascadeRemoved > 0) {
          toast.success(
            `Đã cập nhật nhãn. Đã gỡ ${anyUpdated.cascadeRemoved} lượt gán không còn hợp lệ.`,
          );
        } else {
          toast.success('Đã cập nhật nhãn.');
        }
        resetForm();
      } else {
        const payload: CreateTagPayload = {
          name: trimmed,
          color: formColor,
          groupId: formGroupId,
          description: formDescription.trim() || null,
          channelIds: finalChannelIds,
        };
        await TagService.createTag(payload);
        invalidateTagCache();
        toast.success('Đã tạo nhãn mới.');
        resetForm();
        await loadData(true);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Không thể lưu nhãn.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ── Tag actions ─────────────────────────────────────────────────────
  const handleArchive = (tag: Tag) => setConfirmAction({ kind: 'archive', tag });
  const handleRestore = (tag: Tag) => setConfirmAction({ kind: 'restore', tag });
  const handleHardDelete = (tag: Tag) =>
    setConfirmAction({ kind: 'hardDelete', tag });
  const handleSeed = () => setConfirmAction({ kind: 'seed' });

  const performConfirm = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    try {
      switch (confirmAction.kind) {
        case 'archive': {
          await TagService.archiveTag(confirmAction.tag.id);
          invalidateTagCache();
          toast.success(`Đã lưu trữ "${confirmAction.tag.name}".`);
          await loadData(true);
          break;
        }
        case 'restore': {
          await TagService.restoreTag(confirmAction.tag.id);
          invalidateTagCache();
          toast.success(`Đã khôi phục "${confirmAction.tag.name}".`);
          await loadData(true);
          break;
        }
        case 'hardDelete': {
          await TagService.deleteTag(confirmAction.tag.id);
          invalidateTagCache();
          setTags((prev) => prev.filter((t) => t.id !== confirmAction.tag.id));
          toast.success(`Đã xoá vĩnh viễn "${confirmAction.tag.name}".`);
          break;
        }
        case 'seed': {
          const res = await TagService.seedDefaults();
          invalidateTagCache();
          if (res.seeded > 0) {
            toast.success(`Đã thêm ${res.seeded} nhãn mặc định.`);
          } else {
            toast.success('Tất cả nhãn mặc định đã tồn tại.');
          }
          await loadData(true);
          break;
        }
        case 'deleteGroup': {
          await TagService.deleteGroup(confirmAction.group.id);
          invalidateTagCache();
          toast.success(`Đã xoá nhóm "${confirmAction.group.name}".`);
          await loadData(true);
          break;
        }
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Thao tác thất bại.',
      );
    } finally {
      setConfirmLoading(false);
      setConfirmAction(null);
    }
  };

  // ── Group handlers ──────────────────────────────────────────────────
  const handleCreateGroup = async (payload: { name: string; color: string }) => {
    try {
      await TagService.createGroup({
        ...payload,
        position: groups.length,
      });
      toast.success('Đã tạo nhóm.');
      await loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể tạo nhóm.');
      throw err;
    }
  };

  const handleRenameGroup = async (
    id: number,
    payload: { name?: string; color?: string },
  ) => {
    try {
      await TagService.updateGroup(id, payload);
      toast.success('Đã cập nhật nhóm.');
      await loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể cập nhật nhóm.');
      throw err;
    }
  };

  const handleReorderGroup = async (id: number, direction: 'up' | 'down') => {
    const sorted = [...groups].sort((a, b) => a.position - b.position);
    const idx = sorted.findIndex((g) => g.id === id);
    if (idx < 0) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    const current = sorted[idx];
    const swap = sorted[swapIdx];
    setReorderingId(id);
    try {
      // Swap positions atomically (backend handles per-call)
      await Promise.all([
        TagService.updateGroup(current.id, { position: swap.position }),
        TagService.updateGroup(swap.id, { position: current.position }),
      ]);
      await loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Không thể đổi thứ tự.');
    } finally {
      setReorderingId(null);
    }
  };

  const handleDeleteGroup = (groupId: number) => {
    const g = groups.find((x) => x.id === groupId);
    if (!g) return;
    setConfirmAction({ kind: 'deleteGroup', group: g });
  };

  // ── Confirm dialog descriptor ──────────────────────────────────────
  const confirmDescriptor = useMemo(() => {
    if (!confirmAction) return null;
    switch (confirmAction.kind) {
      case 'archive':
        return {
          variant: 'warning' as const,
          title: 'Lưu trữ nhãn?',
          description: `Nhãn "${confirmAction.tag.name}" sẽ bị ẩn khỏi danh sách gán, nhưng vẫn còn trong DB và có thể khôi phục lại bất kỳ lúc nào.`,
          confirmText: 'Lưu trữ',
        };
      case 'restore':
        return {
          variant: 'primary' as const,
          title: 'Khôi phục nhãn?',
          description: `Nhãn "${confirmAction.tag.name}" sẽ hoạt động trở lại và xuất hiện trong danh sách gán.`,
          confirmText: 'Khôi phục',
        };
      case 'hardDelete':
        return {
          variant: 'danger' as const,
          title: 'Xoá vĩnh viễn nhãn?',
          description: `Hành động này KHÔNG thể hoàn tác. Nhãn "${confirmAction.tag.name}" sẽ bị xoá khỏi hệ thống vĩnh viễn (kể cả lịch sử gán).`,
          confirmText: 'Xoá vĩnh viễn',
        };
      case 'seed':
        return {
          variant: 'primary' as const,
          title: 'Seed 7 nhãn mặc định?',
          description: `Sẽ thêm các nhãn: ${SEED_TAG_NAMES.join(', ')}. Thao tác idempotent — nhãn đã có sẽ được bỏ qua.`,
          confirmText: 'Seed ngay',
        };
      case 'deleteGroup':
        return {
          variant: 'danger' as const,
          title: 'Xoá nhóm nhãn?',
          description:
            confirmAction.group.tagCount > 0
              ? `Nhóm "${confirmAction.group.name}" hiện có ${confirmAction.group.tagCount} nhãn. Các nhãn sẽ được chuyển về "Không thuộc nhóm" (không bị xoá).`
              : `Nhóm "${confirmAction.group.name}" trống. Xoá ngay?`,
          confirmText: 'Xoá nhóm',
        };
    }
  }, [confirmAction]);

  return (
    <>
      <Topbar title="Quản lý Nhãn" />

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-5 select-none bg-slate-50/50">
        {/* ============= Notice banner ============= */}
        <div className="text-[11px] sm:text-xs text-slate-500 font-medium leading-relaxed bg-blue-50/70 p-3 sm:p-3.5 rounded-2xl border border-blue-100 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TagIcon className="w-4 h-4 text-primary-500 shrink-0" />
            <span>
              <strong>Nhãn khách hàng:</strong> Phân loại khách theo nhãn (VD:
              VIP, Đã chốt, Báo giá...) — dùng để lọc nhanh trong Hộp thư &amp;
              Pipeline.
            </span>
          </div>
        </div>

        {/* ============= Action strip ============= */}
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-2.5 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {canManage ? (
              <>
                <button
                  type="button"
                  onClick={handleSeed}
                  className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 flex-1 sm:flex-none justify-center"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Seed 7 nhãn
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('groups')}
                  className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5 flex-1 sm:flex-none justify-center"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tạo nhóm
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5 flex-1 sm:flex-none justify-center disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
              />
              Làm mới
            </button>
          </div>
          <span className="text-xs text-slate-500 font-medium ml-auto sm:ml-0">
            {tags.length} nhãn · {groups.length} nhóm
          </span>
        </div>

        {/* ============= Filter bar ============= */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-3 sm:p-3.5 flex items-center gap-2.5 sm:gap-3 flex-wrap">
          {/* Search */}
          <div className="relative flex-1 min-w-[160px] sm:min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên nhãn..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-medium outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 focus:bg-white transition"
            />
          </div>

          {/* Group filter */}
          <select
            value={groupFilter ?? ''}
            onChange={(e) =>
              setGroupFilter(e.target.value ? Number(e.target.value) : null)
            }
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="">Tất cả nhóm</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          {/* Phase 3: Channel filter — chỉ hiện tag global HOẶC tag scoped cho kênh này */}
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="">Tất cả kênh</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Show archived */}
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 select-none">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
            />
            Hiện đã lưu trữ
          </label>

          {(search || groupFilter || channelFilter || showArchived) && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                setSearch('');
                setGroupFilter(null);
                setChannelFilter('');
                setShowArchived(false);
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-700 underline"
            >
              Xoá lọc
            </button>
          )}
        </div>

        {/* ============= Main grid ============= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ===== Left col — Form ===== */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Plus className="w-4 h-4 text-primary-500" />
                <span>
                  {editingTag ? `Sửa — ${editingTag.name}` : 'Tạo nhãn mới'}
                </span>
              </h4>
              {editingTag && canManage ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-400 hover:text-slate-600 font-semibold cursor-pointer flex items-center gap-1 transition"
                >
                  <X className="w-3.5 h-3.5" />
                  Huỷ sửa
                </button>
              ) : null}
            </div>

            {canManage ? (
              <form onSubmit={handleSubmitForm} className="space-y-4">
                {/* Name */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-700">
                      Tên nhãn <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400 font-normal">
                      {formName.length}/25
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={25}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="VD: VIP, Khách quen..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-medium outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 focus:bg-white transition"
                  />
                </div>

                {/* Color */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Màu
                  </label>
                  <TagColorPicker value={formColor} onChange={setFormColor} />
                </div>

                {/* Group */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Nhóm
                  </label>
                  <select
                    value={formGroupId ?? ''}
                    onChange={(e) =>
                      setFormGroupId(
                        e.target.value ? Number(e.target.value) : null,
                      )
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
                  >
                    <option value="">— Không thuộc nhóm —</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Mô tả <span className="text-slate-400 font-normal">(tuỳ chọn)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Ghi chú ngắn về nhãn..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs font-medium outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 focus:bg-white transition resize-y"
                  />
                </div>

                {/* Phase 3: Channel scope picker */}
                <div className="space-y-1.5 pt-1 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-primary-500" />
                    Phạm vi kênh
                  </label>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Chọn kênh mà nhãn được phép gán. Tick &ldquo;Tất cả kênh&rdquo; = nhãn toàn cục (dùng mọi nơi).
                  </p>

                  {/* Toggle all vs list */}
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 select-none bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
                    <input
                      type="checkbox"
                      checked={formAllChannels}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormAllChannels(checked);
                        if (checked) setFormChannelIds([]);
                      }}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                    />
                    <Globe className="w-3.5 h-3.5 text-slate-500" />
                    Tất cả kênh
                  </label>

                  {/* Channel list — disable khi AllChannels=true */}
                  <div
                    className={[
                      'rounded-lg border border-slate-200 divide-y divide-slate-100 overflow-hidden',
                      formAllChannels ? 'opacity-50 pointer-events-none' : '',
                    ].join(' ')}
                  >
                    {channels.length === 0 ? (
                      <p className="text-[11px] text-slate-400 px-3 py-2">
                        Chưa có kênh nào trong tenant.
                      </p>
                    ) : (
                      channels.map((c) => {
                        const checked = formChannelIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-50"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setFormChannelIds((prev) =>
                                    prev.includes(c.id) ? prev : [...prev, c.id],
                                  );
                                } else {
                                  setFormChannelIds((prev) =>
                                    prev.filter((x) => x !== c.id),
                                  );
                                }
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                            />
                            <span className="flex-1 truncate">{c.name}</span>
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                              {c.platform}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>

                  {!formAllChannels && (
                    <p className="text-[11px] text-slate-500 font-medium">
                      Đã chọn: <strong>{formChannelIds.length}</strong> kênh
                    </p>
                  )}
                </div>

                {/* Live preview */}
                <div className="space-y-1 pt-1 border-t border-slate-100">
                  <span className="text-[11px] font-bold text-slate-500 block">
                    Xem trước
                  </span>
                  <TagBadge
                    name={formName.trim() || 'Tên nhãn'}
                    color={formColor}
                    variant="filled"
                    size="md"
                    static
                  />
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>
                    {editingTag ? 'Cập nhật nhãn' : 'Lưu nhãn mới'}
                  </span>
                </button>
              </form>
            ) : (
              // Staff read-only notice
              <div className="bg-slate-50/60 border border-slate-200 rounded-2xl p-4 text-center space-y-2">
                <LucideTag className="w-7 h-7 mx-auto text-slate-400" />
                <p className="text-xs font-bold text-slate-700">
                  Chỉ đọc
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Bạn chỉ có quyền xem và gán nhãn trong Hộp thư & Khách hàng.
                  Liên hệ Quản lý hoặc Chủ doanh nghiệp để tạo/sửa nhãn.
                </p>
              </div>
            )}
          </div>

          {/* ===== Right col — Tabs + Content ===== */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            {/* Tab header */}
            <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap bg-slate-50/30">
              <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('tags')}
                  className={[
                    'px-3.5 py-1.5 rounded-lg text-xs font-bold transition',
                    activeTab === 'tags'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-800',
                  ].join(' ')}
                >
                  Nhãn ({tags.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('groups')}
                  className={[
                    'px-3.5 py-1.5 rounded-lg text-xs font-bold transition',
                    activeTab === 'groups'
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-800',
                  ].join(' ')}
                >
                  Nhóm ({groups.length})
                </button>
              </div>
            </div>

            {/* Tab content */}
            {activeTab === 'tags' ? (
              <TagsTable
                tags={tags}
                loading={loading}
                canManage={canManage}
                onEdit={startEdit}
                onArchive={handleArchive}
                onRestore={handleRestore}
                onHardDelete={handleHardDelete}
              />
            ) : (
              <div className="p-5">
                <TagGroupsPanel
                  groups={groups}
                  canManage={canManage}
                  submitting={reorderingId !== null}
                  onCreate={handleCreateGroup}
                  onRename={handleRenameGroup}
                  onReorder={handleReorderGroup}
                  onDelete={handleDeleteGroup}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ============= Confirm modal ============= */}
      {confirmAction && confirmDescriptor ? (
        <ConfirmModal
          isOpen
          title={confirmDescriptor.title}
          description={confirmDescriptor.description}
          variant={confirmDescriptor.variant}
          confirmText={confirmDescriptor.confirmText}
          onConfirm={performConfirm}
          onCancel={() => {
            if (!confirmLoading) setConfirmAction(null);
          }}
        />
      ) : null}
    </>
  );
}

// ── TagsTable sub-component ─────────────────────────────────────────
interface TagsTableProps {
  tags: Tag[];
  loading: boolean;
  canManage: boolean;
  onEdit: (tag: Tag) => void;
  onArchive: (tag: Tag) => void;
  onRestore: (tag: Tag) => void;
  onHardDelete: (tag: Tag) => void;
}

function TagsTable({
  tags,
  loading,
  canManage,
  onEdit,
  onArchive,
  onRestore,
  onHardDelete,
}: TagsTableProps) {
  if (loading) {
    return (
      <div className="p-8 text-center">
        <Loader2 className="w-5 h-5 animate-spin mx-auto text-slate-400" />
        <p className="text-xs font-medium text-slate-400 mt-2">
          Đang tải danh sách...
        </p>
      </div>
    );
  }

  if (tags.length === 0) {
    return (
      <div className="py-12 text-center">
        <LucideTag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
        <p className="text-xs font-bold text-slate-500">
          Chưa có nhãn nào.
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          {canManage
            ? 'Bấm "Seed 7 nhãn mặc định" để bắt đầu, hoặc tự tạo nhãn mới.'
            : 'Liên hệ Quản lý để được tạo nhãn.'}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse min-w-[700px]">
        <thead>
          <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
            <th className="py-3 px-4 w-10">#</th>
            <th className="py-3 px-4">Tên nhãn</th>
            <th className="py-3 px-4">Nhóm</th>
            <th className="py-3 px-4">Phạm vi</th>
            <th className="py-3 px-4">Sử dụng</th>
            <th className="py-3 px-4">Trạng thái</th>
            <th className="py-3 px-4 text-right pr-6">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tags.map((tag, idx) => (
            <TagRow
              key={tag.id}
              index={idx + 1}
              tag={tag}
              canManage={canManage}
              onEdit={() => onEdit(tag)}
              onArchive={() => onArchive(tag)}
              onRestore={() => onRestore(tag)}
              onHardDelete={() => onHardDelete(tag)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
