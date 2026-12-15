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
import { CustomerDetailModal } from '@/components/customers/CustomerDetailModal';
import type { TagSummary } from '@/types/tag';
import {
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
import { Label } from '@/components/ui/label';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  PageContainer,
  InfoBanner,
  SegmentedTabs,
  FilterBar,
  SearchInput,
  DataTable,
  EmptyState,
  type DataTableColumn,
} from '@/components/shared';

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

  // Selected Customer for Details Modal
  const [activeDetailCustomer, setActiveDetailCustomer] = useState<Customer | null>(null);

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
  const customerColumns: DataTableColumn<Customer>[] = [
    {
      key: 'customer',
      header: 'Khách hàng',
      className: 'min-w-[200px]',
      cell: (cust) => (
        <div className="flex items-center gap-3">
          <Avatar className={cn(!cust.avatarUrl && (cust.color || 'bg-primary'))}>
            {cust.avatarUrl && <AvatarImage src={cust.avatarUrl} alt={cust.name} />}
            <AvatarFallback className={cn('font-bold text-white', !cust.avatarUrl && (cust.color || 'bg-primary'))}>
              {cust.avatar || cust.name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-semibold text-foreground truncate normal-case">{cust.name}</span>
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
      ),
    },
    {
      key: 'source',
      header: 'Nguồn',
      cell: (cust) => {
        const sourceKey = (cust.source || cust.platform || 'zalo').toLowerCase();
        const sourceInfo = sourcePill[sourceKey] || sourcePill.zalo;
        return (
          <Badge className={cn('uppercase tracking-wide font-extrabold text-[10px]', sourceInfo.bg)}>
            {sourceInfo.label}
          </Badge>
        );
      },
    },
    {
      key: 'tags',
      header: 'Nhãn cuộc hội thoại (nhiều nhãn)',
      className: 'min-w-[220px]',
      cell: (cust) =>
        cust.tagIds && cust.tagIds.length > 0 ? (
          <div className="flex gap-1.5 flex-wrap">
            {cust.tagIds.map((tagId) => {
              const tagObj = tagMap.get(tagId);
              if (!tagObj) return null;
              return (
                <Badge
                  key={tagId}
                  variant="outline"
                  onClick={() => handleOpenDetailModal(cust)}
                  className="cursor-pointer font-semibold gap-1.5 normal-case tracking-normal"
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
                  className="cursor-pointer font-semibold gap-1.5 normal-case tracking-normal"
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
        ),
    },
    {
      key: 'account',
      header: 'Tài khoản · NV',
      className: 'min-w-[160px]',
      cell: (cust) => (
        <div className="flex flex-col">
          <span className="font-semibold text-foreground">{cust.accountName}</span>
          <span className="text-[11px] text-muted-foreground">{cust.assignedStaff}</span>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      className: 'text-muted-foreground font-mono text-[11px]',
      cell: (cust) => cust.createdAt,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'pr-6',
      cell: (cust) => (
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
      ),
    },
  ];


  return (
    <>
      <Topbar title="Quản lý khách hàng (CRM 1-on-1)" />
      <PageContainer>
        <InfoBanner icon={Users} title="Khách hàng 1-on-1">
          Hiển thị {filteredCustomers.length} / {allCustomers.length} KH (Loại trừ chat nhóm). Click thẻ Nhãn
          bên dưới để lọc nhanh, không cần tải lại trang.
        </InfoBanner>

        {/* Tag Filter Tabs (Lọc tức thì 0ms trên Client) */}
        <SegmentedTabs
          size="sm"
          showZeroCount
          aria-label="Lọc theo nhãn"
          value={selectedTagId}
          onChange={setSelectedTagId}
          items={tagPillFilters.map((tab) => ({
            value: tab.id,
            label: tab.dot ? (
              <span className="inline-flex items-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full', tab.dot)} />
                {tab.label}
              </span>
            ) : (
              tab.label
            ),
            count: countsByTag[tab.id] ?? 0,
          }))}
        />

        {/* Channel / Account Badges */}
        <SegmentedTabs
          size="sm"
          aria-label="Lọc theo tài khoản kênh"
          value={selectedChannelId}
          onChange={setSelectedChannelId}
          items={[
            { value: 'all', label: 'Tất cả TK Kênh', icon: Layers },
            ...channels.map((ch) => {
              const letter = ch.name ? ch.name.charAt(0).toUpperCase() : 'C';
              return {
                value: ch.id,
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    {ch.avatarUrl ? (
                      <img src={ch.avatarUrl} alt={ch.name} className="w-4 h-4 rounded-full object-cover shrink-0" />
                    ) : (
                      <span className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[9px] font-extrabold">
                        {letter}
                      </span>
                    )}
                    <span className="truncate max-w-[120px]">{ch.name}</span>
                  </span>
                ),
              };
            }),
          ]}
        />

        {/* Customer Groups / Audience Badges */}
        <Card className="border-border/80 shadow-none">
          <CardContent className="flex items-center gap-1.5 sm:gap-2 flex-wrap p-2.5 sm:py-1">
            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 shrink-0 mr-1">
              <Users className="w-3.5 h-3.5 text-primary" /> Nhóm đối tượng:
            </span>
            <Button
              variant={selectedGroupId === 'all' ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setSelectedGroupId('all')}
              className="rounded-full h-7 text-xs"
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
                  className="h-7 px-2.5 gap-1.5 cursor-pointer text-xs"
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
        <FilterBar>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 w-full">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Tìm theo tên hoặc số điện thoại..."
                className="flex-1 sm:w-auto md:w-auto"
              />

              <div className="flex items-center gap-2">
                {/* Tag Selector */}
                <div className="flex-1 sm:w-44">
                  <Select value={selectedTagId} onValueChange={setSelectedTagId}>
                    <SelectTrigger className="h-9 text-xs">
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
                </div>

                <Button onClick={() => loadCustomers()} className="h-9 text-xs shrink-0 cursor-pointer">
                  <Filter className="w-3.5 h-3.5" /> Tìm kiếm
                </Button>
              </div>
            </div>

            {/* Save Segment button */}
            <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
              <Badge variant="secondary" className="h-8 px-3 gap-1.5 text-xs truncate">
                <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                <span className="truncate">{activeGroupObj ? `Đang chọn: ${activeGroupObj.name} (${activeGroupObj.count})` : `Tất cả đối tượng`}</span>
              </Badge>
              <Button variant="outline" size="sm" onClick={handleOpenCreateGroupModal} className="h-8 text-xs shrink-0 cursor-pointer">
                <Save className="w-3.5 h-3.5" /> Lưu đối tượng
              </Button>
            </div>
          </div>
        </FilterBar>

        {/* Customer Data Table */}
        <DataTable
          tableClassName="min-w-[950px]"
          columns={customerColumns}
          rows={filteredCustomers}
          rowKey={(c) => c.id}
          loading={loading}
          selection={{
            selected: new Set(selectedIds),
            onChange: (next) => setSelectedIds(Array.from(next)),
          }}
          empty={<EmptyState bare icon={UserX} title="Không tìm thấy khách hàng nào." />}
          footer={
            <>
              <span>Hiển thị: <b className="text-foreground">{filteredCustomers.length}</b> / <b className="text-foreground">{allCustomers.length}</b> khách hàng</span>
              <span>Trang 1 / 1</span>
            </>
          }
        />
      </PageContainer>

      {/* Reusable Customer Detail & Notes Modal */}
      <CustomerDetailModal
        isOpen={!!activeDetailCustomer}
        onClose={() => setActiveDetailCustomer(null)}
        customer={activeDetailCustomer}
        canMerge={canMergeCustomers}
        onOpenInbox={handleOpenInbox}
        onSuccess={() => {
          loadCustomers();
        }}
      />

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
          <DialogFooter className="px-6 py-4 border-t rounded-b-xl">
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
