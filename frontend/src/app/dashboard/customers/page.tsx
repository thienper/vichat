'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import {
  CustomerService,
  Customer,
  CustomerGroupItem,
  CustomerNoteItem,
} from '@/services/customer.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import { useTagCache } from '@/components/tags/useTagCache';
import TagBadge from '@/components/tags/TagBadge';
import type { TagSummary } from '@/types/tag';
import {
  Search,
  Users,
  MessageCircle,
  FileText,
  Eye,
  Filter,
  Save,
  Plus,
  Tag,
  Layers,
  X,
  Loader2,
  Trash2,
  User,
  CheckCircle2,
  Clock,
  Merge,
  AlertTriangle,
} from 'lucide-react';

const tagPillFilters: Array<{ id: string; label: string; dot: string | null }> = [
  { id: 'all', label: 'Tất cả nhãn', dot: null },
];

/**
 * Phase 3: filter tagMap theo channel scope của customer đang sửa.
 * - Cross-channel customer (channelId null/undefined) → chỉ hiện global tag.
 * - Channel-specific customer → hiện global + scoped tags match channel.
 */
function filterTagsByChannel(
  tagMap: Map<number, TagSummary>,
  channelId?: string | null,
): TagSummary[] {
  if (!channelId) {
    // Cross-channel customer: chỉ hiện global tag (channelIds rỗng)
    return Array.from(tagMap.values()).filter(
      (t) => !t.channelIds || t.channelIds.length === 0,
    );
  }
  return Array.from(tagMap.values()).filter((t) => {
    const scope = t.channelIds ?? [];
    return scope.length === 0 || scope.includes(channelId);
  });
}

const sourcePill: Record<string, { bg: string; text: string; label: string }> = {
  telegram: { bg: 'bg-sky-500 text-white', text: 'Telegram', label: 'Telegram' },
  zalo: { bg: 'bg-blue-600 text-white', text: 'Zalo', label: 'Zalo' },
  facebook: { bg: 'bg-indigo-600 text-white', text: 'Facebook', label: 'Facebook' },
  fb_official: { bg: 'bg-indigo-600 text-white', text: 'Facebook', label: 'Facebook' },
};

