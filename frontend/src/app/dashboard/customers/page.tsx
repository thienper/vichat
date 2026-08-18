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
  MergeLogItem,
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
  UserX,
  Undo2,
  History,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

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
  const [mergeHistory, setMergeHistory] = useState<MergeLogItem[]>([]);
  const [undoingLogId, setUndoingLogId] = useState<string | null>(null);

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
  const refreshMergeHistory = useCallback((customerId: string) => {
    return CustomerService.getMergeHistory(customerId)
      .then((history) => setMergeHistory(history))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!activeDetailCustomer) {
      setDuplicateCandidates([]);
      setMergeHistory([]);
      return;
    }
    let cancelled = false;
    CustomerService.getDuplicateCandidates(activeDetailCustomer.id)
      .then((candidates) => {
        if (!cancelled) setDuplicateCandidates(candidates);
      })
      .catch(() => undefined);
    CustomerService.getMergeHistory(activeDetailCustomer.id)
      .then((history) => {
        if (!cancelled) setMergeHistory(history);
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
        `Gộp "${secondaryLabel}" vào khách hàng đang xem? Toàn bộ hội thoại/ghi chú/nhãn của "${secondaryLabel}" sẽ chuyển sang đây, và "${secondaryLabel}" sẽ bị xóa (mềm). Có thể "Tách ra" lại sau trong mục Lịch sử gộp.`,
      )
    ) {
      return;
    }
    setMerging(secondaryId);
    try {
      await CustomerService.mergeCustomers(activeDetailCustomer.id, secondaryId);
      toast.success('Đã gộp khách hàng thành công');
      setDuplicateCandidates((prev) => prev.filter((c) => c.id !== secondaryId));
      refreshMergeHistory(activeDetailCustomer.id);
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gộp khách hàng');
    } finally {
      setMerging(null);
    }
  };

  // P2 (Gộp khách hàng đa kênh) — "Tách ra": hoàn tác đúng 1 lần gộp cụ thể.
  const handleUndoMerge = async (log: MergeLogItem) => {
    if (!activeDetailCustomer) return;
    const secondaryLabel = log.secondaryName || 'khách hàng đã gộp';
    if (
      !window.confirm(
        `Tách "${secondaryLabel}" ra khỏi khách hàng đang xem? Hội thoại/ghi chú/nhãn đã chuyển sang đây lúc gộp sẽ trả lại cho "${secondaryLabel}".`,
      )
    ) {
      return;
    }
    setUndoingLogId(log.id);
    try {
      await CustomerService.undoMerge(log.id);
      toast.success('Đã tách khách hàng thành công');
      refreshMergeHistory(activeDetailCustomer.id);
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tách khách hàng');
    } finally {
      setUndoingLogId(null);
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
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-muted/30">
        {/* Notice Header Banner */}
        <Card className="border-border/80 shadow-none">
          <CardContent className="flex items-center gap-3 py-1">
            <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-foreground">Khách hàng 1-on-1</span>
                <span className="text-xs text-muted-foreground">
                  Hiển thị {filteredCustomers.length} / {allCustomers.length} KH (Loại trừ chat nhóm)
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Click thẻ Nhãn phía trên để lọc nhanh, không cần tải lại trang.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Tag Filter Tabs (Lọc tức thì 0ms trên Client) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {tagPillFilters.map((tab) => {
            const isSelected = selectedTagId === tab.id;
            const count = countsByTag[tab.id] ?? 0;
            return (
              <Button
                key={tab.id}
                type="button"
                variant={isSelected ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedTagId(tab.id)}
                className="rounded-full"
              >
                {tab.dot && <span className={cn('w-2 h-2 rounded-full', tab.dot)} />}
                <span>{tab.label}</span>
                <Badge
                  variant={isSelected ? 'secondary' : 'outline'}
                  className={cn('h-4.5 px-1.5', isSelected && 'bg-primary-foreground/20 text-primary-foreground border-transparent')}
                >
                  {count}
                </Badge>
              </Button>
            );
          })}
        </div>

        {/* Channel / Account Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant={selectedChannelId === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedChannelId('all')}
            className="rounded-full"
          >
            <Layers className="w-4 h-4" />
            <span>Tất cả TK Kênh</span>
          </Button>
          {channels.map((ch) => {
            const isSelected = selectedChannelId === ch.id;
            const letter = ch.name ? ch.name.charAt(0).toUpperCase() : 'C';
            return (
              <Button
                key={ch.id}
                variant={isSelected ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedChannelId(ch.id)}
                className="rounded-full"
              >
                {ch.avatarUrl ? (
                  <img src={ch.avatarUrl} alt={ch.name} className="w-5 h-5 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[10px] font-extrabold">
                    {letter}
                  </div>
                )}
                <span>{ch.name}</span>
              </Button>
            );
          })}
        </div>

        {/* Customer Groups / Audience Badges */}
        <Card className="border-border/80 shadow-none">
          <CardContent className="flex items-center gap-2 flex-wrap py-1">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 shrink-0 mr-1">
              <Users className="w-3.5 h-3.5 text-primary" /> Nhóm đối tượng:
            </span>
            <Button
              variant={selectedGroupId === 'all' ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setSelectedGroupId('all')}
              className="rounded-full"
            >
              Tất cả đối tượng
            </Button>

            {customerGroups.map((grp) => {
              const isSelected = selectedGroupId === grp.id;
              return (
                <Badge
                  key={grp.id}
                  variant={isSelected ? 'default' : 'outline'}
                  onClick={() => setSelectedGroupId(grp.id)}
                  className="h-7 px-3 gap-1.5 cursor-pointer text-xs"
                >
                  <span>{grp.name}</span>
                  <span
                    className={cn(
                      'px-1.5 rounded-full text-[10px] font-bold',
                      isSelected ? 'bg-primary-foreground/20' : 'bg-muted'
                    )}
                  >
                    {grp.count}
                  </span>
                  <button
                    onClick={(e) => handleDeleteGroup(e, grp.id)}
                    className="hover:text-destructive transition p-0.5 rounded-full cursor-pointer"
                    title="Xóa nhóm đối tượng"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              );
            })}
          </CardContent>
        </Card>

        {/* Search, Filter Bar & Tag Selector */}
        <Card className="shadow-none">
          <CardContent className="flex items-center justify-between gap-3 flex-wrap py-1">
            <div className="flex items-center gap-2 flex-1 min-w-[300px]">
              <div className="relative flex-1 max-w-[380px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc số điện thoại..."
                  className="pl-9"
                />
              </div>

              {/* Tag Selector */}
              <Select value={selectedTagId} onValueChange={setSelectedTagId}>
                <SelectTrigger>
                  <SelectValue placeholder="Tất cả nhãn" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả nhãn</SelectItem>
                  {Array.from(tagMap.values()).map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button onClick={() => loadCustomers()}>
                <Filter className="w-3.5 h-3.5" /> Tìm kiếm
              </Button>
            </div>

            {/* Save Segment button */}
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="h-7 px-3 gap-1.5">
                <Users className="w-3.5 h-3.5 text-muted-foreground" />
                {activeGroupObj ? `Đang chọn: ${activeGroupObj.name} (${activeGroupObj.count})` : `Tất cả đối tượng`}
              </Badge>
              <Button variant="outline" size="sm" onClick={handleOpenCreateGroupModal}>
                <Save className="w-3.5 h-3.5" /> Lưu đối tượng
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Customer Data Table */}
        <Card className="p-0 shadow-none">
          <div className="overflow-x-auto">
            <Table className="min-w-[950px]">
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-10 text-center">
                    <Checkbox
                      checked={selectedIds.length === filteredCustomers.length && filteredCustomers.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead className="min-w-[200px]">KHÁCH HÀNG</TableHead>
                  <TableHead>NGUỒN</TableHead>
                  <TableHead className="min-w-[220px]">NHÃN CUỘC HỘI THOẠI (NHIỀU NHÃN)</TableHead>
                  <TableHead className="min-w-[160px]">TÀI KHOẢN · NV</TableHead>
                  <TableHead>NGÀY TẠO</TableHead>
                  <TableHead className="text-right pr-6">THAO TÁC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-center"><Skeleton className="w-4 h-4 rounded mx-auto" /></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Skeleton className="w-9 h-9 rounded-full shrink-0" />
                          <div className="space-y-1.5">
                            <Skeleton className="h-3.5 w-32" />
                            <Skeleton className="h-3 w-20" />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-28 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-3.5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-3.5 w-16" /></TableCell>
                      <TableCell className="text-right pr-6"><Skeleton className="h-8 w-20 ml-auto rounded-lg" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredCustomers.length > 0 ? (
                  filteredCustomers.map((cust) => {
                    const isSelected = selectedIds.includes(cust.id);
                    const sourceKey = (cust.source || cust.platform || 'zalo').toLowerCase();
                    const sourceInfo = sourcePill[sourceKey] || sourcePill.zalo;

                    return (
                      <TableRow
                        key={cust.id}
                        className={cn(isSelected && 'bg-primary/5')}
                      >
                        {/* Checkbox */}
                        <TableCell className="text-center">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleSelectRow(cust.id)}
                          />
                        </TableCell>

                        {/* Customer Info */}
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className={cn(!cust.avatarUrl && (cust.color || 'bg-primary'))}>
                              {cust.avatarUrl && <AvatarImage src={cust.avatarUrl} alt={cust.name} />}
                              <AvatarFallback className={cn('font-bold text-white', !cust.avatarUrl && (cust.color || 'bg-primary'))}>
                                {cust.avatar || cust.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-semibold text-foreground truncate">{cust.name}</span>
                                {/* P2 (Gộp khách hàng đa kênh) — khách này là 1 định danh đã gộp từ nhiều kênh khác */}
                                {!!cust.mergedCount && cust.mergedCount > 0 && (
                                  <span
                                    className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[9px] font-bold shrink-0"
                                    title={`Đã gộp từ ${cust.mergedCount} khách hàng khác`}
                                  >
                                    <Merge className="w-2.5 h-2.5" />
                                    {cust.mergedCount}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-muted-foreground font-mono">
                                {cust.phone || 'Chưa có SĐT'}
                              </span>
                            </div>
                          </div>
                        </TableCell>

                        {/* Source */}
                        <TableCell>
                          <Badge className={cn('uppercase tracking-wide font-extrabold text-[10px]', sourceInfo.bg)}>
                            {sourceInfo.label}
                          </Badge>
                        </TableCell>

                        {/* Multiple Tags Rendering */}
                        <TableCell>
                          {cust.tagIds && cust.tagIds.length > 0 ? (
                            <div className="flex gap-1.5 flex-wrap">
                              {cust.tagIds.map((tagId) => {
                                const tagObj = tagMap.get(tagId);
                                if (!tagObj) return null;
                                return (
                                  <Badge
                                    key={tagId}
                                    variant="outline"
                                    onClick={() => handleOpenDetailModal(cust)}
                                    className="cursor-pointer font-semibold gap-1.5"
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: tagObj.color }}
                                    />
                                    <span>{tagObj.name}</span>
                                  </Badge>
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
                                  <Badge
                                    key={idx}
                                    variant="outline"
                                    onClick={() => handleOpenDetailModal(cust)}
                                    className="cursor-pointer font-semibold gap-1.5"
                                  >
                                    <span
                                      className="w-2 h-2 rounded-full shrink-0"
                                      style={{ backgroundColor: tagObj?.color || '#94a3b8' }}
                                    />
                                    <span>{name}</span>
                                  </Badge>
                                );
                              })}
                            </div>
                          ) : (
                            <button
                              onClick={() => handleOpenDetailModal(cust)}
                              className="text-muted-foreground hover:text-primary text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer"
                            >
                              + Gán nhãn
                            </button>
                          )}
                        </TableCell>

                        {/* Account / Assigned Staff */}
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-semibold text-foreground">{cust.accountName}</span>
                            <span className="text-[11px] text-muted-foreground">{cust.assignedStaff}</span>
                          </div>
                        </TableCell>

                        {/* Created Date */}
                        <TableCell className="text-muted-foreground font-mono text-[11px]">
                          {cust.createdAt}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Action 1: Mở nhắn tin */}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button size="icon" onClick={() => handleOpenInbox(cust)} aria-label="Mở nhắn tin với khách hàng">
                                  <MessageCircle className="w-4 h-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Mở nhắn tin với khách hàng</TooltipContent>
                            </Tooltip>

                            {/* Unified Action 2 & 3: Xem chi tiết & Ghi chú */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenDetailModal(cust)}
                              title="Xem chi tiết, gán nhiều nhãn & xem/thêm ghi chú"
                            >
                              <Eye className="w-3.5 h-3.5 text-muted-foreground" />
                              <span>Chi tiết</span>
                              {(cust.notesCount || 0) > 0 && (
                                <Badge className="ml-0.5 h-4.5 px-1.5 bg-amber-500 text-white">
                                  {cust.notesCount}
                                </Badge>
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7} className="py-14">
                      <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <UserX className="w-8 h-8 text-muted-foreground/60" />
                        <p className="text-sm font-medium">Không tìm thấy khách hàng nào.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-5 py-3 border-t text-xs text-muted-foreground font-medium">
            <span>Hiển thị: <b className="text-foreground">{filteredCustomers.length}</b> / <b className="text-foreground">{allCustomers.length}</b> khách hàng</span>
            <span>Trang 1 / 1</span>
          </div>
        </Card>
      </div>

      {/* Unified Customer Detail & Notes Modal */}
      <Dialog open={!!activeDetailCustomer} onOpenChange={(open) => !open && setActiveDetailCustomer(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] flex flex-col p-0 gap-0">
          {activeDetailCustomer && (
            <>
              {/* Modal Header */}
              <DialogHeader className="px-6 py-4 border-b shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <DialogTitle>{editName || 'Thông tin chi tiết khách hàng'}</DialogTitle>
                      {/* P2 (Gộp khách hàng đa kênh) — khách này là 1 định danh đã gộp từ nhiều kênh khác */}
                      {!!activeDetailCustomer.mergedCount && activeDetailCustomer.mergedCount > 0 && (
                        <span
                          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold shrink-0"
                          title={`Đã gộp từ ${activeDetailCustomer.mergedCount} khách hàng khác`}
                        >
                          <Merge className="w-3 h-3" />
                          Đã gộp {activeDetailCustomer.mergedCount}
                        </span>
                      )}
                    </div>
                    <DialogDescription>Chỉnh sửa thông tin, gán nhiều nhãn & ghi chú cho khách hàng</DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              {/* Modal Scrollable Content Body */}
              <div className="p-6 overflow-y-auto space-y-5 text-xs">
                {/* Form Row 1: Name & Phone */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Họ và tên khách hàng</Label>
                    <Input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="font-semibold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Số điện thoại liên hệ</Label>
                    <Input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Nhập số điện thoại..."
                      className="font-mono"
                    />
                  </div>
                </div>

                {/* Multiple Tags Selection */}
                <div className="space-y-2 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-amber-500" /> Nhãn cuộc hội thoại (Gán nhiều nhãn cho 1 KH):
                    </Label>
                    <span className="text-[11px] text-muted-foreground font-semibold">Đã chọn: {editTags.length} nhãn</span>
                  </div>

                  <div className="flex gap-1.5 flex-wrap bg-muted/40 p-3 rounded-lg border">
                    {filterTagsByChannel(tagMap, activeDetailCustomer?.channelId).map((tagObj) => {
                      const isSelected = editTags.includes(tagObj.id);
                      return (
                        <Button
                          key={tagObj.id}
                          type="button"
                          variant={isSelected ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => toggleEditTag(tagObj.id)}
                          className="rounded-lg"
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

                {/* Section: Customer Notes */}
                <div className="space-y-3 pt-3 border-t">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-foreground text-xs flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-amber-500" />
                      <span>Ghi chú thông tin khách hàng (Có thể thêm 1 hoặc nhiều ghi chú)</span>
                    </h4>
                    <span className="text-[11px] text-muted-foreground font-semibold">{detailNotes.length} ghi chú</span>
                  </div>

                  {/* Input Add Note */}
                  <div className="space-y-2 bg-amber-50/40 dark:bg-amber-950/20 p-3 rounded-lg border border-amber-200/70 dark:border-amber-900/50">
                    <Textarea
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      placeholder="Nhập ghi chú mới cho khách hàng (ví dụ: Đã báo giá 5TR, hẹn tư vấn lại)..."
                      className="resize-none h-18 bg-background"
                    />
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAddDetailNote}
                        disabled={addingNote || !newNoteText.trim()}
                        className="bg-amber-500 hover:bg-amber-600 text-white"
                      >
                        {addingNote ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                        Thêm ghi chú
                      </Button>
                    </div>
                  </div>

                  {/* Notes History List */}
                  <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                    {detailNotes.length === 0 ? (
                      <p className="text-center py-4 text-muted-foreground text-[11px] italic">
                        Chưa có ghi chú nào. Hãy nhập ghi chú ở trên để lưu lại thông tin.
                      </p>
                    ) : (
                      detailNotes.map((note) => (
                        <div
                          key={note.id}
                          className="p-2.5 rounded-lg border bg-card flex items-start justify-between gap-2 text-xs"
                        >
                          <div className="space-y-1 flex-1">
                            <p className="text-foreground font-medium leading-relaxed">{note.content}</p>
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                              <Clock className="w-3 h-3" />
                              <span>{new Date(note.createdAt).toLocaleString('vi-VN')}</span>
                              <span>·</span>
                              <span>Bởi: {note.createdBy}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteDetailNote(note.id)}
                            className="text-muted-foreground hover:text-destructive transition p-1 cursor-pointer"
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
                  <Alert className="border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 space-y-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <AlertDescription className="text-amber-800 dark:text-amber-300 font-semibold text-[11px]">
                      Có thể trùng với {duplicateCandidates.length} khách hàng khác (cùng SĐT)
                    </AlertDescription>
                    <div className="col-start-2 space-y-2">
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
                              className="shrink-0 bg-amber-500 hover:bg-amber-600 text-white"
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

                {/* P2 (Gộp khách hàng đa kênh) — lịch sử gộp liên quan tới khách này, cho phép "Tách ra" hoàn tác */}
                {mergeHistory.length > 0 && (
                  <div className="p-3 bg-muted/30 rounded-lg border space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                      <History className="w-3.5 h-3.5" />
                      Lịch sử gộp
                    </div>
                    <div className="space-y-1.5">
                      {mergeHistory.map((log) => {
                        const isPrimarySide = log.primaryId === activeDetailCustomer.id;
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
                              log.undone && 'opacity-60'
                            )}
                          >
                            <div className="min-w-0">
                              <p className="text-foreground truncate">{description}</p>
                              <p className="text-[10px] text-muted-foreground font-mono">
                                {new Date(log.mergedAt).toLocaleString('vi-VN')}
                                {log.undone && ' · Đã tách'}
                              </p>
                            </div>
                            {!log.undone && canMergeCustomers && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={undoingLogId === log.id}
                                onClick={() => handleUndoMerge(log)}
                                className="shrink-0 gap-1"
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

                {/* Meta Info */}
                <div className="p-3 bg-muted/40 rounded-lg border space-y-1 text-[11px] text-muted-foreground">
                  <p>Nền tảng: <b className="uppercase text-foreground">{activeDetailCustomer.source}</b></p>
                  <p>Kênh chat: <b className="text-foreground">{activeDetailCustomer.accountName}</b></p>
                  <p>Ngày khởi tạo: <b className="text-foreground">{activeDetailCustomer.createdAt}</b></p>
                </div>
              </div>

              {/* Modal Footer */}
              <DialogFooter className="px-6 py-3 border-t sm:justify-between shrink-0 mx-0 mb-0 rounded-b-xl">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenInbox(activeDetailCustomer)}
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Mở nhắn tin
                </Button>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setActiveDetailCustomer(null)}
                  >
                    Hủy
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSaveCustomerDetail}
                    disabled={updatingDetail}
                  >
                    {updatingDetail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Cập nhật thông tin
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Tạo Nhóm Đối Tượng Khách Hàng */}
      <Dialog open={showCreateGroupModal} onOpenChange={setShowCreateGroupModal}>
        <DialogContent className="sm:max-w-md p-0 gap-0">
          {/* Header */}
          <DialogHeader className="px-6 py-4 border-b">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <DialogTitle>Tạo nhóm đối tượng khách hàng</DialogTitle>
                <DialogDescription>Lưu phân nhóm để tiếp thị hoặc lọc nhanh</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {/* Form Body */}
          <div className="p-6 space-y-4 text-xs">
            <div className="space-y-1.5">
              <Label>Tên nhóm đối tượng <span className="text-destructive">*</span></Label>
              <Input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Ví dụ: Khách VIP Tháng 8, Khách Đã Báo Giá..."
                className="font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Mô tả nhóm (tùy chọn)</Label>
              <Input
                type="text"
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder="Nhập mô tả cho nhóm..."
              />
            </div>

            <div className="space-y-2 pt-2 border-t">
              <Label>Nguồn chọn thành viên nhóm:</Label>

              <RadioGroup
                value={groupSourceMode}
                onValueChange={(v) => setGroupSourceMode(v as 'filter' | 'selected')}
              >
                <Label
                  htmlFor="group-source-filter"
                  className="flex items-center gap-2.5 p-2.5 rounded-lg border hover:bg-muted/50 cursor-pointer transition font-normal"
                >
                  <RadioGroupItem value="filter" id="group-source-filter" />
                  <div>
                    <p className="font-semibold text-foreground">Lấy theo bộ lọc hiện tại</p>
                    <p className="text-[11px] text-muted-foreground">
                      Nhãn: <b>{selectedTagId !== 'all' ? selectedTagId : 'Tất cả nhãn'}</b>
                    </p>
                  </div>
                </Label>

                <Label
                  htmlFor="group-source-selected"
                  className={cn(
                    'flex items-center gap-2.5 p-2.5 rounded-lg border transition font-normal',
                    selectedIds.length > 0
                      ? 'hover:bg-muted/50 cursor-pointer'
                      : 'opacity-60 cursor-not-allowed'
                  )}
                >
                  <RadioGroupItem value="selected" id="group-source-selected" disabled={selectedIds.length === 0} />
                  <div>
                    <p className="font-semibold text-foreground">Lấy từ {selectedIds.length} khách hàng đã tích chọn</p>
                    <p className="text-[11px] text-muted-foreground">Chỉ thêm những khách hàng có checkbox đang tích chọn</p>
                  </div>
                </Label>
              </RadioGroup>
            </div>
          </div>

          {/* Footer */}
          <DialogFooter className="px-6 py-3 border-t mx-0 mb-0 rounded-b-xl">
            <Button variant="secondary" onClick={() => setShowCreateGroupModal(false)}>
              Hủy
            </Button>
            <Button
              onClick={handleSaveCustomerGroup}
              disabled={savingGroup || !groupName.trim()}
            >
              {savingGroup ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              Lưu nhóm đối tượng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