export default function CustomersPage() {
  const router = useRouter();

  const currentRole = (() => {
    if (typeof window === 'undefined') return '';
    try {
      const raw = localStorage.getItem('user');
      return raw ? (JSON.parse(raw)?.role || '').toLowerCase() : '';
    } catch {
      return '';
    }
  })();
  const canMergeCustomers = currentRole === 'orgadmin' || currentRole === 'manager';

  // Data state
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [customerGroups, setCustomerGroups] = useState<CustomerGroupItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [selectedChannelId, setSelectedChannelId] = useState('all');
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [selectedTagId, setSelectedTagId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Tag cache — load 1 lần dùng cho cả filter chips + render badges.
  // Phase 3: scope theo channel filter. 'all' → key '__all__'; null/undefined → '__global__'.
  const tagCacheChannelKey =
    selectedChannelId === 'all' ? undefined : (selectedChannelId || null);
  const { tagMap } = useTagCache(tagCacheChannelKey);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Combined Customer Detail & Notes Modal state
  const [activeDetailCustomer, setActiveDetailCustomer] = useState<Customer | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editTags, setEditTags] = useState<number[]>([]);
  const [detailNotes, setDetailNotes] = useState<CustomerNoteItem[]>([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [updatingDetail, setUpdatingDetail] = useState(false);
  // P2 (Gộp khách hàng đa kênh)
  const [duplicateCandidates, setDuplicateCandidates] = useState<Array<{
    id: string;
    name: string | null;
    phone: string | null;
    platform: string | null;
  }>>([]);
  const [merging, setMerging] = useState<string | null>(null);

  // Create Audience Group Modal state
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupSourceMode, setGroupSourceMode] = useState<'filter' | 'selected'>('filter');
  const [savingGroup, setSavingGroup] = useState(false);

  /**
   * Fetch connected channels
   */
  const loadChannels = useCallback(async () => {
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    }
  }, []);

  /**
   * Fetch customer groups
   */
  const loadCustomerGroups = useCallback(async () => {
    try {
      const data = await CustomerService.getCustomerGroups();
      setCustomerGroups(data);
    } catch (err) {
      console.error('Lỗi khi tải nhóm đối tượng:', err);
    }
  }, []);

  /**
   * Fetch real customers list ONCE from backend per channel/group/search query
   */
  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await CustomerService.getCustomers({
        search: searchQuery,
        channelId: selectedChannelId,
        groupId: selectedGroupId,
      });
      setAllCustomers(res.customers);
    } catch (err) {
      console.error('Lỗi khi tải danh sách khách hàng:', err);
      toast.error('Không thể tải danh sách khách hàng');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedChannelId, selectedGroupId]);

  useEffect(() => {
    loadChannels();
    loadCustomerGroups();
  }, [loadChannels, loadCustomerGroups]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // P2 (Gộp khách hàng đa kênh) — mỗi lần mở chi tiết 1 khách, gợi ý khách khác
  // trùng số điện thoại (nếu có) để Quản lý xem xét gộp.
  useEffect(() => {
    if (!activeDetailCustomer) {
      setDuplicateCandidates([]);
      return;
    }
    let cancelled = false;
    CustomerService.getDuplicateCandidates(activeDetailCustomer.id)
      .then((candidates) => {
        if (!cancelled) setDuplicateCandidates(candidates);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeDetailCustomer?.id]);

  /**
   * TỐI ƯU CỰC ĐẠI: Lọc danh sách khách hàng theo nhãn ngay trên Client (0ms latency!)
   *
   * Phase 3 fix: `c.tags` là string[] legacy (name), còn `selectedTagId` là
   * number (Tag.id). Phải dùng `c.tagIds` (number[]) thay vì `c.tags` (string[])
   * — tránh `selectedTagId` luôn === 'all' và không match được number IDs.
   */
  const filteredCustomers = useMemo(() => {
    if (selectedTagId === 'all') return allCustomers;
    const targetTagId = Number(selectedTagId);
    return allCustomers.filter(
      (c) => (c.tagIds ?? []).includes(targetTagId),
    );
  }, [allCustomers, selectedTagId]);

  /**
   * TỐI ƯU CỰC ĐẠI: Tính số lượng khách hàng theo từng nhãn trên Client trong 0ms
   */
  const countsByTag = useMemo(() => {
    const counts: Record<string | number, number> = { all: allCustomers.length };
    tagMap.forEach((t) => {
      counts[t.id] = allCustomers.filter(
        (c) => c.tagIds && c.tagIds.includes(t.id),
      ).length;
    });
    return counts;
  }, [allCustomers, tagMap]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCustomers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCustomers.map((c) => c.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  /**
   * Mở Nhắn tin tới Inbox
   */
  const handleOpenInbox = (customer: Customer) => {
    if (customer.conversationId) {
      router.push(`/dashboard/inbox?convId=${customer.conversationId}`);
    } else if (customer.remoteId) {
      router.push(`/dashboard/inbox?remoteId=${encodeURIComponent(customer.remoteId)}`);
    } else {
      router.push(`/dashboard/inbox?customerId=${customer.id}`);
    }
  };

  /**
   * Mở Modal Chi Tiết Khách Hàng (Tích hợp Ghi Chú & Nhiều Nhãn)
   */
  const handleOpenDetailModal = (customer: Customer) => {
    setActiveDetailCustomer(customer);
    setEditName(customer.name || '');
    setEditPhone(customer.phone || '');
    setEditTags(customer.tagIds || []);
    setDetailNotes(customer.notes || []);
    setNewNoteText('');
  };

  /**
   * Bật/Tắt chọn 1 nhãn (Toggle tag inclusion)
   */
  const toggleEditTag = (tagId: number) => {
    if (editTags.includes(tagId)) {
      setEditTags(editTags.filter((t) => t !== tagId));
    } else {
      setEditTags([...editTags, tagId]);
    }
  };

  /**
   * Thêm ghi chú trực tiếp trong Modal Chi Tiết Khách Hàng
   */
  const handleAddDetailNote = async () => {
    if (!activeDetailCustomer || !newNoteText.trim()) return;
    setAddingNote(true);
    try {
      const newNote = await CustomerService.addNote(activeDetailCustomer.id, newNoteText.trim());
      setDetailNotes((prev) => [newNote, ...prev]);
      setActiveDetailCustomer((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          notes: [newNote, ...(prev.notes || [])],
          notesCount: (prev.notesCount || 0) + 1,
        };
      });
      toast.success('Đã thêm ghi chú mới');
      setNewNoteText('');
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thêm ghi chú');
    } finally {
      setAddingNote(false);
    }
  };

  /**
   * Xóa ghi chú trực tiếp trong Modal Chi Tiết Khách Hàng
   */
  const handleDeleteDetailNote = async (noteId: string) => {
    if (!activeDetailCustomer) return;
    try {
      await CustomerService.deleteNote(activeDetailCustomer.id, noteId);
      setDetailNotes((prev) => prev.filter((n) => n.id !== noteId));
      setActiveDetailCustomer((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          notes: (prev.notes || []).filter((n) => n.id !== noteId),
          notesCount: Math.max(0, (prev.notesCount || 1) - 1),
        };
      });
      toast.success('Đã xóa ghi chú');
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa ghi chú');
    }
  };

  /**
   * Lưu thông tin khách hàng (Tên, SĐT, Các nhãn đã chọn)
   */
  const handleSaveCustomerDetail = async () => {
    if (!activeDetailCustomer) return;
    setUpdatingDetail(true);
    try {
      await CustomerService.updateCustomer(activeDetailCustomer.id, {
        name: editName,
        phone: editPhone,
        tags: editTags,
      });
      toast.success('Đã cập nhật thông tin khách hàng');
      setActiveDetailCustomer(null);
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể cập nhật thông tin');
    } finally {
      setUpdatingDetail(false);
    }
  };

  // P2 (Gộp khách hàng đa kênh) — gộp candidate vào khách đang xem chi tiết.
  const handleMergeCustomer = async (secondaryId: string, secondaryLabel: string) => {
    if (!activeDetailCustomer) return;
    if (
      !window.confirm(
        `Gộp "${secondaryLabel}" vào khách hàng đang xem? Toàn bộ hội thoại/ghi chú/nhãn của "${secondaryLabel}" sẽ chuyển sang đây, và "${secondaryLabel}" sẽ bị xóa (mềm). Không thể tự hoàn tác.`,
      )
    ) {
      return;
    }
    setMerging(secondaryId);
    try {
      await CustomerService.mergeCustomers(activeDetailCustomer.id, secondaryId);
      toast.success('Đã gộp khách hàng thành công');
      setDuplicateCandidates((prev) => prev.filter((c) => c.id !== secondaryId));
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gộp khách hàng');
    } finally {
      setMerging(null);
    }
  };

  /**
   * Tạo nhóm đối tượng khách hàng (Audience Group)
   */
  const handleOpenCreateGroupModal = () => {
    setShowCreateGroupModal(true);
    setGroupName('');
    setGroupDesc('');
    setGroupSourceMode(selectedIds.length > 0 ? 'selected' : 'filter');
  };

  const handleSaveCustomerGroup = async () => {
    if (!groupName.trim()) {
      toast.error('Vui lòng nhập tên nhóm đối tượng');
      return;
    }

    setSavingGroup(true);
    try {
      const payload: any = {
        name: groupName.trim(),
        description: groupDesc.trim() || undefined,
      };

      if (groupSourceMode === 'selected' && selectedIds.length > 0) {
        payload.customerIds = selectedIds;
      }

      const newGroup = await CustomerService.createCustomerGroup(payload);
      toast.success(`Đã tạo nhóm đối tượng "${newGroup.name}" gồm ${newGroup.count} khách hàng!`);
      setShowCreateGroupModal(false);
      loadCustomerGroups();
      setSelectedGroupId(newGroup.id);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tạo nhóm đối tượng');
    } finally {
      setSavingGroup(false);
    }
  };

  const handleDeleteGroup = async (e: React.MouseEvent, groupId: string) => {
    e.stopPropagation();
    try {
      await CustomerService.deleteCustomerGroup(groupId);
      toast.success('Đã xóa nhóm đối tượng');
      if (selectedGroupId === groupId) {
        setSelectedGroupId('all');
      }
      loadCustomerGroups();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa nhóm đối tượng');
    }
  };

  const activeGroupObj = customerGroups.find((g) => g.id === selectedGroupId);

  return (
    <>
      <Topbar title="Quản lý khách hàng (CRM 1-on-1)" />
      <div className="flex-1 overflow-y-auto p-5 space-y-4 select-none bg-slate-50/50">
        {/* Notice Header Banner */}
        <div className="bg-blue-50/70 border border-blue-100/90 rounded-2xl p-3.5 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-800">Khách hàng 1-on-1</span>
                <span className="text-xs text-slate-500 font-semibold">
                  Hiển thị {filteredCustomers.length} / {allCustomers.length} KH (Loại trừ chat nhóm)
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                ⚡ Tối ưu phản hồi tức thì 0ms: Click thẻ Nhãn phía trên để lọc nhanh lập tức không giật lag
              </p>
            </div>
          </div>
        </div>

        {/* Tag Filter Tabs (Lọc tức thì 0ms trên Client) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {tagPillFilters.map((tab) => {
            const isSelected = selectedTagId === tab.id;
            const count = countsByTag[tab.id] ?? 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTagId(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                {tab.dot && <span className={`w-2 h-2 rounded-full ${tab.dot}`} />}
                <span>{tab.label}</span>
                <span
                  className={`min-w-[18px] h-4.5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Channel / Account Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setSelectedChannelId('all')}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
              selectedChannelId === 'all'
                ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Tất cả TK Kênh</span>
          </button>
          {channels.map((ch) => {
            const isSelected = selectedChannelId === ch.id;
            const letter = ch.name ? ch.name.charAt(0).toUpperCase() : 'C';
            return (
              <button
                key={ch.id}
                onClick={() => setSelectedChannelId(ch.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {ch.avatarUrl ? (
                  <img src={ch.avatarUrl} alt={ch.name} className="w-5 h-5 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[10px] font-extrabold">
                    {letter}
                  </div>
                )}
                <span>{ch.name}</span>
              </button>
            );
          })}
        </div>

        {/* Customer Groups / Audience Badges */}
        <div className="flex items-center gap-2 flex-wrap bg-white/70 p-2.5 rounded-2xl border border-slate-200/80 shadow-2xs">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1 shrink-0 mr-1">
            <Users className="w-3.5 h-3.5 text-primary-500" /> Nhóm đối tượng:
          </span>
          <button
            onClick={() => setSelectedGroupId('all')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer border ${
              selectedGroupId === 'all'
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Tất cả đối tượng
          </button>

          {customerGroups.map((grp) => {
            const isSelected = selectedGroupId === grp.id;
            return (
              <div
                key={grp.id}
                onClick={() => setSelectedGroupId(grp.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer border ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                }`}
              >
                <span>{grp.name}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-blue-200/70 text-blue-800'
                  }`}
                >
                  {grp.count}
                </span>
                <button
                  onClick={(e) => handleDeleteGroup(e, grp.id)}
                  className="hover:text-red-500 transition p-0.5 rounded-full"
                  title="Xóa nhóm đối tượng"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Search, Filter Bar & Tag Selector */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-1 min-w-[300px]">
              <div className="relative flex-1 max-w-[380px]">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc số điện thoại..."
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50"
                />
              </div>

              {/* Tag Selector */}
              <div className="relative">
                <select
                  value={selectedTagId}
                  onChange={(e) => setSelectedTagId(e.target.value)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-400 cursor-pointer transition shadow-2xs"
                >
                  <option value="all">🏷️ Tất cả nhãn</option>
                  {Array.from(tagMap.values()).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => loadCustomers()}
                className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs"
              >
                <Filter className="w-3.5 h-3.5" /> Tìm kiếm
              </button>
            </div>

            {/* Save Segment button */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                {activeGroupObj ? `Đang chọn: ${activeGroupObj.name} (${activeGroupObj.count})` : `Tất cả đối tượng`}
              </span>
              <button
                onClick={handleOpenCreateGroupModal}
                className="px-3.5 py-1.5 rounded-xl border border-primary-300 text-primary-600 bg-primary-50 text-xs font-bold hover:bg-primary-500 hover:text-white transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Save className="w-3.5 h-3.5" /> Lưu đối tượng
              </button>
            </div>
          </div>
        </div>

        {/* Customer Data Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[950px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filteredCustomers.length && filteredCustomers.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 min-w-[200px]">KHÁCH HÀNG</th>
                  <th className="py-3 px-4">NGUỒN</th>
                  <th className="py-3 px-4 min-w-[220px]">NHÃN CUỘC HỘI THOẠI (NHIỀU NHÃN)</th>
                  <th className="py-3 px-4 min-w-[160px]">TÀI KHOẢN · NV</th>
                  <th className="py-3 px-4">NGÀY TẠO</th>
                  <th className="py-3 px-4 text-right pr-6">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="bg-white text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                        <span>Đang tải danh sách khách hàng...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredCustomers.length > 0 ? (
                  filteredCustomers.map((cust) => {
                    const isSelected = selectedIds.includes(cust.id);
                    const sourceKey = (cust.source || cust.platform || 'zalo').toLowerCase();
                    const sourceInfo = sourcePill[sourceKey] || sourcePill.zalo;

                    return (
                      <tr
                        key={cust.id}
                        className={`border-b border-slate-100/80 hover:bg-slate-50/80 ${
                          isSelected ? 'bg-primary-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectRow(cust.id)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                          />
                        </td>

                        {/* Customer Info */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            {cust.avatarUrl ? (
                              <img
                                src={cust.avatarUrl}
                                alt={cust.name}
                                className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                              />
                            ) : (
                              <div
                                className={`w-9 h-9 rounded-full ${
                                  cust.color || 'bg-primary-500'
                                } flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-2xs`}
                              >
                                {cust.avatar || cust.name.charAt(0)}
                              </div>
                            )}
                            <div className="flex flex-col min-w-0">
                              <span className="font-bold text-slate-800 truncate">{cust.name}</span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {cust.phone || 'Chưa có SĐT'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Source */}
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase ${sourceInfo.bg}`}
                          >
                            {sourceInfo.label}
                          </span>
                        </td>

                        {/* Multiple Tags Rendering */}
                        <td className="py-3 px-4">
                          {cust.tagIds && cust.tagIds.length > 0 ? (
                            <div className="flex gap-1.5 flex-wrap">
                              {cust.tagIds.map((tagId) => {
                                const tagObj = tagMap.get(tagId);
                                if (!tagObj) return null;
                                return (
                                  <span
                                    key={tagId}
                                    onClick={() => handleOpenDetailModal(cust)}
                                    className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs"
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: tagObj.color }}
                                    />
                                    <span>{tagObj.name}</span>
                                  </span>
                                );
                              })}
                            </div>
                          ) : cust.tags && cust.tags.length > 0 ? (
                            // Legacy fallback — khi backend chưa trả về tagIds (đang migrate)
                            <div className="flex gap-1.5 flex-wrap">
                              {cust.tags.map((name, idx) => {
                                const tagObj = Array.from(tagMap.values()).find(
                                  (t) => t.name.toLowerCase() === name.toLowerCase(),
                                );
                                return (
                                  <span
                                    key={idx}
                                    onClick={() => handleOpenDetailModal(cust)}
                                    className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs"
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: tagObj?.color || '#94a3b8' }}
                                    />
                                    <span>{name}</span>
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <button
                              onClick={() => handleOpenDetailModal(cust)}
                              className="text-slate-400 hover:text-primary-500 text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                            >
                              + Gán nhãn
                            </button>
                          )}
                        </td>

                        {/* Account / Assigned Staff */}
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700">{cust.accountName}</span>
                            <span className="text-[11px] text-slate-400">{cust.assignedStaff}</span>
                          </div>
                        </td>

                        {/* Created Date */}
                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {cust.createdAt}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Action 1: Mở nhắn tin */}
                            <button
                              onClick={() => handleOpenInbox(cust)}
                              className="w-8 h-8 rounded-lg bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 transition cursor-pointer shadow-2xs"
                              title="Mở nhắn tin với khách hàng"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>

                            {/* Unified Action 2 & 3: Xem chi tiết & Ghi chú */}
                            <button
                              onClick={() => handleOpenDetailModal(cust)}
                              className="relative px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer text-xs flex items-center gap-1 shadow-2xs"
                              title="Xem chi tiết, gán nhiều nhãn & xem/thêm ghi chú"
                            >
                              <Eye className="w-3.5 h-3.5 text-slate-500" />
                              <span>Chi tiết</span>
                              {(cust.notesCount || 0) > 0 && (
                                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                                  {cust.notesCount}
                                </span>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                      Không tìm thấy khách hàng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500 font-medium">
            <span>Hiển thị: <b>{filteredCustomers.length}</b> / <b>{allCustomers.length}</b> khách hàng</span>
            <span>Trang 1 / 1</span>
          </div>
        </div>
      </div>

      {/* Unified Customer Detail & Notes Modal */}
      {activeDetailCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-100 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold shadow-xs">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                    <span>{editName || 'Thông tin chi tiết khách hàng'}</span>
                  </h3>
                  <p className="text-xs text-slate-500">Chỉnh sửa thông tin, gán nhiều nhãn & ghi chú cho khách hàng</p>
                </div>
              </div>
              <button
                onClick={() => setActiveDetailCustomer(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Content Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* Form Row 1: Name & Phone */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Họ và tên khách hàng</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 font-semibold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Số điện thoại liên hệ</label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="Nhập số điện thoại..."
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 font-mono"
                  />
                </div>
              </div>

              {/* Multiple Tags Selection */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-amber-500" /> Nhãn cuộc hội thoại (Gán nhiều nhãn cho 1 KH):
                  </label>
                  <span className="text-[11px] text-slate-400 font-semibold">Đã chọn: {editTags.length} nhãn</span>
                </div>

                <div className="flex gap-1.5 flex-wrap bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                  {filterTagsByChannel(tagMap, activeDetailCustomer?.channelId).map((tagObj) => {
                    const isSelected = editTags.includes(tagObj.id);
                    return (
                      <button
                        key={tagObj.id}
                        type="button"
                        onClick={() => toggleEditTag(tagObj.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                          isSelected
                            ? 'bg-slate-800 text-white border-slate-800 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: tagObj.color }}
                        />
                        <span>{tagObj.name}</span>
                        {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-0.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section: Customer Notes */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-amber-500" />
                    <span>Ghi chú thông tin khách hàng (Có thể thêm 1 hoặc nhiều ghi chú)</span>
                  </h4>
                  <span className="text-[11px] text-slate-400 font-semibold">{detailNotes.length} ghi chú</span>
                </div>

                {/* Input Add Note */}
                <div className="space-y-2 bg-amber-50/40 p-3 rounded-xl border border-amber-100">
                  <textarea
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Nhập ghi chú mới cho khách hàng (ví dụ: Đã báo giá 5TR, hẹn tư vấn lại)..."
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 transition bg-white resize-none h-18"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddDetailNote}
                      disabled={addingNote || !newNoteText.trim()}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition cursor-pointer disabled:opacity-50 flex items-center gap-1 shadow-2xs"
                    >
                      {addingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      Thêm ghi chú
                    </button>
                  </div>
                </div>

                {/* Notes History List */}
                <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                  {detailNotes.length === 0 ? (
                    <p className="text-center py-4 text-slate-400 text-[11px] italic">
                      Chưa có ghi chú nào. Hãy nhập ghi chú ở trên để lưu lại thông tin.
                    </p>
                  ) : (
                    detailNotes.map((note) => (
                      <div
                        key={note.id}
                        className="p-2.5 rounded-xl border border-slate-200/90 bg-white flex items-start justify-between gap-2 text-xs shadow-2xs"
                      >
                        <div className="space-y-1 flex-1">
                          <p className="text-slate-800 font-medium leading-relaxed">{note.content}</p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{new Date(note.createdAt).toLocaleString('vi-VN')}</span>
                            <span>·</span>
                            <span>Bởi: {note.createdBy}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteDetailNote(note.id)}
                          className="text-slate-400 hover:text-red-500 transition p-1"
                          title="Xóa ghi chú này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* P2 (Gộp khách hàng đa kênh) — gợi ý khách trùng SĐT, chỉ Quản lý/Chủ DN gộp được */}
              {duplicateCandidates.length > 0 && canMergeCustomers && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Có thể trùng với {duplicateCandidates.length} khách hàng khác (cùng SĐT)
                  </div>
                  {duplicateCandidates.map((c) => {
                    const label = c.name || c.phone || c.id;
                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 bg-white rounded-lg border border-amber-100 px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">{label}</p>
                          <p className="text-[10px] text-slate-400 uppercase">{c.platform || 'Không rõ kênh'}</p>
                        </div>
                        <button
                          type="button"
                          disabled={merging === c.id}
                          onClick={() => handleMergeCustomer(c.id, label)}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          title="Gộp khách hàng này vào khách đang xem"
                        >
                          {merging === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Merge className="w-3 h-3" />}
                          Gộp
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Meta Info */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1 text-[11px] text-slate-500">
                <p>Nền tảng: <b className="uppercase text-slate-700">{activeDetailCustomer.source}</b></p>
                <p>Kênh chat: <b className="text-slate-700">{activeDetailCustomer.accountName}</b></p>
                <p>Ngày khởi tạo: <b className="text-slate-700">{activeDetailCustomer.createdAt}</b></p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => handleOpenInbox(activeDetailCustomer)}
                className="px-3.5 py-1.5 rounded-lg bg-primary-50 text-primary-600 border border-primary-200 font-bold hover:bg-primary-100 transition cursor-pointer flex items-center gap-1.5 text-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Mở nhắn tin
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDetailCustomer(null)}
                  className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold transition cursor-pointer text-xs"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleSaveCustomerDetail}
                  disabled={updatingDetail}
                  className="px-4 py-1.5 rounded-lg bg-primary-500 text-white font-bold hover:bg-primary-600 transition cursor-pointer disabled:opacity-50 text-xs flex items-center gap-1.5 shadow-xs"
                >
                  {updatingDetail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Cập nhật thông tin
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Tạo Nhóm Đối Tượng Khách Hàng */}
      {showCreateGroupModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Tạo nhóm đối tượng khách hàng</h3>
                  <p className="text-xs text-slate-500">Lưu phân nhóm để tiếp thị hoặc lọc nhanh</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateGroupModal(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tên nhóm đối tượng <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Ví dụ: Khách VIP Tháng 8, Khách Đã Báo Giá..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Mô tả nhóm (tùy chọn)</label>
                <input
                  type="text"
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  placeholder="Nhập mô tả cho nhóm..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="font-bold text-slate-700">Nguồn chọn thành viên nhóm:</label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                  <input
                    type="radio"
                    name="groupSource"
                    checked={groupSourceMode === 'filter'}
                    onChange={() => setGroupSourceMode('filter')}
                    className="text-primary-500 focus:ring-primary-400"
                  />
                  <div>
                    <p className="font-bold text-slate-800">Lấy theo bộ lọc hiện tại</p>
                    <p className="text-[11px] text-slate-500">
                      Nhãn: <b>{selectedTagId !== 'all' ? selectedTagId : 'Tất cả nhãn'}</b>
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-center gap-2 p-2.5 rounded-xl border transition ${
                    selectedIds.length > 0
                      ? 'border-slate-200 hover:bg-slate-50 cursor-pointer'
                      : 'border-slate-100 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <input
                    type="radio"
                    name="groupSource"
                    disabled={selectedIds.length === 0}
                    checked={groupSourceMode === 'selected'}
                    onChange={() => setGroupSourceMode('selected')}
                    className="text-primary-500 focus:ring-primary-400"
                  />
                  <div>
                    <p className="font-bold text-slate-800">Lấy từ {selectedIds.length} khách hàng đã tích chọn</p>
                    <p className="text-[11px] text-slate-500">Chỉ thêm những khách hàng có checkbox đang tích chọn</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setShowCreateGroupModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveCustomerGroup}
                disabled={savingGroup || !groupName.trim()}
                className="px-4 py-1.5 rounded-lg bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
              >
                {savingGroup ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Lưu nhóm đối tượng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
