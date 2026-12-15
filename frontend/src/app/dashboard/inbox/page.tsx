'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { getInboxSocket, disconnectInboxSocket } from '@/lib/socket';
import { playNotificationSound } from '@/lib/sound';
import {
  Search, CheckCheck, Pin, Image as ImageIcon, FileText, Link2,
  Paperclip, SendHorizontal, Info, Tag as TagIcon, ChevronDown, ChevronUp, ChevronRight, Check, Layers, Sparkles, Loader2,
  Volume2, VolumeX, Users, MoreHorizontal, PanelRightClose, PanelRightOpen, Download, ExternalLink, Globe, X,
  WifiOff, QrCode, Lock, Unlock, AlertTriangle, AlertCircle, Trash2, RotateCcw, Zap, ShoppingCart, Package,
  Hand, UserCheck, UserMinus, ArrowRightLeft, ArrowLeft, Clock, Smile, Reply, Merge, Bot, User, Plus, Save, CheckCircle2,
  ShoppingBag, RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { CustomerService, Customer, CustomerNoteItem } from '@/services/customer.service';
import { CustomerDetailModal } from '@/components/customers/CustomerDetailModal';
import { CreateOrderModal } from '@/components/inbox/CreateOrderModal';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import PlatformLogo from '@/components/common/PlatformLogo';
import { QuickReplyService, QuickReply } from '@/services/quick-reply.service';
import { ProductService, Product } from '@/services/product.service';
import { SlaService, SlaConfig } from '@/services/sla.service';
import { ScheduledMessageService, ScheduledMessageItem } from '@/services/scheduled-message.service';
import { ScheduledMessageModal } from '@/components/inbox/ScheduledMessageModal';
import { ScheduledMessagesBanner } from '@/components/inbox/ScheduledMessagesBanner';
import { EmojiPicker } from '@/components/inbox/EmojiPicker';
import { MessageActionBar } from '@/components/inbox/MessageActionBar';
import { ForwardMessageModal } from '@/components/inbox/ForwardMessageModal';
import { PinnedMessagesBanner } from '@/components/inbox/PinnedMessagesBanner';
import { ChatSkeletonLoader } from '@/components/inbox/ChatSkeletonLoader';
import { FileMessageBubble } from '@/components/inbox/FileMessageBubble';
import { LocationMessageBubble } from '@/components/inbox/LocationMessageBubble';
import { ContactMessageBubble } from '@/components/inbox/ContactMessageBubble';
import { StickerMessageBubble } from '@/components/inbox/StickerMessageBubble';
import { LinkMessageBubble, FormattedMessageText, isImageUrl } from '@/components/inbox/LinkMessageBubble';
import { SafeAvatarImg } from '@/components/common/SafeAvatarImg';
import { useViewportMessageTranslations } from '@/hooks/useViewportMessageTranslations';
import { MessageTranslationCard } from '@/components/inbox/MessageTranslationCard';
import {
  useTranslationComposer,
  TranslationMenuSection,
  TranslationStatusBar,
} from '@/components/inbox/TranslationComposerControls';
import {
  FrontendInboxService,
  ConversationItem,
  MessageItem,
  sortConversations,
} from '@/services/inbox.service';
import { StaffService } from '@/services/staff.service';
import { TagService } from '@/services/tag.service';
import TagBadge from '@/components/tags/TagBadge';
import { useTagCache, invalidateTagCache } from '@/components/tags/useTagCache';
import type { TagSummary } from '@/types/tag';

const quickReplyTemplates = [
  {
    shortcut: '/chao',
    title: 'Xin chào khách hàng',
    text: 'Xin chào quý khách! ViChat có thể hỗ trợ thông tin gì cho bạn ạ?',
  },
  {
    shortcut: '/camon',
    title: 'Cảm ơn quý khách',
    text: 'Cảm ơn bạn đã tin tưởng và sử dụng dịch vụ của shop! Chúc bạn một ngày tốt lành.',
  },
  {
    shortcut: '/diachi',
    title: 'Địa chỉ & Hotline',
    text: 'Địa chỉ cửa hàng: 123 Đường Lớn, Q.1, TP.HCM. Hotline tư vấn trực tiếp: 0900.123.456',
  },
];

const platformLabel: Record<string, { bg: string; text: string; label: string; color: string }> = {
  zalo: { bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300', label: 'Zalo', color: 'bg-emerald-500' },
  telegram: { bg: 'bg-sky-100 dark:bg-sky-950/60', text: 'text-sky-700 dark:text-sky-300', label: 'Telegram', color: 'bg-sky-500' },
  facebook: { bg: 'bg-indigo-100 dark:bg-indigo-950/60', text: 'text-indigo-700 dark:text-indigo-300', label: 'Facebook', color: 'bg-indigo-500' },
  fb_official: { bg: 'bg-blue-100 dark:bg-blue-950/60', text: 'text-blue-700 dark:text-blue-300', label: 'Facebook', color: 'bg-blue-500' },
};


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
 * Thay thế động các biến trong mẫu trả lời nhanh với data thực từ cuộc hội thoại:
 * - {ten}: Tên khách hàng (hoặc tên cuộc hội thoại)
 * - {phone}: Số điện thoại khách hàng
 * - {nv}: Tên nhân viên / người dùng hiện tại đang đăng nhập
 * - {ngay}: Ngày hiện tại (DD/MM/YYYY)
 * - {gio}: Giờ hiện tại (HH:mm)
 */
function processQuickReplyVariables(
  content: string,
  customer?: { name?: string | null; phone?: string | null } | null,
  convTitle?: string | null,
): string {
  if (!content) return '';

  // 1. Tên khách hàng {ten}
  let customerName = customer?.name || convTitle || '';
  if (customerName === 'Nhóm Chat' || customerName === 'Khách hàng') {
    customerName = '';
  }

  // 2. Số điện thoại khách hàng {phone}
  const customerPhone = customer?.phone || '';

  // 3. Tên nhân viên hiện tại {nv}
  let staffName = '';
  try {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('user');
      if (stored) {
        const u = JSON.parse(stored);
        staffName = u.displayName || u.name || '';
      }
    }
  } catch {
    staffName = '';
  }

  // 4. Ngày hiện tại {ngay}
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const currentDate = `${day}/${month}/${year}`;

  // 5. Giờ hiện tại {gio}
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const currentTime = `${hours}:${minutes}`;

  let result = content
    .replace(/\{ten\}/gi, customerName)
    .replace(/\{phone\}/gi, customerPhone)
    .replace(/\{nv\}/gi, staffName)
    .replace(/\{ngay\}/gi, currentDate)
    .replace(/\{gio\}/gi, currentTime);

  result = result.replace(/  +/g, ' ').trim();
  return result;
}

interface SlaDisplayState {
  level: 'breached' | 'warning' | 'safe' | null;
  label: string;
  badgeClass: string;
  sidebarBorderClass: string;
  titleClass?: string;
  tooltip: string;
}

function getSlaState(conv?: ConversationItem | null, totalConfigMinutes: number = 15): SlaDisplayState {
  if (!conv || !conv.firstResponseDueAt || conv.firstRespondedAt) {
    return { level: null, label: '', badgeClass: '', sidebarBorderClass: '', tooltip: '' };
  }

  const now = Date.now();
  const dueTime = new Date(conv.firstResponseDueAt).getTime();
  const diffMs = dueTime - now;
  const totalDurationMs = Math.max(1, totalConfigMinutes) * 60 * 1000;

  // 1. 🔴 Báo động đỏ — Quá hạn (> 100% thời gian SLA)
  if (conv.slaEscalatedAt || diffMs <= 0) {
    const overdueMins = Math.max(1, Math.floor(Math.abs(diffMs) / 60000));
    const formatted = overdueMins < 60 ? `${overdueMins}p` : `${Math.floor(overdueMins / 60)}h${overdueMins % 60}p`;
    return {
      level: 'breached',
      label: `Quá hạn ${formatted}`,
      badgeClass: 'bg-rose-500 text-white animate-pulse shadow-2xs font-bold',
      sidebarBorderClass: 'border-l-rose-500 bg-rose-50/50 dark:bg-rose-950/30 hover:bg-rose-100/60 dark:hover:bg-rose-900/40',
      titleClass: 'text-rose-700 dark:text-rose-300 font-bold',
      tooltip: `Đã quá hạn SLA ${formatted}! Cần phản hồi khách ngay.`,
    };
  }

  const remainingMins = Math.max(1, Math.ceil(diffMs / 60000));
  const formatted = remainingMins < 60 ? `${remainingMins}p` : `${Math.floor(remainingMins / 60)}h${remainingMins % 60}p`;

  // 2. 🟡 Khung cảnh báo vàng — Đã trôi qua >= 50% thời gian SLA (còn <= 50% thời hạn đã cài đặt)
  if (diffMs <= totalDurationMs * 0.5) {
    return {
      level: 'warning',
      label: `Còn ${formatted}`,
      badgeClass: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-bold shadow-2xs',
      sidebarBorderClass: 'border-l-amber-500 bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-100/50 dark:hover:bg-amber-900/30',
      titleClass: 'text-amber-800 dark:text-amber-200 font-semibold',
      tooltip: `Sắp hết hạn SLA! Còn ${formatted} (đã qua 50% thời gian) để phản hồi khách.`,
    };
  }

  // 3. 🟢 Khung an toàn — Xanh lá (còn > 50% thời hạn SLA đã cài đặt)
  return {
    level: 'safe',
    label: `Còn ${formatted}`,
    badgeClass: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold shadow-2xs',
    sidebarBorderClass: 'border-l-emerald-500/80 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20',
    titleClass: 'text-slate-800 dark:text-slate-100',
    tooltip: `Đang trong khung an toàn SLA. Còn ${formatted}.`,
  };
}

export default function InboxPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramConvId = searchParams?.get('convId') || searchParams?.get('conversationId') || searchParams?.get('id') || null;
  const paramCustomerId = searchParams?.get('customerId') || null;
  const paramRemoteId = searchParams?.get('remoteId') || null;

  const paramConvIdRef = useRef(paramConvId);
  paramConvIdRef.current = paramConvId;
  const paramCustomerIdRef = useRef(paramCustomerId);
  paramCustomerIdRef.current = paramCustomerId;
  const paramRemoteIdRef = useRef(paramRemoteId);
  paramRemoteIdRef.current = paramRemoteId;

  // Track param đã được xử lý từ URL để không bị loop khóa hội thoại khi user click chọn hội thoại khác
  const handledExternalParamRef = useRef<string | null>(null);

  // Current user — dùng để ẩn/hiện nút "Nhận xử lý" theo role.
  // Mọi role trong tenant (staff/manager/orgadmin) đều được tự pick hội thoại
  // chưa có người giữ — phục vụ doanh nghiệp chỉ có 1 admin/manager.
  // OrgAdmin/Manager vẫn có thêm modal "Phân công" để chuyển cho người khác.
  const currentUser = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);
  const currentRole = (currentUser?.role || '').toLowerCase();
  const canSelfClaim = Boolean(currentUser);
  // Có thể reassign (chuyển) conversation nếu:
  //   - OrgAdmin/Manager: luôn OK
  //   - Staff: chỉ khi conv đang được gán cho mình
  const canReassign = (conv: ConversationItem) => {
    if (currentRole === 'orgadmin' || currentRole === 'manager') return true;
    if (conv.assignee?.id === currentUser?.id) return true;
    return false;
  };
  // BR-04: thu hồi / xóa tin nhắn chỉ OrgAdmin/Manager (BE đã chặn).
  const canDeleteMessage = currentRole === 'orgadmin' || currentRole === 'manager';

  // SLA Config State — tải cấu hình SLA của tenant để tính chính xác mốc 50% cảnh báo vàng
  const [slaConfig, setSlaConfig] = useState<SlaConfig | null>(null);
  const slaMinutes = slaConfig?.firstResponseMinutes || 15;

  useEffect(() => {
    SlaService.getConfig()
      .then(setSlaConfig)
      .catch(() => undefined);
  }, []);

  // Timer tick định kỳ 30 giây để đếm ngược số phút SLA realtime
  const [, setSlaTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSlaTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  // Accounts / Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);

  // Tag cache — load 1 lần, dùng cho toàn page (filter chips, badges, submenu, ...).
  // Production schema: tag.id là number (Tag.id), không còn là code string cũ.
  // Phase 3: scope theo account filter. selectedAccountId='all' → key '__all__' (admin view);
  // channel id → chỉ cache global + scoped tới channel đó.
  const tagCacheChannelKey =
    selectedAccountId !== 'all' ? selectedAccountId : undefined;
  const { tagMap, refresh: refreshTags } = useTagCache(tagCacheChannelKey);

  // Conversations State
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const conversationsRef = useRef<ConversationItem[]>([]);
  conversationsRef.current = conversations;
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  // Staff mặc định vào tab "Của tôi" — tránh fetch/hiện lẫn lộn cả hội thoại
  // chưa ai nhận (rối); muốn pick việc mới thì qua tab "Chưa ai nhận" riêng.
  // OrgAdmin/Manager vẫn mặc định "Tất cả" vì họ cần giám sát toàn bộ.
  const [activeTab, setActiveTab] = useState(currentRole === 'staff' ? 'mine' : 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  // Hội thoại vừa được giao đến mình trong phiên đang mở (người chuyển tay hoặc
  // P1: hệ thống tự động phân công) — đánh dấu NGAY trên list item (badge cố
  // định, không tự mất như toast) cho tới khi mở hội thoại đó ra.
  const [newlyAssignedMap, setNewlyAssignedMap] = useState<Map<string, { reason: string | null; isSystem: boolean }>>(new Map());

  // Messages State
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<{
    conversationId: string;
    suggestion: string;
    productCards?: any[];
    isHandover?: boolean;
    handoverReason?: string;
    provider?: string;
    model?: string;
  } | null>(null);
  const [handoverAlerts, setHandoverAlerts] = useState<
    Record<string, { reason: string; customerName: string; createdAt: string }>
  >({});
  const [typingMap, setTypingMap] = useState<Record<string, { isTyping: boolean; sender?: string }>>({});

  // Multi-language translation state
  const [sendMode, setSendMode] = useState<'original' | 'translated'>('original');

  // UI Sidebar & Accordion State
  const [showRightSidebar, setShowRightSidebar] = useState(false);

  // Chỉ tự động mở right sidebar thông tin hội thoại trên Desktop rộng (>= 1280px)
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1280) {
      setShowRightSidebar(true);
    }
  }, []);
  const [openImages, setOpenImages] = useState(true);
  const [openFiles, setOpenFiles] = useState(true);
  const [openLinks, setOpenLinks] = useState(true);
  const [showAllImages, setShowAllImages] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [convHistory, setConvHistory] = useState<Array<{
    id: string;
    action: string;
    fromUserId: string | null;
    fromUserName?: string | null;
    toUserId: string | null;
    toUserName?: string | null;
    actorId: string;
    actorName?: string | null;
    reason: string | null;
    createdAt: string;
  }>>([]);
  const [openHistoryAccordion, setOpenHistoryAccordion] = useState(true);

  // Trash & Soft Delete State
  const [showTrashModal, setShowTrashModal] = useState(false);
  const [trashItems, setTrashItems] = useState<ConversationItem[]>([]);
  const [loadingTrash, setLoadingTrash] = useState(false);
  const [confirmHardDeleteConvId, setConfirmHardDeleteConvId] = useState<string | null>(null);

  // Tags Popup & Action Menu State
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [actionMenuConvId, setActionMenuConvId] = useState<string | null>(null);
  const [showTagSubmenu, setShowTagSubmenu] = useState(false);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);

  // Quick Replies State
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);

  // Scheduled Messages State
  const [scheduledModalOpen, setScheduledModalOpen] = useState(false);
  const [editingScheduledMessage, setEditingScheduledMessage] = useState<ScheduledMessageItem | null>(null);
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessageItem[]>([]);

  // Message Actions State
  const [forwardModalOpen, setForwardModalOpen] = useState(false);
  const [forwardingMessage, setForwardingMessage] = useState<MessageItem | null>(null);
  const [replyToMessage, setReplyToMessage] = useState<MessageItem | null>(null);

  // Quick Customer Detail & Notes Modal State (cho chat đơn 1:1)
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);

  // Modal Tạo Đơn Hàng thủ công từ inbox
  const [isCreateOrderModalOpen, setIsCreateOrderModalOpen] = useState(false);

  // Pagination State (20 tin nhắn gần nhất + load more khi scroll lên đỉnh)
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Scroll to bottom & Viewport tracking state
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [newMessagesBelow, setNewMessagesBelow] = useState(0);
  const isNearBottomRef = useRef(true);
  const isPrependLoadingRef = useRef(false);

  // Web Client-Side In-Memory Cache (convId -> { messages, hasMore }) cho phản hồi 0ms khi chuyển chat
  const messagesCacheRef = useRef<Map<string, { messages: MessageItem[]; hasMore: boolean }>>(new Map());
  const activeConvIdRef = useRef<string | null>(null);

  // Filter pinned messages in current conversation
  const pinnedMessages = useMemo(
    () => (Array.isArray(messages) ? messages.filter((m) => m && m.isPinned && !m.isRevoked) : []),
    [messages],
  );

  // Cuộn xuống dưới cùng của khung chat
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    isNearBottomRef.current = true;
    setShowScrollBottom(false);
    setNewMessagesBelow(0);
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior,
      });
    } else if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
  }, []);

  // Xử lý chọn hội thoại lập tức (0ms cached swap hoặc reset tin nhắn cũ & bật Skeleton Loader ngay lập tức)
  const handleSelectConv = useCallback((convId: string) => {
    if (activeConvIdRef.current === convId) return;

    activeConvIdRef.current = convId;
    setSelectedConvId(convId);
    FrontendInboxService.markAsRead(convId).catch(() => {});

    // Cập nhật URL đồng bộ với conversationId đang chọn mà không gây reload trang (0ms, hoàn toàn không chớp nháy)
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('conversationId', convId);
        url.searchParams.delete('convId');
        url.searchParams.delete('id');
        url.searchParams.delete('customerId');
        url.searchParams.delete('remoteId');
        window.history.replaceState(null, '', url.pathname + url.search);
      } catch { }
    }

    // Trên màn hình nhỏ (< 1280px), không tự mở sidebar thông tin khi chọn hội thoại
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      setShowRightSidebar(false);
    }

    const cached = messagesCacheRef.current.get(convId);
    if (cached) {
      setMessages(cached.messages);
      setHasMoreMessages(cached.hasMore);
      setLoadingMessages(false);
    } else {
      // Đặt tin nhắn = [] NGAY LẬP TỨC để xóa tin nhắn của cuộc hội thoại cũ (Khắc phục triệt để lỗi hiện tin cũ 1s)
      setMessages([]);
      setHasMoreMessages(false);
      setLoadingMessages(true);
    }

    setShowScrollBottom(false);
    setNewMessagesBelow(0);
    isNearBottomRef.current = true;
    isPrependLoadingRef.current = false;

    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c)),
    );
    setTimeout(() => scrollToBottom('auto'), 50);
  }, [scrollToBottom]);

  const fetchScheduledMessages = useCallback(async (convId: string) => {
    try {
      const data = await ScheduledMessageService.getByConversation(convId);
      setScheduledMessages(data);
    } catch {
      setScheduledMessages([]);
    }
  }, []);

  const handleDeleteScheduled = async (id: string) => {
    try {
      await ScheduledMessageService.delete(id);
      toast.success('Đã hủy tin nhắn hẹn giờ');
      if (selectedConvId) fetchScheduledMessages(selectedConvId);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa tin nhắn hẹn giờ');
    }
  };

  // Product Picker Modal State & Handlers
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false);
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState('');

  const handleOpenProductPicker = async () => {
    setMoreToolsOpen(false);
    setIsProductPickerOpen(true);
    setLoadingProducts(true);
    try {
      const data = await ProductService.getProducts();
      setProductsList(data);
    } catch (err) {
      console.error('Failed to fetch products for modal', err);
      toast.error('Không thể tải danh sách sản phẩm');
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleSendProduct = async (prod: Product) => {
    if (!selectedConvId) {
      toast.error('Vui lòng chọn cuộc hội thoại trước khi gửi');
      return;
    }

    setIsProductPickerOpen(false);

    const formattedPrice = prod.price > 0 ? `${prod.price.toLocaleString('vi-VN')}đ` : 'Liên hệ';
    const formattedOriginalPrice = prod.originalPrice && prod.originalPrice > 0 ? `${prod.originalPrice.toLocaleString('vi-VN')}đ` : null;

    let text = `📦 [Mã SP: ${prod.code}] ${prod.name}\n💰 Giá bán: ${formattedPrice}`;
    if (formattedOriginalPrice) {
      text += ` (Giá gốc: ${formattedOriginalPrice})`;
    }

    if (prod.unlockFeatures && prod.unlockFeatures.length > 0) {
      text += `\n🔑 Mở khoá bằng: ${prod.unlockFeatures.join(', ')}`;
    }

    if (prod.customAttributes && prod.customAttributes.length > 0) {
      prod.customAttributes.forEach((attr) => {
        if (attr.name && attr.value) {
          text += `\n• ${attr.name}: ${attr.value}`;
        }
      });
    }

    const mainImage = (prod.imageUrls && prod.imageUrls.length > 0) ? prod.imageUrls[0] : prod.imageUrl;
    const toastId = toast.loading(`Đang gửi sản phẩm "${prod.name}"...`);

    try {
      await FrontendInboxService.sendMessage(selectedConvId, text, mainImage || undefined);
      toast.success(`Đã gửi thông tin sản phẩm "${prod.name}"!`, { id: toastId });
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gửi sản phẩm', { id: toastId });
    }
  };

  const [loadingAiSuggestion, setLoadingAiSuggestion] = useState(false);

  const handleRequestAiSuggestion = async () => {
    if (!selectedConvId) {
      toast.error('Vui lòng chọn một cuộc hội thoại');
      return;
    }
    setMoreToolsOpen(false);
    setLoadingAiSuggestion(true);
    const toastId = toast.loading('Trợ lý AI đang phân tích và soạn câu trả lời...');
    try {
      const res = await FrontendInboxService.generateAiSuggestion(selectedConvId);
      if (res && res.suggestion) {
        setAiSuggestion(res);
        toast.success(`Đã nhận gợi ý từ AI (${res.model || res.provider || 'AI'})!`, { id: toastId });
      } else {
        toast.error('AI không thể tạo câu trả lời cho ngữ cảnh này', { id: toastId });
      }
    } catch (err: any) {
      console.error('AI suggest error:', err);
      toast.error('Lỗi khi gọi AI: ' + (err?.message || 'Không thể tạo gợi ý lúc này'), { id: toastId });
    } finally {
      setLoadingAiSuggestion(false);
    }
  };

  // Self-claim state — conversation đang được nhân viên pick.
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const handleSelfClaim = useCallback(async (convId: string) => {
    setClaimingId(convId);
    try {
      await FrontendInboxService.selfClaimConversation(convId);
      toast.success('Đã nhận xử lý hội thoại');
      await loadConversations(true);
    } catch (err) {
      toast.error((err as Error).message || 'Không thể nhận hội thoại');
    } finally {
      setClaimingId(null);
    }
  }, []);

  // Reassign state — conversation đang được mở modal chuyển cho người khác.
  const [reassignConv, setReassignConv] = useState<ConversationItem | null>(null);
  const handleReassign = useCallback(async (convId: string, assigneeUserId: string | null, reason?: string) => {
    try {
      await FrontendInboxService.assignConversation(convId, assigneeUserId, reason);
      if (assigneeUserId === null) {
        toast.success('Đã bỏ gán hội thoại');
      } else {
        toast.success('Đã chuyển hội thoại');
      }
      setReassignConv(null);
      await loadConversations(true);
    } catch (err) {
      toast.error((err as Error).message || 'Không thể chuyển hội thoại');
    }
  }, []);

  // Refs
  const accountRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const moreToolsRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const sendingRef = useRef(false);

  // Xác định xem hội thoại đang chọn có phải là khách hàng ngoại quốc đã xác định hay không
  const currentSelectedConv = conversations.find((c) => c.id === selectedConvId);
  const currentCustomerLang = (
    currentSelectedConv?.customer?.preferredLanguage ||
    (currentSelectedConv?.customer?.languageSource !== 'UNKNOWN'
      ? currentSelectedConv?.customer?.autoDetectedLanguage
      : null)
  )?.toUpperCase();
  const isForeignCustomer = Boolean(currentCustomerLang && currentCustomerLang !== 'VI');

  // Viewport-based lazy message translation
  // CHỈ DỊCH khi khách hàng đã xác định được ngôn ngữ VÀ không phải tiếng Việt (VI)
  const { triggerManualRetry } = useViewportMessageTranslations({
    conversationId: selectedConvId,
    messages,
    containerRef: messagesContainerRef,
    targetLanguage: 'VI',
    enabled: Boolean(selectedConvId && isForeignCustomer),
  });

  // Tải danh sách kênh chat đã kết nối
  const loadChannels = useCallback(async () => {
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    }
  }, []);

  // Tải danh sách cuộc hội thoại
  const loadConversations = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoadingConvs(true);
    try {
      const data = await FrontendInboxService.getConversations(
        selectedAccountId,
        'all',
        searchQuery,
        activeTab,
      );
      const sanitizedData = sortConversations(
        data.map((c) =>
          c.id === activeConvIdRef.current ? { ...c, unreadCount: 0 } : c,
        ),
      );
      setConversations(sanitizedData);

      // Tự chọn hội thoại phù hợp từ URL query params (convId / remoteId / customerId) hoặc hội thoại đầu tiên trên Desktop
      setSelectedConvId((prev) => {
        // Nếu user đã có hội thoại đang chọn và vẫn tồn tại trong danh sách, giữ nguyên không bị ép về param cũ
        if (prev && sanitizedData.some((c) => c.id === prev)) {
          return prev;
        }

        let matched: ConversationItem | undefined;
        const currentParamConvId = paramConvIdRef.current;
        const currentParamRemoteId = paramRemoteIdRef.current;
        const currentParamCustomerId = paramCustomerIdRef.current;

        if (currentParamConvId) {
          matched = sanitizedData.find((c) => c.id === currentParamConvId);
        }
        if (!matched && currentParamRemoteId) {
          matched = sanitizedData.find((c) => c.remoteId === currentParamRemoteId);
        }
        if (!matched && currentParamCustomerId) {
          matched = sanitizedData.find((c) => c.customerId === currentParamCustomerId || c.customer?.id === currentParamCustomerId);
        }

        const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
        // Trên Mobile (<768px), không tự động chọn data[0] nếu không có URL param, để user thấy danh sách trước
        const target = matched ? matched.id : (!isMobile && sanitizedData.length > 0 ? sanitizedData[0].id : prev);
        if (target && target !== prev) {
          activeConvIdRef.current = target;
          handledExternalParamRef.current = currentParamConvId || currentParamCustomerId || currentParamRemoteId || target;
          FrontendInboxService.markAsRead(target).catch(() => {});
          const cached = messagesCacheRef.current.get(target);
          if (cached) {
            setMessages(cached.messages);
            setHasMoreMessages(cached.hasMore);
            setLoadingMessages(false);
          } else {
            setMessages([]);
            setHasMoreMessages(false);
            setLoadingMessages(true);
          }
        }
        return target;
      });
    } catch (err) {
      console.error('Lỗi khi tải cuộc hội thoại:', err);
    } finally {
      if (!isSilent) setLoadingConvs(false);
    }
  }, [selectedAccountId, activeTab, searchQuery]);

  // Tải 20 tin nhắn mới nhất khi chọn hội thoại (Ưu tiên Cache Web 0ms -> Fetch ngầm nâng cấp)
  const loadMessages = useCallback(async (convId: string, isSilent = false) => {
    activeConvIdRef.current = convId;
    FrontendInboxService.markAsRead(convId).catch(() => {});
    const cached = messagesCacheRef.current.get(convId);
    if (cached) {
      setMessages(cached.messages);
      setHasMoreMessages(cached.hasMore);
      if (!isSilent) setLoadingMessages(false);
      // Fetch fresh data in background silently
      FrontendInboxService.getMessages(convId, 20).then((res) => {
        if (activeConvIdRef.current === convId) {
          messagesCacheRef.current.set(convId, res);
          setMessages(res.messages);
          setHasMoreMessages(res.hasMore);
        }
      }).catch(() => { });
      return;
    }

    if (!isSilent) setLoadingMessages(true);
    try {
      const res = await FrontendInboxService.getMessages(convId, 20);
      if (activeConvIdRef.current === convId) {
        const safeMsgs = Array.isArray(res?.messages) ? res.messages : [];
        messagesCacheRef.current.set(convId, { messages: safeMsgs, hasMore: !!res?.hasMore });
        setMessages(safeMsgs);
        setHasMoreMessages(!!res?.hasMore);
      }
    } catch (err) {
      console.error('Lỗi khi tải tin nhắn:', err);
      if (activeConvIdRef.current === convId) {
        setMessages([]);
      }
    } finally {
      if (!isSilent && activeConvIdRef.current === convId) {
        setLoadingMessages(false);
      }
    }
  }, []);

  // Tải thêm tin nhắn cũ hơn khi cuộn lên đỉnh
  const loadMoreMessages = useCallback(async () => {
    if (!selectedConvId || loadingMore || !hasMoreMessages || !Array.isArray(messages) || messages.length === 0) return;
    const container = messagesContainerRef.current;
    if (!container) return;

    setLoadingMore(true);
    isPrependLoadingRef.current = true;

    const oldestMsgId = messages[0].id;
    const previousScrollHeight = container.scrollHeight;
    const previousScrollTop = container.scrollTop;

    try {
      const res = await FrontendInboxService.getMessages(selectedConvId, 20, oldestMsgId);
      if (res.messages && res.messages.length > 0) {
        setMessages((prev) => {
          const newArr = [...res.messages, ...prev];
          if (selectedConvId) {
            messagesCacheRef.current.set(selectedConvId, { messages: newArr, hasMore: res.hasMore });
          }
          return newArr;
        });
        setHasMoreMessages(res.hasMore);

        // Giữ nguyên chính xác vị trí cuộn, không bị nhảy xuống đáy
        requestAnimationFrame(() => {
          if (container) {
            const heightDiff = container.scrollHeight - previousScrollHeight;
            container.scrollTop = previousScrollTop + heightDiff;
          }
        });
        setTimeout(() => {
          if (container) {
            const heightDiff = container.scrollHeight - previousScrollHeight;
            if (container.scrollTop < previousScrollTop + heightDiff - 50) {
              container.scrollTop = previousScrollTop + heightDiff;
            }
          }
          isPrependLoadingRef.current = false;
        }, 300);
      } else {
        setHasMoreMessages(false);
        isPrependLoadingRef.current = false;
      }
    } catch (err) {
      console.error('Lỗi khi tải thêm tin nhắn cũ:', err);
      isPrependLoadingRef.current = false;
    } finally {
      setLoadingMore(false);
    }
  }, [selectedConvId, loadingMore, hasMoreMessages, messages]);

  // Xử lý sự kiện cuộn tin nhắn & hiển thị nút "Cuộn xuống mới nhất"
  const handleMessagesScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      const distanceFromBottom = target.scrollHeight - target.scrollTop - target.clientHeight;
      const isNear = distanceFromBottom <= 120;
      isNearBottomRef.current = isNear;

      if (isNear) {
        setShowScrollBottom(false);
        setNewMessagesBelow(0);
      } else {
        setShowScrollBottom(true);
      }

      // Cuộn lên gần đỉnh (<= 80px) để tải thêm tin nhắn cũ hơn
      if (target.scrollTop <= 80 && hasMoreMessages && !loadingMore && !isPrependLoadingRef.current) {
        loadMoreMessages();
      }
    },
    [hasMoreMessages, loadingMore, loadMoreMessages],
  );

  // Tải danh sách trả lời nhanh thực từ DB
  const loadQuickReplies = useCallback(async () => {
    try {
      const data = await QuickReplyService.getQuickReplies();
      setQuickReplies(data);
    } catch (err) {
      console.error('Lỗi khi tải trả lời nhanh:', err);
    }
  }, []);

  useEffect(() => {
    loadChannels();
    loadQuickReplies();
  }, [loadChannels, loadQuickReplies]);

  useEffect(() => {
    loadConversations(false);
  }, [loadConversations]);

  // Tự động mở đúng hội thoại khi URL có query params từ bên ngoài (convId / customerId / remoteId)
  useEffect(() => {
    const externalParam = paramConvId || paramCustomerId || paramRemoteId;
    if (!externalParam) return;

    // Tránh re-trigger nếu param này đã được xử lý hoặc chọn rồi
    if (handledExternalParamRef.current === externalParam) return;

    const list = conversationsRef.current;
    if (!list || list.length === 0) return;

    const matched = list.find(
      (c) =>
        (paramConvId && (c.id === paramConvId || c.customerId === paramConvId)) ||
        (paramCustomerId && (c.customerId === paramCustomerId || c.customer?.id === paramCustomerId)) ||
        (paramRemoteId && c.remoteId === paramRemoteId),
    );

    if (matched) {
      handledExternalParamRef.current = externalParam;
      if (matched.id !== activeConvIdRef.current) {
        handleSelectConv(matched.id);
      }
    }
  }, [paramConvId, paramCustomerId, paramRemoteId, handleSelectConv]);



  useEffect(() => {
    if (selectedConvId) {
      loadMessages(selectedConvId, false);
      fetchScheduledMessages(selectedConvId);
      setConversations((prev) =>
        prev.map((conv) => (conv.id === selectedConvId ? { ...conv, unreadCount: 0 } : conv)),
      );
    } else {
      setMessages([]);
      setScheduledMessages([]);
    }
  }, [selectedConvId, loadMessages, fetchScheduledMessages]);

  // Mở hội thoại ra = đã thấy → gỡ badge "Mới chuyển đến" khỏi list item, và nạp
  // lịch sử gán việc cho accordion "Lịch sử bàn giao & Ghi chú" ở panel bên phải
  // (đã thay cho banner sticky trước đây — mọi thông tin giờ nằm trong accordion đó).
  useEffect(() => {
    setAiSuggestion(null);
    if (selectedConvId) {
      setNewlyAssignedMap((prev) => {
        if (!prev.has(selectedConvId)) return prev;
        const next = new Map(prev);
        next.delete(selectedConvId);
        return next;
      });
    }
    if (!selectedConvId) {
      setConvHistory([]);
      return;
    }
    let cancelled = false;
    FrontendInboxService.getAssignmentHistory(selectedConvId)
      .then((history) => {
        if (!cancelled) setConvHistory(history);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [selectedConvId]);

  // Auto scroll xuống tin nhắn dưới cùng khi CHỌN HỘI THOẠI MỚI & TIN NHẮN ĐÃ LOAD XONG LÊN MÀN HÌNH
  const lastScrolledConvIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (selectedConvId && Array.isArray(messages) && messages.length > 0 && !loadingMessages) {
      if (lastScrolledConvIdRef.current !== selectedConvId) {
        lastScrolledConvIdRef.current = selectedConvId;
        scrollToBottom('auto');
        const timer1 = setTimeout(() => scrollToBottom('smooth'), 50);
        const timer2 = setTimeout(() => scrollToBottom('smooth'), 150);
        const timer3 = setTimeout(() => scrollToBottom('smooth'), 300);
        return () => {
          clearTimeout(timer1);
          clearTimeout(timer2);
          clearTimeout(timer3);
        };
      }
    }
  }, [selectedConvId, messages, loadingMessages, scrollToBottom]);

  // Polling fallback: chỉ cập nhật danh sách hội thoại mỗi 30s (WebSocket là kênh chính)
  // KHÔNG poll loadMessages — WebSocket push tin nhắn mới realtime
  useEffect(() => {
    const interval = setInterval(() => {
      loadConversations(true);
    }, 30000);
    return () => clearInterval(interval);
  }, [loadConversations]);

  // WebSocket realtime: nhận tin nhắn mới & cập nhật hội thoại qua Socket.IO
  useEffect(() => {
    const socket = getInboxSocket();
    let syncTimer: ReturnType<typeof setTimeout> | null = null;

    // Debounced background sync — gom nhiều event liên tiếp thành 1 API call duy nhất
    const debouncedSync = () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => loadConversations(true), 500);
    };

    const handleNewMessage = (msg: MessageItem) => {
      const isViewingActiveConv = msg.conversationId === activeConvIdRef.current;

      // Nếu tin nhắn mới gửi đến cuộc hội thoại đang mở → ngay lập tức gọi API markAsRead để reset unreadCount trên DB
      if (isViewingActiveConv && msg.direction === 'inbound') {
        FrontendInboxService.markAsRead(msg.conversationId).catch(() => {});
      }

      // Synchronize messagesCacheRef for this conversation
      const cachedConv = messagesCacheRef.current.get(msg.conversationId);
      if (cachedConv) {
        const exists = cachedConv.messages.some((m) => m.id === msg.id);
        if (!exists) {
          let updatedList = [...cachedConv.messages];
          if (msg.direction === 'outbound') {
            const tempIdx = updatedList.findIndex(
              (m) =>
                m.id.startsWith('temp-') &&
                ((msg.content && m.content === msg.content) ||
                  (msg.mediaUrl && m.mediaUrl === msg.mediaUrl))
            );
            if (tempIdx !== -1) {
              updatedList[tempIdx] = { ...msg, status: 'sent' };
            } else {
              updatedList.push(msg);
            }
          } else {
            updatedList.push(msg);
          }
          messagesCacheRef.current.set(msg.conversationId, {
            messages: updatedList,
            hasMore: cachedConv.hasMore,
          });
        }
      }

      // Nếu tin nhắn thuộc conversation đang xem → append vào messages ngay lập tức
      if (isViewingActiveConv) {
        setMessages((prev) => {
          // 1. Đã tồn tại tin nhắn trùng ID → skip
          if (prev.some((m) => m.id === msg.id)) return prev;

          // 2. Reconcile tin nhắn outbound tạm (temp-*) trùng content/media
          if (msg.direction === 'outbound') {
            const tempIndex = prev.findIndex(
              (m) =>
                m.id.startsWith('temp-') &&
                ((msg.content && m.content === msg.content) ||
                  (msg.mediaUrl && m.mediaUrl === msg.mediaUrl))
            );
            if (tempIndex !== -1) {
              const updated = [...prev];
              updated[tempIndex] = { ...msg, status: 'sent' };
              return updated;
            }
          }

          // 3. Tin nhắn mới → chèn cuối
          return [...prev, msg];
        });

        if (isNearBottomRef.current || msg.direction === 'outbound') {
          setTimeout(() => scrollToBottom('smooth'), 100);
        } else {
          setNewMessagesBelow((prev) => prev + 1);
        }
      }

      // Cập nhật conversation list IN-MEMORY lập tức
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === msg.conversationId);
        if (!exists) {
          // Hội thoại mới chưa có trong state → đồng bộ ngầm
          debouncedSync();
          return prev;
        }

        const updated = prev.map((conv) => {
          if (conv.id === msg.conversationId) {
            const isThisConvActive = conv.id === activeConvIdRef.current;
            return {
              ...conv,
              lastMessageText: msg.content || (msg.mediaUrl ? '[Hình ảnh/File]' : ''),
              lastMessageAt: msg.createdAt,
              // Gửi tin outbound đầu tiên → xóa ngay cảnh báo SLA trên UI
              firstRespondedAt: msg.direction === 'outbound' ? (conv.firstRespondedAt || msg.createdAt || new Date().toISOString()) : conv.firstRespondedAt,
              // Nếu user đang xem conversation này → không tăng unreadCount
              unreadCount: isThisConvActive
                ? 0
                : msg.direction === 'inbound'
                ? (conv.unreadCount || 0) + 1
                : conv.unreadCount,
            };
          }
          return conv;
        });

        // Phát âm thanh thông báo tin nhắn mới nếu là tin nhắn đến từ khách hàng và không bị tắt chuông
        if (msg.direction === 'inbound') {
          const targetConv = prev.find((c) => c.id === msg.conversationId);
          if (!targetConv?.isMuted) {
            playNotificationSound('message');
          }
        }

        // Sắp xếp: pinned trước, lastMessageAt mới nhất lên đầu
        return sortConversations(updated);
      });
    };

    const handleConversationUpdated = (data: {
      id: string;
      lastMessageAt?: string;
      lastMessageText?: string;
      unreadCount?: number;
      isPinned?: boolean;
      isLocked?: boolean;
      firstResponseDueAt?: string | null;
      firstRespondedAt?: string | null;
      slaEscalatedAt?: string | null;
    }) => {
      const isThisConvActive = data.id === activeConvIdRef.current;
      if (isThisConvActive && data.unreadCount && data.unreadCount > 0) {
        FrontendInboxService.markAsRead(data.id).catch(() => {});
      }

      // Patch in-memory lập tức và sắp xếp lại nếu đổi trạng thái ghim hoặc thời gian tin nhắn
      setConversations((prev) => {
        const next = prev.map((conv) => {
          if (conv.id === data.id) {
            return {
              ...conv,
              ...(data.lastMessageText !== undefined && { lastMessageText: data.lastMessageText }),
              ...(data.lastMessageAt !== undefined && { lastMessageAt: data.lastMessageAt }),
              // Nếu user đang xem conversation này → giữ unreadCount = 0
              ...(data.unreadCount !== undefined && { unreadCount: isThisConvActive ? 0 : data.unreadCount }),
              ...(data.isPinned !== undefined && { isPinned: data.isPinned }),
              // P2 (Khóa hội thoại VIP): người khác khóa/mở khóa cũng phải thấy realtime.
              ...(data.isLocked !== undefined && { isLocked: data.isLocked }),
              ...(data.firstResponseDueAt !== undefined && { firstResponseDueAt: data.firstResponseDueAt }),
              ...(data.firstRespondedAt !== undefined && { firstRespondedAt: data.firstRespondedAt }),
              ...(data.slaEscalatedAt !== undefined && { slaEscalatedAt: data.slaEscalatedAt }),
            };
          }
          return conv;
        });

        return data.isPinned !== undefined || data.lastMessageAt !== undefined
          ? sortConversations(next)
          : next;
      });
    };

    // Khi mình vừa được giao 1 hội thoại mới (bắn riêng qua room user:{userId},
    // không phải broadcast toàn tenant) → đánh dấu cố định trên list item thay
    // vì toast (toast hiện rồi mất, dễ bỏ lỡ nếu đang bận xử lý hội thoại khác).
    // Badge + lý do chỉ biến mất khi nhân viên thật sự mở hội thoại đó ra.
    // assignedBy === 'SYSTEM' khi P1 auto-assignment tự chọn (không phải người chuyển tay).
    const handleConversationAssigned = (data: { conversationId: string; assignedBy: string; assignedByRole?: string | null; reason?: string | null }) => {
      playNotificationSound('system');
      setNewlyAssignedMap((prev) => {
        const next = new Map(prev);
        next.set(data.conversationId, {
          reason: data.reason ?? null,
          isSystem: data.assignedBy === 'SYSTEM' || data.assignedByRole === 'system',
        });
        return next;
      });
      loadConversations(true);
    };

    // P1: không ai đủ điều kiện tự động nhận hội thoại mới — chỉ orgadmin/manager
    // cần biết (họ mới gán tay được), staff không cần bị làm phiền bởi cảnh báo này.
    const handleUnassignedAlert = (data: { conversationId: string; channelId?: string; reason?: string }) => {
      if (currentRole !== 'orgadmin' && currentRole !== 'manager') return;
      playNotificationSound('system');
      // P2: hội thoại đang khóa không bị tự động bỏ gán khi người giữ bị vô hiệu
      // hóa (xem staff.service.ts) — vẫn cần báo riêng vì không ai được nhắc.
      const message =
        data.reason === 'locked_holder_deactivated'
          ? 'Một hội thoại đang khóa có người giữ vừa bị vô hiệu hóa tài khoản — hội thoại vẫn giữ nguyên, cần bạn xử lý tay.'
          : data.reason === 'sla_first_response_breached'
            ? 'Một hội thoại đã quá hạn SLA phản hồi đầu tiên mà chưa ai trả lời khách.'
            : 'Có hội thoại mới chưa ai đủ điều kiện tự động nhận — vào tab "Chưa ai nhận" để gán tay.';
      toast(message, { icon: '⚠️', duration: 6000 });
      loadConversations(true);
    };

    // Khi cron gửi xong tin nhắn hẹn giờ → refresh banner để cập nhật trạng thái (xóa/ẩn mục đã gửi)
    const handleScheduledMessageSent = (data: { conversationId: string }) => {
      if (data.conversationId === activeConvIdRef.current) {
        fetchScheduledMessages(data.conversationId);
      }
    };

    // Khi tin nhắn được cập nhật (pin/revoke/react) → cập nhật in-place & sync cache
    const handleMessageUpdated = (data: { id: string; conversationId: string; isPinned?: boolean; isRevoked?: boolean; reactions?: unknown }) => {
      const cached = messagesCacheRef.current.get(data.conversationId);
      if (cached) {
        const updatedMsgs = cached.messages.map((m) =>
          m.id === data.id
            ? {
              ...m,
              ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
              ...(data.isRevoked !== undefined ? { isRevoked: data.isRevoked, content: data.isRevoked ? null : m.content, mediaUrl: data.isRevoked ? null : m.mediaUrl } : {}),
              ...(data.reactions !== undefined ? { reactions: data.reactions as MessageItem['reactions'] } : {}),
            }
            : m,
        );
        messagesCacheRef.current.set(data.conversationId, { messages: updatedMsgs, hasMore: cached.hasMore });
      }

      if (data.conversationId === activeConvIdRef.current) {
        setMessages((prev) => prev.map((m) =>
          m.id === data.id
            ? {
              ...m,
              ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
              ...(data.isRevoked !== undefined ? { isRevoked: data.isRevoked, content: data.isRevoked ? null : m.content, mediaUrl: data.isRevoked ? null : m.mediaUrl } : {}),
              ...(data.reactions !== undefined ? { reactions: data.reactions as MessageItem['reactions'] } : {}),
            }
            : m,
        ));
      }
    };

    // Khi tin nhắn bị xóa → remove khỏi list & sync cache
    const handleMessageDeleted = (data: { id: string; conversationId: string }) => {
      const cached = messagesCacheRef.current.get(data.conversationId);
      if (cached) {
        const updatedMsgs = cached.messages.filter((m) => m.id !== data.id);
        messagesCacheRef.current.set(data.conversationId, { messages: updatedMsgs, hasMore: cached.hasMore });
      }

      if (data.conversationId === activeConvIdRef.current) {
        setMessages((prev) => prev.filter((m) => m.id !== data.id));
      }
    };

    /**
     * Phase 1.5: subscribe `message_status` event từ InboxGateway. Khi outbound
     * message đổi trạng thái (pending → sent → delivered → read, hoặc failed)
     * → patch in-place trong cả cache và state. Pattern giống `handleMessageUpdated`.
     *
     * Bỏ qua nếu status không đổi (idempotent — backend có thể emit lặp khi
     * worker retry, tránh re-render không cần thiết).
     */
    const handleMessageStatus = (data: {
      messageId: string;
      conversationId: string;
      status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
      error?: string;
    }) => {
      const cached = messagesCacheRef.current.get(data.conversationId);
      if (cached) {
        const updatedMsgs = cached.messages.map((m) =>
          m.id === data.messageId && m.status !== data.status
            ? { ...m, status: data.status, ...(data.error !== undefined ? { error: data.error } : {}) }
            : m,
        );
        messagesCacheRef.current.set(data.conversationId, { messages: updatedMsgs, hasMore: cached.hasMore });
      }

      if (data.conversationId === activeConvIdRef.current) {
        setMessages((prev) => prev.map((m) =>
          m.id === data.messageId && m.status !== data.status
            ? { ...m, status: data.status, ...(data.error !== undefined ? { error: data.error } : {}) }
            : m,
        ));
      }
    };

    const handleAiSuggestion = (data: any) => {
      if (data && data.conversationId === activeConvIdRef.current) {
        setAiSuggestion(data);
      }
    };

    const handleAiHandover = (data: {
      conversationId: string;
      customerName?: string;
      reason?: string;
      createdAt?: string;
    }) => {
      if (!data?.conversationId) return;
      setHandoverAlerts((prev) => ({
        ...prev,
        [data.conversationId]: {
          reason: data.reason || 'AI đã chuyển hội thoại sang nhân viên phụ trách xử lý.',
          customerName: data.customerName || 'Khách hàng',
          createdAt: data.createdAt || new Date().toISOString(),
        },
      }));
      setConversations((prev) =>
        prev.map((c) => (c.id === data.conversationId ? { ...c, aiEnabled: false } : c)),
      );
      if (data.conversationId === activeConvIdRef.current) {
        FrontendInboxService.getAssignmentHistory(data.conversationId)
          .then((history) => setConvHistory(history))
          .catch(() => undefined);
      }
    };

    const handleTyping = (data: { conversationId: string; isTyping: boolean; sender?: string }) => {
      if (!data?.conversationId) return;
      setTypingMap((prev) => ({
        ...prev,
        [data.conversationId]: { isTyping: data.isTyping, sender: data.sender || 'ai' },
      }));
      if (data.isTyping && data.conversationId === activeConvIdRef.current && isNearBottomRef.current) {
        scrollToBottom();
      }
    };

    const handleMessageTranslationUpdated = (data: {
      conversationId: string;
      messageId: string;
      translation: {
        id?: string;
        targetLanguage: string;
        detectedSourceLanguage?: string | null;
        translatedContent?: string | null;
        status: string;
        errorCode?: string | null;
      };
    }) => {
      if (!data?.messageId) return;

      // Cập nhật messages của cuộc trò chuyện đang xem
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.messageId
            ? {
                ...m,
                translation: {
                  ...(m.translation || {}),
                  ...data.translation,
                },
                ...(data.translation.translatedContent && m.outboundTranslationMode === 'TRANSLATED'
                  ? { content: data.translation.translatedContent, outboundTranslationStatus: 'COMPLETED' }
                  : {}),
              }
            : m,
        ),
      );

      // Đồng bộ vào cache RAM (messagesCacheRef)
      if (data.conversationId) {
        const cached = messagesCacheRef.current.get(data.conversationId);
        if (cached) {
          const updated = cached.messages.map((m) =>
            m.id === data.messageId
              ? {
                  ...m,
                  translation: {
                    ...(m.translation || {}),
                    ...data.translation,
                  },
                  ...(data.translation.translatedContent && m.outboundTranslationMode === 'TRANSLATED'
                    ? { content: data.translation.translatedContent, outboundTranslationStatus: 'COMPLETED' }
                    : {}),
                }
              : m,
          );
          messagesCacheRef.current.set(data.conversationId, {
            ...cached,
            messages: updated,
          });
        }
      }
    };

    // Xử lý cập nhật ngôn ngữ khách hàng realtime (auto-detected từ tin inbound)
    const handleCustomerLanguageUpdated = (data: {
      customerId: string;
      autoDetectedLanguage: string;
      preferredLanguage: string | null;
      languageSource: string;
      languageConfidence: number | null;
    }) => {
      setConversations((prev) =>
        prev.map((conv) =>
          conv.customer?.id === data.customerId
            ? {
                ...conv,
                customer: {
                  ...conv.customer,
                  autoDetectedLanguage: data.autoDetectedLanguage,
                  preferredLanguage: data.preferredLanguage ?? conv.customer.preferredLanguage,
                  languageSource: data.languageSource,
                },
              }
            : conv,
        ),
      );
    };

    socket.on('new_message', handleNewMessage);
    socket.on('conversation_updated', handleConversationUpdated);
    socket.on('conversation_assigned', handleConversationAssigned);
    socket.on('unassigned_alert', handleUnassignedAlert);
    socket.on('scheduled_message_sent', handleScheduledMessageSent);
    socket.on('message_updated', handleMessageUpdated);
    socket.on('message_deleted', handleMessageDeleted);
    socket.on('message_status', handleMessageStatus);
    socket.on('ai_suggestion', handleAiSuggestion);
    socket.on('ai_handover', handleAiHandover);
    socket.on('conversation_typing', handleTyping);
    socket.on('message_translation_updated', handleMessageTranslationUpdated);
    socket.on('customer_language_updated', handleCustomerLanguageUpdated);

    return () => {
      if (syncTimer) clearTimeout(syncTimer);
      socket.off('new_message', handleNewMessage);
      socket.off('conversation_updated', handleConversationUpdated);
      socket.off('conversation_assigned', handleConversationAssigned);
      socket.off('unassigned_alert', handleUnassignedAlert);
      socket.off('scheduled_message_sent', handleScheduledMessageSent);
      socket.off('message_updated', handleMessageUpdated);
      socket.off('message_deleted', handleMessageDeleted);
      socket.off('message_status', handleMessageStatus);
      socket.off('ai_suggestion', handleAiSuggestion);
      socket.off('ai_handover', handleAiHandover);
      socket.off('conversation_typing', handleTyping);
      socket.off('message_translation_updated', handleMessageTranslationUpdated);
      socket.off('customer_language_updated', handleCustomerLanguageUpdated);
    };
  }, [selectedConvId, scrollToBottom, loadConversations, fetchScheduledMessages, currentRole]);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountDropdownOpen(false);
      }
      if (tagRef.current && !tagRef.current.contains(event.target as Node)) {
        setTagDropdownOpen(false);
      }
      if (actionMenuRef.current && !actionMenuRef.current.contains(event.target as Node)) {
        setActionMenuConvId(null);
        setShowTagSubmenu(false);
      }
      if (moreToolsRef.current && !moreToolsRef.current.contains(event.target as Node)) {
        setMoreToolsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Tải danh sách thùng rác
  const loadTrashItems = async () => {
    setLoadingTrash(true);
    try {
      const items = await FrontendInboxService.getTrashItems();
      setTrashItems(items);
    } catch (err) {
      console.error('Lỗi khi tải thùng rác:', err);
    } finally {
      setLoadingTrash(false);
    }
  };

  // Xóa mềm cuộc hội thoại (Chuyển vào thùng rác)
  const handleSoftDeleteConv = async (convId: string) => {
    try {
      await FrontendInboxService.softDeleteConversation(convId);
      toast.success('Đã chuyển cuộc hội thoại vào Thùng rác');
      setActionMenuConvId(null);
      if (selectedConvId === convId) {
        setSelectedConvId(null);
        activeConvIdRef.current = null;
        handledExternalParamRef.current = null;
        if (typeof window !== 'undefined') {
          try {
            const url = new URL(window.location.href);
            url.searchParams.delete('conversationId');
            url.searchParams.delete('convId');
            url.searchParams.delete('id');
            url.searchParams.delete('customerId');
            url.searchParams.delete('remoteId');
            window.history.replaceState(null, '', url.pathname + (url.searchParams.toString() ? url.search : ''));
          } catch { }
        }
      }
      loadConversations(true);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa cuộc hội thoại');
    }
  };

  // Khôi phục cuộc hội thoại từ thùng rác
  const handleRestoreConv = async (convId: string) => {
    try {
      await FrontendInboxService.restoreConversation(convId);
      toast.success('Đã khôi phục cuộc hội thoại');
      loadTrashItems();
      loadConversations(true);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể khôi phục cuộc hội thoại');
    }
  };

  // Xóa vĩnh viễn (Xóa cứng sạch DB)
  const handleHardDeleteConv = async (convId: string) => {
    try {
      await FrontendInboxService.hardDeleteConversation(convId);
      toast.success('Đã xóa vĩnh viễn dữ liệu khỏi cơ sở dữ liệu');
      setConfirmHardDeleteConvId(null);
      loadTrashItems();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa vĩnh viễn');
    }
  };

  // Xử lý gửi tin nhắn lạc quan (Optimistic Message Sending 0ms delay)
  const handleSendMessage = async (
    mediaUrl?: string,
    retryMsgId?: string,
    overrideContentType?: string,
    overrideMetadata?: Record<string, any>,
  ) => {
    if (!selectedConvId) return;
    // Chặn double-send đồng bộ: nếu đang có request gửi → bỏ qua call thứ 2 ngay lập tức.
    // State `sending` chỉ flush sau render, không kịp chặn Enter 2 lần trong cùng 1 frame.
    // Đặt lock NGAY sau khi check để chặn cả trường hợp 2 handler chạy trong cùng microtask.
    if (sendingRef.current) return;
    sendingRef.current = true;
    let targetContent = messageInput.trim();
    let targetMediaUrl = mediaUrl;

    if (retryMsgId) {
      const existing = Array.isArray(messages) ? messages.find((m) => m.id === retryMsgId) : undefined;
      if (existing) {
        targetContent = existing.content || '';
        targetMediaUrl = existing.mediaUrl || undefined;
      }
    }

    if (!targetContent && !targetMediaUrl) {
      sendingRef.current = false;
      return;
    }

    const tempId = retryMsgId || `temp-${Date.now()}`;
    const selectedConv = conversations.find((c) => c.id === selectedConvId);
    const convChannel = channels.find((c) => c.id === selectedConv?.channelId);
    const accountAvatar = convChannel?.avatarUrl || (convChannel as any)?.avatar || (selectedAccount as any)?.avatarUrl || undefined;

    const isImg = targetMediaUrl ? /\.(jpg|jpeg|png|gif|webp)$/i.test(targetMediaUrl) : false;
    const determinedType = overrideContentType || (targetMediaUrl ? (isImg ? 'image' : 'file') : 'text');

    const tempMsg: MessageItem = {
      id: tempId,
      tenantId: selectedConv?.tenantId || '',
      conversationId: selectedConvId,
      platform: selectedConv?.platform || 'zalo',
      direction: 'outbound',
      senderName: convChannel?.name || selectedAccount?.name,
      senderAvatar: accountAvatar,
      contentType: determinedType,
      content: targetContent,
      mediaUrl: targetMediaUrl,
      metadata: overrideMetadata || (determinedType === 'file' && targetMediaUrl ? {
        fileName: targetMediaUrl.split('/').pop() || 'Tài liệu',
        fileSize: 0,
        fileExt: (targetMediaUrl.split('.').pop() || 'file').toLowerCase(),
      } : undefined),
      isAiGenerated: false,
      createdAt: new Date().toISOString(),
      status: 'sending',
      originalContent: sendMode === 'translated' ? targetContent : undefined,
      outboundTranslationMode: sendMode === 'translated' ? 'TRANSLATED' : 'ORIGINAL',
      outboundTranslationStatus: sendMode === 'translated' ? 'PENDING' : undefined,
      replyToId: replyToMessage?.id || undefined,
    };

    // Clear reply-to state after capturing it in temp message
    setReplyToMessage(null);

    // 1. Render ngay lập tức tin nhắn lên màn hình chat (0ms)
    setMessages((prev) => {
      const exists = prev.some((m) => m.id === tempId);
      if (exists) {
        return prev.map((m) => (m.id === tempId ? { ...tempMsg, status: 'sending' } : m));
      }
      return [...prev, tempMsg];
    });

    if (!retryMsgId) {
      setMessageInput('');
      setTimeout(() => messageInputRef.current?.focus(), 0);
    }

    // Đảm bảo cuộc hội thoại hiện tại giữ unreadCount = 0
    setConversations((prev) =>
      prev.map((c) => (c.id === selectedConvId ? { ...c, unreadCount: 0 } : c))
    );

    setTimeout(() => scrollToBottom('smooth'), 50);

    setSending(true);
    try {
      // 2. Gửi API bất đồng bộ ở background
      const realMsg = await FrontendInboxService.sendMessage(
        selectedConvId,
        targetContent,
        targetMediaUrl,
        determinedType,
        tempMsg.metadata || undefined,
        undefined,
        sendMode,
        selectedConvData?.customer?.preferredLanguage || selectedConvData?.customer?.autoDetectedLanguage || undefined,
        tempMsg.replyToId || undefined,
      );

      // 3. Cập nhật trạng thái thành công (Đã gửi)
      setMessages((prev) => {
        const alreadyHasReal = prev.some((m) => m.id === realMsg.id);
        if (alreadyHasReal) {
          // Nếu WebSocket đã chèn realMsg trước đó -> lọc bỏ tempId để không bị nhân đôi key
          return prev.filter((m) => m.id !== tempId);
        }
        // Nếu WebSocket chưa chèn -> thay thế tempId bằng realMsg
        return prev.map((m) => (m.id === tempId ? { ...realMsg, status: 'sent' } : m));
      });

      // Synchronize in-memory cache
      const cached = messagesCacheRef.current.get(selectedConvId);
      if (cached) {
        const alreadyHasReal = cached.messages.some((m) => m.id === realMsg.id);
        let updatedList: MessageItem[];
        if (alreadyHasReal) {
          updatedList = cached.messages.filter((m) => m.id !== tempId);
        } else {
          updatedList = cached.messages.map((m) => (m.id === tempId ? { ...realMsg, status: 'sent' as const } : m));
          if (!updatedList.some((m) => m.id === realMsg.id)) {
            updatedList.push({ ...realMsg, status: 'sent' as const });
          }
        }
        messagesCacheRef.current.set(selectedConvId, { messages: updatedList, hasMore: cached.hasMore });
      }

      loadConversations(true);
    } catch (err: any) {
      // 4. Cập nhật trạng thái thất bại (Gửi thất bại -> có nút Thử lại)
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m)),
      );
      const errMsg = err?.message || 'Không thể gửi tin nhắn';
      toast.error(errMsg);
      loadChannels();
    } finally {
      // Giữ lock thêm 200ms sau khi gửi xong để tránh user bấm Enter nhanh tạo
      // request thứ 2 ngay sau khi POST trả lời (vẫn rất nhanh trong vài chục ms).
      setTimeout(() => {
        sendingRef.current = false;
      }, 200);
      setSending(false);
    }
  };

  // Ghim / Bỏ ghim cuộc hội thoại
  const handleTogglePin = async (convId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = await FrontendInboxService.togglePin(convId);
      setConversations((prev) =>
        sortConversations(prev.map((c) => (c.id === convId ? updated : c))),
      );
      setActionMenuConvId(null);
      toast.success(updated.isPinned ? 'Đã ghim hội thoại lên đầu' : 'Đã bỏ ghim hội thoại');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi trạng thái ghim');
    }
  };

  // Tắt / Mở nhận tin nhắn từ riêng cuộc hội thoại đó
  const handleToggleMute = async (convId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = await FrontendInboxService.toggleMute(convId);
      setConversations((prev) => prev.map((c) => (c.id === convId ? updated : c)));
      setActionMenuConvId(null);
      if (updated.isMuted) {
        toast.error('Đã TẮT nhận tin nhắn từ đoạn hội thoại này', { icon: '🔇' });
      } else {
        toast.success('Đã MỞ nhận tin nhắn từ đoạn hội thoại này', { icon: '🔊' });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi cấu hình nhận tin');
    }
  };

  // P2 (Khóa hội thoại VIP) — chỉ orgadmin/manager. Khi khóa, hệ thống ngừng tự
  // động phân công/tự nhận/tự bỏ gán hội thoại này (backend đã chặn ở API rồi,
  // FE chỉ ẩn/disable nút cho gọn UX).
  const handleToggleLock = async (convId: string, currentlyLocked: boolean, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = currentlyLocked
        ? await FrontendInboxService.unlockConversation(convId)
        : await FrontendInboxService.lockConversation(convId);
      // Server chỉ trả { id, isLocked } — merge vào object hiện có thay vì thay hẳn.
      setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, isLocked: updated.isLocked } : c)));
      setActionMenuConvId(null);
      if (updated.isLocked) {
        toast.success('Đã khóa hội thoại — hệ thống sẽ không tự động phân công/bỏ gán nữa', { icon: '🔒' });
      } else {
        toast.success('Đã mở khóa hội thoại', { icon: '🔓' });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi trạng thái khóa');
    }
  };

  // Bật / Tắt riêng Trợ lý AI cho cuộc hội thoại này (ghi đè cài đặt Kênh)
  const handleToggleAi = async (convId: string, currentActive: boolean, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const nextActive = !currentActive;
      const updated = await FrontendInboxService.toggleConversationAi(convId, nextActive);
      setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, aiEnabled: updated.aiEnabled } : c)));
      setActionMenuConvId(null);
      if (nextActive) {
        toast.success('Đã BẬT Trợ lý AI tự động cho cuộc trò chuyện này', { icon: '🤖' });
      } else {
        toast.success('Đã TẮT Trợ lý AI cho cuộc trò chuyện này', { icon: '⏸️' });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi trạng thái AI');
    }
  };

  // Cập nhật nhãn cho cuộc hội thoại
  const handleToggleTagOnConv = async (convId: string, tagId: number) => {
    const conv = conversations.find((c) => c.id === convId);
    if (!conv) return;

    const currentTagIds = conv.tagIds || [];
    const newTagIds = currentTagIds.includes(tagId)
      ? currentTagIds.filter((t) => t !== tagId)
      : [...currentTagIds, tagId];

    try {
      const patch = await FrontendInboxService.updateTags(convId, newTagIds);
      // Phase 3 fix: merge patch vào conv hiện tại — KHÔNG replace toàn bộ
      // (trước đây stub trả về full ConversationItem với field rỗng, làm mất channelId/platform/...)
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, tagIds: patch.tagIds, tags: patch.tags }
            : c,
        ),
      );
      toast.success('Đã cập nhật nhãn hội thoại');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể cập nhật nhãn');
    }
  };

  // Xử lý upload file/ảnh lên Cloudflare R2
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedConvId) return;

    setUploadingFile(true);
    const toastId = toast.loading('Đang tải file lên Cloudflare R2...');
    try {
      const res = await FrontendInboxService.uploadMedia(file);
      const isImage = file.type.startsWith('image/');
      const fileContentType = isImage ? 'image' : 'file';
      const fileMetadata = isImage ? undefined : {
        fileName: file.name,
        fileSize: file.size,
        fileExt: file.name.split('.').pop()?.toLowerCase() || 'file',
      };
      await handleSendMessage(res.mediaUrl, undefined, fileContentType, fileMetadata);
      toast.success('Đã gửi file thành công', { id: toastId });
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải file lên Cloudflare R2', { id: toastId });
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const selectedAccount = selectedAccountId === 'all'
    ? { id: 'all', name: 'Tất cả tài khoản', platform: 'all', count: channels.length, avatar: null, isConnected: true }
    : channels.find((c) => c.id === selectedAccountId) || { id: 'all', name: 'Tất cả tài khoản', platform: 'all', count: channels.length, avatar: null, isConnected: true };

  const isSelectedAccountDisconnected = selectedAccountId !== 'all' && (selectedAccount as any).isConnected === false;

  const selectedConvData = conversations.find((c) => c.id === selectedConvId);

  // Dịch tin nhắn đi: chỉ áp dụng cho chat 1-1 (tuỳ chọn nằm trong menu "…" của khung soạn tin).
  const translationCtl = useTranslationComposer({
    enabled: !!selectedConvData && !selectedConvData.isGroup,
    customerPreferredLanguage: selectedConvData?.customer?.preferredLanguage,
    customerAutoLanguage: selectedConvData?.customer?.autoDetectedLanguage,
    languageSource: selectedConvData?.customer?.languageSource,
    messageText: messageInput,
    sendMode,
    onChangeSendMode: setSendMode,
  });
  const selectedConvChannel = selectedConvData ? channels.find((c) => c.id === selectedConvData.channelId) : null;
  const isSelectedConvDisconnected = selectedConvChannel ? selectedConvChannel.isConnected === false : isSelectedAccountDisconnected;

  // Lọc mẫu trả lời nhanh phù hợp theo kênh của hội thoại đang chọn
  const visibleQuickReplies = useMemo(() => {
    const list = quickReplies.length > 0
      ? quickReplies
      : quickReplyTemplates.map((t, idx) => ({
        id: `static-${idx}`,
        shortcut: t.shortcut,
        title: t.title,
        content: t.text,
        scope: 'shop',
        channelIds: [],
        isDefault: true,
        createdAt: '',
        updatedAt: '',
      }));

    return list.filter((item) => {
      if (!item.channelIds || item.channelIds.length === 0) return true;
      if (selectedConvData?.channelId) {
        return item.channelIds.includes(selectedConvData.channelId);
      }
      return true;
    });
  }, [quickReplies, selectedConvData?.channelId]);

  // Xử lý gợi ý tin nhắn nhanh khi gõ `/` trong ô nhập tin nhắn
  const slashMatch = useMemo(() => {
    return messageInput.match(/\/([^\s]*)$/);
  }, [messageInput]);

  const matchingSlashReplies = useMemo(() => {
    if (!slashMatch) return [];
    const query = slashMatch[1].toLowerCase().trim();
    return visibleQuickReplies.filter((item) => {
      if (!query) return true;
      return (
        item.shortcut.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.content.toLowerCase().includes(query)
      );
    });
  }, [slashMatch, visibleQuickReplies]);

  const handleReconnectFromInbox = (ch?: any) => {
    const targetChannel = ch || selectedConvChannel || (selectedAccount as any);
    if (targetChannel && (targetChannel.platform === 'facebook' || targetChannel.platform === 'fb_official')) {
      router.push('/dashboard/settings/facebook');
    } else {
      router.push('/dashboard/settings/channels');
    }
  };

  // Mở modal cập nhật thông tin khách hàng nhanh (chỉ dành cho chat đơn 1:1)
  const handleOpenCustomerModal = async () => {
    if (!selectedConvData || selectedConvData.isGroup) return;

    const targetCustId = selectedConvData.customerId || selectedConvData.customer?.id;
    if (targetCustId) {
      try {
        const cust = await CustomerService.getCustomerDetail(targetCustId);
        setActiveCustomer(cust);
        setIsCustomerModalOpen(true);
        return;
      } catch (err) {
        console.warn('Không thể nạp chi tiết khách hàng, dùng fallback dữ liệu hội thoại:', err);
      }
    }

    setActiveCustomer({
      id: targetCustId || '',
      name: selectedConvData.customer?.name || selectedConvData.title || '',
      phone: selectedConvData.customer?.phone || '',
      source: selectedConvData.platform,
      tags: [],
      tagIds: selectedConvData.tagIds || [],
      pipelineStage: 'new',
      pipelineStageLabel: 'Mới',
      pipelineStageColor: '#3B82F6',
      accountName: selectedConvChannel?.name || '',
      createdAt: selectedConvData.createdAt,
      notes: [],
    });
    setIsCustomerModalOpen(true);
  };

  // Đánh dấu hoàn tất hỗ trợ / Mở lại cuộc hội thoại
  const handleToggleResolve = async (conversationId: string, isResolved: boolean) => {
    try {
      const res = await FrontendInboxService.toggleResolve(conversationId, isResolved);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? { ...c, isResolved: res.isResolved, resolvedAt: res.resolvedAt, resolvedBy: res.resolvedBy }
            : c,
        ),
      );
      toast.success(
        res.isResolved
          ? 'Đã đánh dấu Hoàn tất hỗ trợ (Follow-up tự động sẽ bỏ qua hội thoại này)'
          : 'Đã mở lại cuộc hội thoại',
      );
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi trạng thái hội thoại');
    }
  };

  // Phân loại đính kèm theo kiểu Zalo (Ảnh/Video, File, Link)
  const imageMessages = (Array.isArray(messages) ? messages : []).filter((m) => {
    if (!m.mediaUrl) return false;
    return (
      /\.(jpg|jpeg|png|gif|webp|svg)/i.test(m.mediaUrl) ||
      m.contentType === 'image' ||
      m.mediaUrl.includes('r2.dev') ||
      m.mediaUrl.includes('/api/v1/inbox/media')
    );
  });

  const fileMessages = (Array.isArray(messages) ? messages : []).filter((m) => {
    if (!m.mediaUrl) return false;
    return !/\.(jpg|jpeg|png|gif|webp|svg)/i.test(m.mediaUrl) && m.contentType !== 'image';
  });

  const extractedLinks = (Array.isArray(messages) ? messages : []).flatMap((m) => {
    // Không trích xuất link từ tin nhắn thuần ảnh, file, sticker
    if (m.contentType === 'image' || m.contentType === 'file' || m.contentType === 'sticker') {
      return [];
    }
    const list: { id: string; url: string; domain: string; createdAt: string; senderName?: string }[] = [];

    // 1. Trích xuất từ metadata.href / metadata.url
    const metaHref = m.metadata?.href || m.metadata?.url || m.metadata?.link;
    if (metaHref && typeof metaHref === 'string') {
      const formattedUrl = metaHref.startsWith('http') ? metaHref : `https://${metaHref}`;
      // Bỏ qua nếu là URL hình ảnh hoặc CDN ảnh
      if (!isImageUrl(formattedUrl)) {
        let domain = formattedUrl;
        try {
          domain = new URL(formattedUrl).hostname.replace(/^www\./, '');
        } catch { }
        list.push({
          id: `${m.id}_meta`,
          url: formattedUrl,
          domain,
          createdAt: m.createdAt,
          senderName: m.senderName || undefined,
        });
      }
    }

    // 2. Trích xuất từ nội dung văn bản
    if (m.content) {
      const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
      const matches = m.content.match(urlRegex);
      if (matches) {
        matches.forEach((rawUrl) => {
          const url = rawUrl.startsWith('www.') ? `https://${rawUrl}` : rawUrl;
          if (!isImageUrl(url) && !list.some((item) => item.url === url)) {
            let domain = url;
            try {
              domain = new URL(url).hostname.replace(/^www\./, '');
            } catch { }
            list.push({
              id: `${m.id}_${url}`,
              url,
              domain,
              createdAt: m.createdAt,
              senderName: m.senderName || undefined,
            });
          }
        });
      }
    }
    return list;
  });

  const handleSelectAccount = (accId: string) => {
    setSelectedAccountId(accId);
    setAccountDropdownOpen(false);

    // Tự động chuyển hội thoại nếu hội thoại hiện tại không thuộc kênh mới chọn
    if (accId !== 'all') {
      const isCurrentInChannel = conversations.some(
        (c) => c.id === selectedConvId && c.channelId === accId,
      );
      if (!isCurrentInChannel) {
        const firstInChannel = conversations.find((c) => c.channelId === accId);
        if (firstInChannel) {
          handleSelectConv(firstInChannel.id);
        } else {
          setSelectedConvId(null);
          setMessages([]);
          activeConvIdRef.current = null;
          handledExternalParamRef.current = null;
          if (typeof window !== 'undefined') {
            try {
              const url = new URL(window.location.href);
              url.searchParams.delete('conversationId');
              url.searchParams.delete('convId');
              url.searchParams.delete('id');
              url.searchParams.delete('customerId');
              url.searchParams.delete('remoteId');
              window.history.replaceState(null, '', url.pathname + (url.searchParams.toString() ? url.search : ''));
            } catch { }
          }
        }
      }
    }
  };

  const filteredConversations = conversations.filter((conv) => {
    // 0. Lọc theo Kênh / Tài khoản đang chọn
    if (selectedAccountId !== 'all' && conv.channelId !== selectedAccountId) return false;

    // 1. Lọc theo Tab (Tất cả, Chưa ai nhận, Chưa đọc, Ghim, Nhóm)
    if (activeTab === 'unread' && conv.unreadCount <= 0) return false;
    if (activeTab === 'pinned' && !conv.isPinned) return false;
    if (activeTab === 'group' && !conv.isGroup) return false;
    // Lưu ý: DTO backend exclude `assignedUserId` khi null, nên giá trị trên frontend là undefined.
    // Dùng `!conv.assignee` (truthy) thay vì so sánh strict với null.
    if (activeTab === 'unassigned' && conv.assignee) return false;
    if (activeTab === 'mine' && conv.assignee?.id !== currentUser?.id) return false;

    // 2. Lọc theo Nhãn (Tags) — match ANY (đúng hành vi UI cũ)
    if (selectedTagIds.length > 0) {
      const convTagIds = conv.tagIds || [];
      if (!selectedTagIds.some((t) => convTagIds.includes(t))) return false;
    }

    return true;
  });

  const tabs = [
    { id: 'mine', label: 'Của tôi' },
    { id: 'all', label: 'Tất cả' },
    { id: 'unassigned', label: 'Chưa ai nhận' },
    { id: 'unread', label: 'Chưa đọc' },
    { id: 'pinned', label: 'Ghim' },
    { id: 'group', label: 'Nhóm' },
  ];

  return (
    <>
      <Topbar title="Hộp thư" />
      <div className="flex flex-1 overflow-hidden">
        {/* Lightbox Modal Preview Ảnh */}
        {previewImage && (
          <div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
            onClick={() => setPreviewImage(null)}
          >
            <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center">
              <button
                onClick={() => setPreviewImage(null)}
                className="absolute -top-11 right-0 text-white hover:text-slate-300 font-bold text-xs bg-slate-800/90 px-3.5 py-1.5 rounded-full cursor-pointer flex items-center gap-1 shadow-md"
              >
                <X className="w-4 h-4" /> Đóng
              </button>
              <img
                src={previewImage}
                alt="Preview"
                className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl border border-slate-700/50"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          </div>
        )}

        {/* Hidden File Input for R2 Upload */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
        />

        {/* Left — Conversation List */}
        <div
          className={cn(
            'border-r border-slate-200 dark:border-slate-800 flex flex-col bg-white dark:bg-slate-900 shrink-0 select-none transition-all',
            selectedConvId
              ? 'hidden md:flex w-[300px] lg:w-[320px]'
              : 'flex-1 w-full md:flex-initial md:w-[300px] lg:w-[320px]'
          )}
        >
          {/* Compact Integrated Header */}
          <div className="p-2.5 border-b border-slate-200/80 dark:border-slate-800 space-y-2 relative">
            {/* Row 1: Account Selector + Quick Controls (Filter Tag, Trash, Refresh) */}
            <div className="flex items-center justify-between gap-1.5 relative">
              {/* Account Selector Pill Trigger & Popup Container */}
              <div className="relative min-w-0 flex-1" ref={accountRef}>
                <div
                  onClick={() => setAccountDropdownOpen((prev) => !prev)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition min-w-0 w-full shadow-2xs"
                  title="Chọn kênh hội thoại"
                >
                  {selectedAccountId === 'all' ? (
                    <div className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
                      <Layers className="w-3 h-3" />
                    </div>
                  ) : (selectedAccount as any).avatarUrl ? (
                    <img
                      src={(selectedAccount as any).avatarUrl}
                      alt={selectedAccount.name}
                      className="w-5 h-5 rounded-full object-cover shrink-0 border border-slate-200"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                      {selectedAccount.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate flex-1">
                    {selectedAccount.name}
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                    {filteredConversations.length}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>

                {/* Account Selector Popup Dropdown */}
                {accountDropdownOpen && (
                  <div
                    className="absolute left-0 right-0 top-10 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100"
                  >
                    <div className="space-y-1 max-h-60 overflow-y-auto">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSelectAccount('all');
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                        }}
                        className={`w-full text-left flex items-center justify-between p-2 rounded-lg cursor-pointer transition ${selectedAccountId === 'all'
                          ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 font-bold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                          }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-500 shrink-0">
                            <Layers className="w-3.5 h-3.5 text-primary-500" />
                          </div>
                          <span className="text-xs font-bold truncate">Tất cả tài khoản</span>
                        </div>
                        {selectedAccountId === 'all' && (
                          <Check className="w-3.5 h-3.5 text-primary-500" strokeWidth={2.5} />
                        )}
                      </button>

                      {channels.map((acc) => {
                        const isSelected = selectedAccountId === acc.id;
                        const pf = platformLabel[acc.platform] || {
                          bg: 'bg-slate-100',
                          text: 'text-slate-700',
                          label: acc.platform,
                          color: 'bg-slate-500',
                        };

                        return (
                          <button
                            type="button"
                            key={acc.id}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleSelectAccount(acc.id);
                            }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                            }}
                            className={`w-full text-left flex items-center justify-between p-2 rounded-lg cursor-pointer transition ${isSelected
                              ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 font-bold'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-700/60 text-slate-700 dark:text-slate-300'
                              }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {acc.avatarUrl ? (
                                <img
                                  src={acc.avatarUrl}
                                  alt={acc.name}
                                  className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-200"
                                />
                              ) : (
                                <div
                                  className={`w-6 h-6 rounded-full ${pf.color} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}
                                >
                                  {acc.name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="flex flex-col min-w-0">
                                <span className="text-xs font-bold truncate">{acc.name}</span>
                                <span className="text-[9px] text-slate-400 font-mono">{acc.uid}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {!acc.isConnected && (
                                <span className="px-1 py-0.2 rounded bg-red-50 text-red-600 font-bold text-[9px] border border-red-200">
                                  Mất kết nối
                                </span>
                              )}
                              <PlatformLogo platform={acc.platform} size="xs" />
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-primary-500" strokeWidth={2.5} />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons: Tag filter, Trash, Refresh */}
              <div className="flex items-center gap-1 shrink-0" ref={tagRef}>
                {/* Tag Filter Button */}
                <div className="relative">
                  <button
                    onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
                    className={cn(
                      'w-8 h-8 rounded-lg flex items-center justify-center border transition cursor-pointer',
                      selectedTagIds.length > 0
                        ? 'border-primary-400 bg-primary-50 text-primary-600'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'
                    )}
                    title={selectedTagIds.length > 0 ? `Đang lọc theo ${selectedTagIds.length} nhãn` : 'Lọc theo nhãn'}
                  >
                    <TagIcon className="w-3.5 h-3.5 text-amber-500" />
                  </button>

                  {/* Tag Dropdown Menu */}
                  {tagDropdownOpen && (
                    <div className="absolute right-0 top-9 w-56 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                      <div className="space-y-1 max-h-52 overflow-y-auto">
                        {filterTagsByChannel(tagMap, selectedAccountId === 'all' ? null : selectedAccountId).map((tag) => {
                          const isChecked = selectedTagIds.includes(tag.id);
                          return (
                            <label
                              key={tag.id}
                              onClick={() => {
                                if (isChecked) {
                                  setSelectedTagIds(selectedTagIds.filter((t) => t !== tag.id));
                                } else {
                                  setSelectedTagIds([...selectedTagIds, tag.id]);
                                }
                              }}
                              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700/60 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300 transition"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => { }}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                              />
                              <TagBadge name={tag.name} color={tag.color} size="sm" static />
                              <span className="flex-1 truncate">{tag.name}</span>
                            </label>
                          );
                        })}
                      </div>
                      <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100 dark:border-slate-700 px-1">
                        <button
                          onClick={() => setSelectedTagIds([])}
                          className="text-xs font-semibold text-primary-500 hover:underline cursor-pointer"
                        >
                          Bỏ lọc
                        </button>
                        <button
                          onClick={() => setTagDropdownOpen(false)}
                          className="px-2.5 py-1 bg-primary-500 text-white rounded-lg text-xs font-bold hover:bg-primary-600 transition cursor-pointer"
                        >
                          Đóng
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Trash Modal Button */}
                <button
                  onClick={() => {
                    setShowTrashModal(true);
                    loadTrashItems();
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition cursor-pointer"
                  title="Thùng rác hội thoại"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                {/* Refresh Button */}
                <button
                  onClick={() => {
                    loadConversations(false);
                    toast.success('Đã làm mới danh sách hội thoại');
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
                  title="Làm mới danh sách"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Row 2: Compact Search Bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm hội thoại, khách hàng..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-lg text-xs outline-none focus:border-primary-400 focus:bg-white dark:focus:bg-slate-900 transition shadow-2xs"
              />
            </div>

            {/* Row 3: Modern Filter Tabs with Crisp Borders */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {tabs.map((tab) => {
                const isTabActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-all cursor-pointer whitespace-nowrap border flex items-center gap-1',
                      isTabActive
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-bold shadow-2xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 shadow-2xs'
                    )}
                  >
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conversation List Items */}
          <div className="flex-1 overflow-y-auto">
            {loadingConvs && filteredConversations.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                <span className="text-xs">Đang tải hội thoại...</span>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="text-center py-12 text-slate-400 px-4">
                <p className="text-xs font-semibold text-slate-600">
                  {channels.length === 0
                    ? 'Bạn chưa được cấp quyền trên kênh nào'
                    : activeTab === 'unassigned'
                      ? 'Tất cả hội thoại đã có người nhận ✨'
                      : 'Chưa có hội thoại nào'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {channels.length === 0
                    ? 'Liên hệ Chủ doanh nghiệp / Quản lý để được cấp quyền truy cập các kênh chat.'
                    : activeTab === 'unassigned'
                      ? 'Khi có tin nhắn mới chưa ai nhận, hội thoại sẽ xuất hiện ở đây để bạn tự pick.'
                      : 'Khi khách nhắn tin đến Zalo/Telegram, cuộc hội thoại sẽ tự động xuất hiện ở đây.'}
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const pf = platformLabel[conv.platform] || {
                  bg: 'bg-slate-100',
                  text: 'text-slate-700',
                  label: conv.platform,
                  color: 'bg-slate-500',
                };
                const title = conv.customer?.name || conv.title || (conv.isGroup ? 'Nhóm Chat' : 'Khách hàng');
                const avatarUrl = conv.avatarUrl;
                const avatarLetter = title.charAt(0).toUpperCase();
                const isSelected = selectedConvId === conv.id;
                const isMenuOpen = actionMenuConvId === conv.id;
                const sla = getSlaState(conv, slaMinutes);

                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      handleSelectConv(conv.id);
                    }}
                    className={cn(
                      'flex items-start gap-3 px-3.5 py-2.5 cursor-pointer transition-all group relative border-l-[4px] select-none',
                      isSelected
                        ? 'bg-primary-100 dark:bg-primary-950/90 dark:bg-[#1E1B4B] border-l-primary-600 dark:border-l-primary-400 shadow-2xs'
                        : sla.level
                          ? sla.sidebarBorderClass
                          : 'border-l-transparent hover:bg-slate-100/90 dark:hover:bg-slate-800/60'
                    )}
                  >
                    {/* Avatar (Group vs Private with Connected Channel Badge) */}
                    <div className="relative shrink-0 mt-0.5">
                      <SafeAvatarImg
                        src={avatarUrl}
                        alt={title}
                        className={cn(
                          'w-9 h-9 rounded-full object-cover shrink-0 shadow-2xs transition',
                          isSelected
                            ? 'ring-2 ring-primary-500 ring-offset-1 dark:ring-offset-slate-900'
                            : sla.level === 'breached'
                              ? 'ring-2 ring-rose-400 ring-offset-1 dark:ring-offset-slate-900 border border-rose-300'
                              : sla.level === 'warning'
                                ? 'ring-2 ring-amber-400 ring-offset-1 dark:ring-offset-slate-900 border border-amber-300'
                                : 'border border-slate-200 dark:border-slate-700'
                        )}
                        fallbackLetter={conv.isGroup ? 'N' : avatarLetter}
                        fallbackBg={conv.isGroup ? 'bg-violet-600' : pf.color}
                      />
                      {/* Connected Account Avatar Overlay Badge */}
                      {(() => {
                        const ch = channels.find((c) => c.id === conv.channelId);
                        const chAvatar = ch?.avatarUrl || (ch as any)?.avatar;
                        return (
                          <div
                            className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border border-white dark:border-slate-900 bg-slate-800 overflow-hidden flex items-center justify-center shadow-xs"
                            title={`Tài khoản kết nối: ${ch?.name || conv.platform}`}
                          >
                            <SafeAvatarImg
                              src={chAvatar}
                              alt={ch?.name || ''}
                              className="w-full h-full object-cover"
                              fallbackLetter={conv.platform.charAt(0).toUpperCase()}
                              fallbackBg="bg-slate-800"
                            />
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Line 1: Title + Badges + Timestamp */}
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className={cn(
                            'text-xs truncate',
                            isSelected
                              ? 'font-bold text-slate-950 dark:text-white'
                              : sla.level === 'breached'
                                ? 'font-bold text-rose-700 dark:text-rose-300'
                                : conv.unreadCount > 0
                                  ? 'font-bold text-slate-900 dark:text-slate-100'
                                  : 'font-semibold text-slate-700 dark:text-slate-200'
                          )}>
                            {title}
                          </span>
                          {conv.isGroup && (
                            <span className="px-1 py-0.2 rounded bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 text-[9px] font-bold shrink-0">
                              Nhóm
                            </span>
                          )}
                          {sla.level && (
                            <span
                              className={cn(
                                'px-1.5 py-0.2 rounded text-[9px] shrink-0 flex items-center gap-0.5',
                                sla.badgeClass
                              )}
                              title={sla.tooltip}
                            >
                              {sla.level === 'breached' ? (
                                <AlertTriangle className="w-2.5 h-2.5" />
                              ) : (
                                <Clock className="w-2.5 h-2.5" />
                              )}
                              {sla.label}
                            </span>
                          )}
                          {!conv.assignee && activeTab !== 'unassigned' && (
                            <span className="px-1 py-0.2 rounded bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 text-[9px] font-bold shrink-0">
                              Chưa nhận
                            </span>
                          )}
                          {newlyAssignedMap.has(conv.id) && (
                            <span className="px-1 py-0.2 rounded bg-primary-100 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300 text-[9px] font-bold shrink-0 flex items-center gap-0.5">
                              <ArrowRightLeft className="w-2 h-2" />
                              Mới
                            </span>
                          )}
                          {conv.isMuted && (
                            <span title="Đang tắt nhận tin">
                              <VolumeX className="w-2.5 h-2.5 text-red-400 shrink-0" />
                            </span>
                          )}
                          {conv.isLocked && (
                            <span title="Đã khóa phân công">
                              <Lock className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                            </span>
                          )}
                        </div>

                        {/* Timestamp & Pin */}
                        <div className="flex items-center gap-1 shrink-0 ml-1">
                          {conv.isPinned && <Pin className="w-2.5 h-2.5 text-primary-500 fill-primary-500" />}
                          <span className={cn(
                            'text-[10px]',
                            isSelected
                              ? 'text-primary-700 dark:text-primary-300 font-bold'
                              : sla.level === 'breached'
                                ? 'text-rose-600 dark:text-rose-400 font-bold'
                                : 'text-slate-400 font-medium'
                          )}>
                            {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </span>
                        </div>
                      </div>

                      {/* Line 2: Message preview / typing + Unread badge */}
                      <div className="flex items-center justify-between gap-1 mt-0.5">
                        {typingMap[conv.id]?.isTyping ? (
                          <div className="flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-400 animate-pulse">
                            <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                            <span className="truncate">Trợ lý AI đang soạn tin...</span>
                          </div>
                        ) : (
                          <p className={cn(
                            'text-[11px] truncate flex-1 leading-snug',
                            isSelected
                              ? 'text-slate-800 dark:text-slate-200 font-medium'
                              : conv.unreadCount > 0
                                ? 'text-slate-800 dark:text-slate-200 font-medium'
                                : 'text-slate-500 dark:text-slate-400'
                          )}>
                            {(() => {
                              const rawText = conv.lastMessageText || 'Chưa có tin nhắn';
                              if (rawText.startsWith('Danh thiếp: THÔNG BÁO') || rawText.startsWith('Danh thiếp: http') || rawText.startsWith('Danh thiếp: www.')) {
                                return rawText.replace(/^Danh thiếp:\s*/, '');
                              }
                              if (isImageUrl(rawText) || /zpc\.zdn\.vn/i.test(rawText)) {
                                return '[Hình ảnh]';
                              }
                              return rawText;
                            })()}
                          </p>
                        )}

                        {conv.unreadCount > 0 && (
                          <span className="min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center shrink-0 shadow-2xs">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>

                      {/* Line 3: Platform, Assignee, Tags & Quick Actions */}
                      <div className="flex items-center justify-between gap-1 mt-1">
                        <div className="flex items-center gap-1.5 min-w-0 flex-1">
                          {/* Platform badge */}
                          <span className={`${pf.bg} ${pf.text} text-[9px] font-semibold px-1 py-0.2 rounded shrink-0`}>
                            {pf.label}
                          </span>

                          {/* Assignee */}
                          {conv.assignee && (
                            <span className="text-[10px] text-slate-400 truncate flex items-center gap-0.5">
                              <UserCheck className="w-2.5 h-2.5 text-primary-500 shrink-0" />
                              <span className="truncate">
                                {conv.assignee.id === currentUser?.id ? 'Bạn' : (conv.assignee.displayName || conv.assignee.username)}
                              </span>
                            </span>
                          )}

                          {/* Tag color dots */}
                          <div className="flex items-center gap-0.5 shrink-0">
                            {(conv.tagIds || []).slice(0, 4).map((tagId) => {
                              const tagObj = tagMap.get(tagId);
                              return tagObj ? (
                                <span
                                  key={tagId}
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ backgroundColor: tagObj.color }}
                                  title={tagObj.name}
                                />
                              ) : null;
                            })}
                          </div>

                          {conv.isResolved && (
                            <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[8px] font-semibold px-1 py-0.2 rounded flex items-center gap-0.5 shrink-0" title="Đã hoàn tất hỗ trợ">
                              <Check className="w-2 h-2" /> Đã xử lý
                            </span>
                          )}
                        </div>

                        {/* Right Quick Actions (Claim / Reassign / 3-dots) */}
                        <div className="flex items-center gap-1 shrink-0">
                          {/* Nút "Nhận việc" */}
                          {(!conv.assignee || activeTab === 'unassigned') && canSelfClaim && !conv.isLocked && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelfClaim(conv.id);
                              }}
                              disabled={claimingId === conv.id}
                              className="px-2 py-0.5 rounded-md bg-primary-500 hover:bg-primary-600 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60 shadow-2xs transition"
                              title="Nhận xử lý hội thoại này"
                            >
                              {claimingId === conv.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Hand className="w-3 h-3" />
                              )}
                              <span>Nhận</span>
                            </button>
                          )}

                          {/* Nút "Chuyển" */}
                          {conv.assignee && canReassign(conv) && !(conv.isLocked && currentRole === 'staff') && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setReassignConv(conv);
                              }}
                              className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-primary-50 hover:text-primary-600 text-slate-600 text-[9px] font-bold flex items-center gap-0.5 cursor-pointer transition opacity-0 group-hover:opacity-100"
                              title="Chuyển cho nhân viên khác"
                            >
                              <ArrowRightLeft className="w-2.5 h-2.5" />
                              Chuyển
                            </button>
                          )}

                          {/* 3-Dots Action Button */}
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActionMenuConvId(isMenuOpen ? null : conv.id);
                                setShowTagSubmenu(false);
                              }}
                              className={`w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:bg-slate-200 transition ${isMenuOpen ? 'bg-slate-200 text-slate-700' : 'opacity-0 group-hover:opacity-100'
                                }`}
                              title="Tùy chọn"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>

                            {/* Action Menu Popup */}
                            {isMenuOpen && (
                              <div
                                ref={actionMenuRef}
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 top-6 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs font-semibold text-slate-700 dark:text-slate-300"
                              >
                                <button
                                  onClick={() => handleTogglePin(conv.id)}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition cursor-pointer"
                                >
                                  <Pin className="w-3.5 h-3.5 text-primary-500" />
                                  <span>{conv.isPinned ? 'Bỏ ghim' : 'Ghim hội thoại'}</span>
                                </button>

                                <button
                                  onClick={() => handleToggleMute(conv.id)}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition cursor-pointer"
                                >
                                  {conv.isMuted ? (
                                    <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <VolumeX className="w-3.5 h-3.5 text-red-500" />
                                  )}
                                  <span>{conv.isMuted ? 'Mở nhận tin' : 'Tắt nhận tin'}</span>
                                </button>

                                <div className="relative">
                                  <button
                                    onClick={() => setShowTagSubmenu(!showTagSubmenu)}
                                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition cursor-pointer"
                                  >
                                    <div className="flex items-center gap-2">
                                      <TagIcon className="w-3.5 h-3.5 text-amber-500" />
                                      <span>Gán nhãn</span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                                  </button>

                                  {/* Submenu Gán nhãn */}
                                  {showTagSubmenu && (
                                    <div className="absolute left-full top-0 ml-1 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                                      <div className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">
                                        Chọn nhãn
                                      </div>
                                      <div className="space-y-0.5 max-h-48 overflow-y-auto">
                                        {filterTagsByChannel(tagMap, selectedAccountId === 'all' ? null : selectedAccountId).map((tag) => {
                                          const hasTag = (conv.tagIds || []).includes(tag.id);
                                          return (
                                            <button
                                              key={tag.id}
                                              onClick={() => handleToggleTagOnConv(conv.id, tag.id)}
                                              className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition cursor-pointer text-xs"
                                            >
                                              <div className="flex items-center gap-2 min-w-0">
                                                <span
                                                  className="w-2 h-2 rounded-full shrink-0"
                                                  style={{ backgroundColor: tag.color }}
                                                />
                                                <span className="truncate">{tag.name}</span>
                                              </div>
                                              {hasTag && <Check className="w-3 h-3 text-primary-500 shrink-0" />}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <button
                                  onClick={() => handleToggleResolve(conv.id, !conv.isResolved)}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-left transition cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                                  <span>{conv.isResolved ? 'Đánh dấu chưa xử lý' : 'Đánh dấu đã xử lý'}</span>
                                </button>

                                <button
                                  onClick={() => handleSoftDeleteConv(conv.id)}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-red-50 text-red-600 text-left transition cursor-pointer border-t border-slate-100 dark:border-slate-700 mt-1 pt-1.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Chuyển vào thùng rác</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center — Chat Screen */}
        <div
          className={cn(
            'flex-1 flex flex-col bg-slate-50 min-w-0 relative',
            !selectedConvId ? 'hidden md:flex' : 'flex w-full'
          )}
        >
          {/* Overlay khóa màn hình chat khi tài khoản bị Mất kết nối (Disconnected) */}
          {isSelectedConvDisconnected && (
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-150">
              <div className="bg-white rounded-2xl p-6 max-w-sm shadow-xl space-y-4 border border-slate-200">
                <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
                  <WifiOff className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-800 text-base">Tài khoản đã mất kết nối</h4>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Kênh <strong>{selectedConvChannel?.name || selectedAccount.name}</strong> đã bị đăng xuất hoặc hết phiên làm việc. Bạn không thể truy cập hội thoại hoặc gửi phản hồi lúc này.
                </p>
                <button
                  onClick={() => handleReconnectFromInbox(selectedConvChannel || selectedAccount)}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer shadow-xs transition flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" /> Kết nối lại tài khoản ngay
                </button>
              </div>
            </div>
          )}
          {/* Chat Header */}
          <div className="flex items-center justify-between px-3 sm:px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 gap-2 min-w-0">
            {selectedConvData ? (
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                {/* Mobile Back Button */}
                <button
                  onClick={() => {
                    setSelectedConvId(null);
                    activeConvIdRef.current = null;
                    setShowRightSidebar(false);
                    handledExternalParamRef.current = null;
                    if (typeof window !== 'undefined') {
                      try {
                        const url = new URL(window.location.href);
                        url.searchParams.delete('conversationId');
                        url.searchParams.delete('convId');
                        url.searchParams.delete('id');
                        url.searchParams.delete('customerId');
                        url.searchParams.delete('remoteId');
                        window.history.replaceState(null, '', url.pathname + (url.searchParams.toString() ? url.search : ''));
                      } catch { }
                    }
                  }}
                  aria-label="Quay lại danh sách hội thoại"
                  className="md:hidden p-1.5 -ml-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg shrink-0 transition cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div
                  className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 cursor-pointer select-none"
                  onClick={() => {
                    setShowRightSidebar((prev) => !prev);
                  }}
                  title="Nhấn để xem thông tin chi tiết hội thoại"
                >
                  <div className="relative shrink-0">
                    <SafeAvatarImg
                      src={selectedConvData.avatarUrl}
                      alt={selectedConvData.title || ''}
                      className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                      fallbackLetter={selectedConvData.isGroup ? 'N' : (selectedConvData.customer?.name || selectedConvData.title || 'K').charAt(0).toUpperCase()}
                      fallbackBg={selectedConvData.isGroup ? 'bg-violet-600' : 'bg-primary-500'}
                    />
                    {/* Connected Channel Avatar Overlay Badge */}
                    {(() => {
                      const ch = selectedConvChannel || channels.find((c) => c.id === selectedConvData.channelId);
                      const chAvatar = ch?.avatarUrl || (ch as any)?.avatar;
                      return ch ? (
                        <div
                          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border border-white dark:border-slate-900 bg-slate-800 overflow-hidden flex items-center justify-center shadow-xs"
                          title={`Tài khoản kết nối: ${ch.name}`}
                        >
                          <SafeAvatarImg
                            src={chAvatar}
                            alt={ch.name}
                            className="w-full h-full object-cover"
                            fallbackLetter={ch.platform.charAt(0).toUpperCase()}
                            fallbackBg="bg-slate-800"
                          />
                        </div>
                      ) : null;
                    })()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-extrabold text-sm text-slate-800 dark:text-slate-100 truncate">
                        {selectedConvData.customer?.name || selectedConvData.title || (selectedConvData.isGroup ? 'Nhóm Chat' : 'Khách hàng')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 text-[10px] font-bold uppercase tracking-wider">
                        {selectedConvData.platform}
                      </span>
                      {selectedConvData.isGroup && (
                        <span className="px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[10px] font-bold flex items-center gap-1">
                          <Users className="w-3 h-3" /> Nhóm
                        </span>
                      )}
                      {(() => {
                        const sla = getSlaState(selectedConvData, slaMinutes);
                        if (!sla.level) return null;
                        return (
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 shadow-2xs',
                              sla.badgeClass
                            )}
                            title={sla.tooltip}
                          >
                            {sla.level === 'breached' ? (
                              <AlertTriangle className="w-3 h-3 text-white" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {sla.label}
                          </span>
                        );
                      })()}
                      {selectedConvData.isResolved && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                          <Check className="w-3 h-3" /> Đã xử lý
                        </span>
                      )}
                      {selectedConvData.isLocked && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 text-[10px] font-bold flex items-center gap-1" title="Hội thoại đang Khóa VIP">
                          <Lock className="w-3 h-3" /> Khóa VIP
                        </span>
                      )}
                      {selectedConvData.isMuted && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400 text-[10px] font-bold flex items-center gap-1" title="Đang tắt nhận tin">
                          <VolumeX className="w-3 h-3" /> Tắt chuông
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm font-semibold text-slate-500">Chọn cuộc hội thoại để bắt đầu chat</div>
            )}

            {selectedConvData && (
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Nút Cập nhật thông tin Khách hàng — chỉ cho chat đơn 1:1, không áp dụng cho nhóm */}
                {!selectedConvData.isGroup && (
                  <button
                    onClick={handleOpenCustomerModal}
                    className="h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 dark:bg-primary/20 dark:border-primary/40 dark:text-primary-foreground transition cursor-pointer shadow-2xs"
                    title="Cập nhật nhanh thông tin khách hàng (Tên, SĐT, Nhãn, Ghi chú)"
                  >
                    <User className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="hidden 2xl:inline">Sửa thông tin KH</span>
                  </button>
                )}

                {/* Nút Tạo đơn hàng thủ công từ Inbox */}
                {!selectedConvData.isGroup && (
                  <button
                    onClick={() => setIsCreateOrderModalOpen(true)}
                    className="h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-amber-500/40 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-700/50 dark:text-amber-300 transition cursor-pointer shadow-2xs"
                    title="Tạo đơn hàng chốt bán cho khách hàng này"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="hidden xl:inline">Tạo đơn hàng</span>
                  </button>
                )}

                {/* Nút Hoàn tất hỗ trợ (Resolved) / Mở lại (Re-open) */}
                <button
                  onClick={() => handleToggleResolve(selectedConvData.id, !selectedConvData.isResolved)}
                  className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer shadow-2xs ${selectedConvData.isResolved
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  title={
                    selectedConvData.isResolved
                      ? 'Cuộc hội thoại đã HOÀN TẤT HỖ TRỢ (Follow-up tự động sẽ bỏ qua). Bấm để MỞ LẠI'
                      : 'Đánh dấu ĐÃ HOÀN TẤT HỖ TRỢ / ĐÃ XỬ LÝ XONG (để hệ thống Follow-up tự động không gửi tin làm phiền khách)'
                  }
                >
                  {selectedConvData.isResolved ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span className="hidden 2xl:inline">
                    {selectedConvData.isResolved ? 'Đã hoàn tất' : 'Hoàn tất'}
                  </span>
                </button>

                {/* Dropdown Menu Tùy chọn hội thoại (Gom gọn AI, Khóa VIP, Mute, Xóa) */}
                {(() => {
                  const isConvAiActive = selectedConvData.aiEnabled !== null && selectedConvData.aiEnabled !== undefined
                    ? selectedConvData.aiEnabled
                    : (selectedConvChannel?.aiEnabled ?? false);

                  return (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          className="h-8 w-8 rounded-lg flex items-center justify-center border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition cursor-pointer shadow-2xs"
                          title="Cài đặt & Tùy chọn hội thoại"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-56 p-1.5 space-y-0.5">
                        <DropdownMenuLabel className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider px-2 py-1">
                          Tùy chọn hội thoại
                        </DropdownMenuLabel>

                        {/* Bật/Tắt Trợ lý AI */}
                        <DropdownMenuItem
                          onClick={() => handleToggleAi(selectedConvData.id, isConvAiActive)}
                          className="flex items-center justify-between px-2 py-1.5 text-xs rounded-md cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <div className="flex items-center gap-2">
                            <Bot className={`w-4 h-4 ${isConvAiActive ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400'}`} />
                            <span className="font-medium">Trợ lý AI tự động</span>
                          </div>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${isConvAiActive
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                            }`}>
                            {isConvAiActive ? 'BẬT' : 'TẮT'}
                          </span>
                        </DropdownMenuItem>

                        {/* Khóa/Mở khóa hội thoại VIP (Chỉ OrgAdmin & Manager) */}
                        {(currentRole === 'orgadmin' || currentRole === 'manager') && (
                          <DropdownMenuItem
                            onClick={() => handleToggleLock(selectedConvData.id, !!selectedConvData.isLocked)}
                            className="flex items-center justify-between px-2 py-1.5 text-xs rounded-md cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <div className="flex items-center gap-2">
                              {selectedConvData.isLocked ? (
                                <Lock className="w-4 h-4 text-amber-600" />
                              ) : (
                                <Unlock className="w-4 h-4 text-slate-400" />
                              )}
                              <span className="font-medium">Khóa hội thoại VIP</span>
                            </div>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${selectedConvData.isLocked
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                              {selectedConvData.isLocked ? 'ĐANG KHÓA' : 'MỞ'}
                            </span>
                          </DropdownMenuItem>
                        )}

                        {/* Bật/Tắt nhận tin nhắn (Mute) */}
                        <DropdownMenuItem
                          onClick={() => handleToggleMute(selectedConvData.id)}
                          className="flex items-center justify-between px-2 py-1.5 text-xs rounded-md cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <div className="flex items-center gap-2">
                            {selectedConvData.isMuted ? (
                              <VolumeX className="w-4 h-4 text-red-500" />
                            ) : (
                              <Volume2 className="w-4 h-4 text-slate-400" />
                            )}
                            <span className="font-medium">Nhận thông báo</span>
                          </div>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${selectedConvData.isMuted
                            ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            }`}>
                            {selectedConvData.isMuted ? 'TẮT' : 'BẬT'}
                          </span>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator />

                        {/* Xóa cuộc hội thoại */}
                        <DropdownMenuItem
                          onClick={() => handleSoftDeleteConv(selectedConvData.id)}
                          className="flex items-center gap-2 px-2 py-1.5 text-xs text-red-600 dark:text-red-400 rounded-md cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/50 font-semibold"
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                          <span>Chuyển vào thùng rác</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  );
                })()}

                {/* Nút Đóng / Mở Khung thông tin hội thoại */}
                <button
                  onClick={() => setShowRightSidebar(!showRightSidebar)}
                  className={`h-8 w-8 rounded-lg flex items-center justify-center border transition cursor-pointer shadow-2xs ${showRightSidebar
                    ? 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100 dark:bg-violet-950/60 dark:border-violet-800 dark:text-violet-300'
                    : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  title={showRightSidebar ? 'Thu gọn khung thông tin khách hàng' : 'Mở rộng khung thông tin khách hàng'}
                >
                  {showRightSidebar ? <PanelRightClose className="w-4 h-4 shrink-0" /> : <PanelRightOpen className="w-4 h-4 shrink-0" />}
                </button>
              </div>
            )}
          </div>

          {/* Header Banners Stack ở đầu khung chat (Ghim + Hẹn giờ) */}
          <div className="flex flex-col shrink-0">
            {/* Pinned Messages Banner */}
            {selectedConvId && (
              <PinnedMessagesBanner
                pinnedMessages={pinnedMessages}
                onUnpin={async (msgId) => {
                  try {
                    const res = await FrontendInboxService.togglePinMessage(msgId);
                    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, isPinned: res.isPinned } : m)));
                    toast.success('Đã bỏ ghim tin nhắn');
                  } catch {
                    toast.error('Không thể bỏ ghim');
                  }
                }}
                onJumpToMessage={(msgId) => {
                  const el = document.getElementById(`msg-${msgId}`);
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    el.classList.add('ring-2', 'ring-amber-400', 'transition-all');
                    setTimeout(() => el.classList.remove('ring-2', 'ring-amber-400'), 2000);
                  }
                }}
              />
            )}

            {/* Pinned Scheduled Messages Banner */}
            {selectedConvId && (
              <ScheduledMessagesBanner
                scheduledMessages={scheduledMessages}
                onEdit={(msg) => {
                  setEditingScheduledMessage(msg);
                  setScheduledModalOpen(true);
                }}
                onDelete={handleDeleteScheduled}
                onAddNew={() => {
                  if (scheduledMessages.length >= 3) {
                    toast.error('Mỗi cuộc hội thoại chỉ được tạo tối đa 3 tin nhắn hẹn giờ đang chờ gửi.');
                    return;
                  }
                  setEditingScheduledMessage(null);
                  setScheduledModalOpen(true);
                }}
                disabled={isSelectedConvDisconnected}
              />
            )}
          </div>

          {/* Messages Area — Modern Compact Chat Bubbles */}
          <div
            ref={messagesContainerRef}
            onScroll={handleMessagesScroll}
            className="flex-1 overflow-y-auto p-5 space-y-3"
          >
            {/* Indicator / Button tải thêm tin nhắn cũ */}
            {hasMoreMessages && (
              <div className="flex justify-center py-1">
                <button
                  onClick={loadMoreMessages}
                  disabled={loadingMore}
                  className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin text-primary-500" />
                      <span>Đang tải tin nhắn cũ...</span>
                    </>
                  ) : (
                    <span>Tải thêm tin nhắn cũ</span>
                  )}
                </button>
              </div>
            )}
            {isSelectedConvDisconnected && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center justify-between shadow-2xs mb-2 animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Tài khoản {selectedConvChannel?.platform?.toUpperCase() || 'Kênh'} ({selectedConvChannel?.name || 'Zalo'}) đã mất kết nối hoặc hết hạn phiên đăng nhập.
                  </span>
                </div>
                <button
                  onClick={() => handleReconnectFromInbox(selectedConvChannel)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition shrink-0 cursor-pointer shadow-2xs flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" /> Kết nối lại ngay
                </button>
              </div>
            )}
            {loadingMessages && (!Array.isArray(messages) || messages.length === 0) ? (
              <ChatSkeletonLoader />
            ) : !Array.isArray(messages) || messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Sparkles className="w-10 h-10 text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-sm font-medium text-slate-600">Chưa có tin nhắn nào</p>
                <p className="text-xs text-slate-400">Gửi tin nhắn đầu tiên cho khách hàng bên dưới.</p>
              </div>
            ) : (
              (() => {
                const lastOutboundMsgId = [...(Array.isArray(messages) ? messages : [])].reverse().find((m) => m.direction === 'outbound')?.id;

                return (Array.isArray(messages) ? messages : []).map((msg) => (
                  <div
                    key={msg.id}
                    id={`msg-${msg.id}`}
                    className={`group/message relative flex items-end gap-2 transition-all duration-300 rounded-2xl ${msg.direction === 'outbound' ? 'flex-row-reverse ml-auto' : 'mr-auto'}`}
                  >
                    {/* Sender Avatar */}
                    {(() => {
                      const isOutbound = msg.direction === 'outbound';
                      const channelAvatar = selectedConvChannel?.avatarUrl || (selectedConvChannel as any)?.avatar || (selectedAccount as any)?.avatarUrl || (selectedAccount as any)?.avatar;
                      const customerAvatar = selectedConvData?.customer?.avatarUrl || selectedConvData?.avatarUrl || undefined;

                      const avatarSrc = isOutbound
                        ? channelAvatar
                        : (selectedConvData?.isGroup ? (msg.senderAvatar || customerAvatar) : (customerAvatar || msg.senderAvatar));

                      const avatarName = isOutbound
                        ? (msg.senderName || selectedConvChannel?.name || selectedAccount?.name || 'Shop')
                        : (msg.senderName || selectedConvData?.customer?.name || selectedConvData?.title || 'Khách hàng');

                      const letter = avatarName.trim().charAt(0).toUpperCase();

                      return (
                        <SafeAvatarImg
                          src={avatarSrc}
                          alt={avatarName}
                          className="w-7 h-7 rounded-full object-cover border border-slate-200 shadow-2xs shrink-0"
                          fallbackLetter={letter}
                          fallbackBg={isOutbound ? 'bg-violet-600' : 'bg-slate-400'}
                          title={avatarName}
                        />
                      );
                    })()}
                    <div className={`relative flex flex-col ${msg.direction === 'outbound' ? 'items-end' : 'items-start'} max-w-[70%] space-y-1`}>
                      {/* Hover Action Bar */}
                      <MessageActionBar
                        messageId={msg.id}
                        direction={msg.direction}
                        isPinned={msg.isPinned}
                        isRevoked={msg.isRevoked}
                        canDeleteMessage={canDeleteMessage}
                        onReply={() => {
                          setReplyToMessage(msg);
                          messageInputRef.current?.focus();
                        }}
                        onForward={() => {
                          setForwardingMessage(msg);
                          setForwardModalOpen(true);
                        }}
                        onPin={async () => {
                          if (!msg.isPinned && pinnedMessages.length >= 3) {
                            toast.error('Mỗi cuộc hội thoại chỉ được ghim tối đa 3 tin nhắn.');
                            return;
                          }
                          try {
                            const res = await FrontendInboxService.togglePinMessage(msg.id);
                            setMessages((prev) => prev.map((m) => m.id === msg.id ? { ...m, isPinned: res.isPinned } : m));
                            toast.success(res.isPinned ? 'Đã ghim tin nhắn' : 'Đã bỏ ghim');
                          } catch (err: unknown) {
                            toast.error(err instanceof Error ? err.message : 'Không thể ghim tin nhắn');
                          }
                        }}
                        onRevoke={async () => {
                          if (!confirm('Bạn có chắc muốn thu hồi tin nhắn này? Hành động này không thể hoàn tác.')) return;
                          try {
                            await FrontendInboxService.revokeMessage(msg.id);
                            toast.success('Đã thu hồi tin nhắn');
                          } catch { toast.error('Không thể thu hồi'); }
                        }}
                        onDelete={async () => {
                          if (!confirm('Bạn có chắc muốn xóa tin nhắn này?')) return;
                          try {
                            await FrontendInboxService.deleteMessage(msg.id);
                            toast.success('Đã xóa tin nhắn');
                          } catch { toast.error('Không thể xóa'); }
                        }}
                        onReact={async (emoji) => {
                          try {
                            await FrontendInboxService.reactToMessage(msg.id, emoji);
                          } catch { toast.error('Không thể thả cảm xúc'); }
                        }}
                      />

                      {/* Pin Badge */}
                      {msg.isPinned && (
                        <div className="flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 font-bold px-1">
                          <Pin className="w-3 h-3" /> Đã ghim
                        </div>
                      )}

                      {/* Sender Name & Timestamp Header */}
                      <div className="text-[10px] text-slate-400 px-1 italic flex items-center gap-1.5">
                        {msg.senderName && msg.direction === 'inbound' && (
                          <span className="font-bold text-slate-700 not-italic">{msg.senderName}</span>
                        )}
                        <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      {/* Reply-to Reference */}
                      {Boolean(msg.replyToId || (msg.metadata as any)?.replySnippet?.text) && (() => {
                        const replyMsg = Array.isArray(messages) && msg.replyToId ? messages.find((m) => m.id === msg.replyToId) : undefined;
                        const snippet = (msg.metadata as any)?.replySnippet;
                        if (!replyMsg && !snippet?.text) return null;

                        const isOutbound = msg.direction === 'outbound';
                        const replySenderLabel = replyMsg
                          ? (replyMsg.senderName || (replyMsg.direction === 'outbound' ? 'Bạn' : 'Khách'))
                          : (snippet?.senderName || 'Tin nhắn gốc');
                        const replyContentPreview = replyMsg
                          ? (replyMsg.content?.slice(0, 80) || (replyMsg.mediaUrl ? '📷 Hình ảnh' : ''))
                          : snippet?.text?.slice(0, 80);

                        return (
                          <button
                            type="button"
                            className={cn(
                              'w-full text-left rounded-lg px-3 py-2 mb-1.5 cursor-pointer transition-all',
                              'border-l-[3px] shadow-2xs',
                              isOutbound
                                ? 'bg-primary-50/90 dark:bg-primary-950/40 border-l-primary-500 dark:border-l-primary-400 hover:bg-primary-100 dark:hover:bg-primary-900/50'
                                : 'bg-slate-100/90 dark:bg-slate-700/60 border-l-blue-500 dark:border-l-blue-400 hover:bg-slate-200/80 dark:hover:bg-slate-700',
                            )}
                            onClick={() => {
                              if (msg.replyToId) {
                                const el = document.getElementById(`msg-${msg.replyToId}`);
                                if (el) {
                                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  el.classList.add('ring-2', 'ring-primary-400', 'ring-offset-1');
                                  setTimeout(() => el.classList.remove('ring-2', 'ring-primary-400', 'ring-offset-1'), 2000);
                                }
                              }
                            }}
                          >
                            <div className={cn(
                              'text-[11px] font-bold truncate flex items-center gap-1',
                              isOutbound
                                ? 'text-primary-700 dark:text-primary-300'
                                : 'text-blue-700 dark:text-blue-300',
                            )}>
                              <Reply className="w-3 h-3 shrink-0" />
                              {replySenderLabel}
                            </div>
                            <div className={cn(
                              'text-[11px] truncate leading-snug mt-0.5',
                              isOutbound
                                ? 'text-primary-800/80 dark:text-primary-200/80'
                                : 'text-slate-600 dark:text-slate-300',
                            )}>
                              {replyContentPreview || '...'}
                            </div>
                          </button>
                        );
                      })()}

                      {/* Revoked State */}
                      {msg.isRevoked ? (
                        <div className={`px-3.5 py-2.5 rounded-2xl text-xs italic w-fit max-w-full shadow-2xs ${msg.direction === 'outbound'
                          ? 'bg-primary-600/40 text-primary-200 rounded-br-xs'
                          : 'bg-slate-100 text-slate-400 border border-slate-200/80 rounded-bl-xs'
                          }`}>
                          <RotateCcw className="w-3 h-3 inline mr-1" />
                          Tin nhắn đã thu hồi
                        </div>
                      ) : (
                        <>
                          {/* 1. File Attachment (Word, Excel, PDF, HTML, TXT, Archive) */}
                          {msg.contentType === 'file' && msg.mediaUrl ? (
                            <FileMessageBubble
                              mediaUrl={msg.mediaUrl}
                              content={msg.content}
                              metadata={msg.metadata}
                              isOutbound={msg.direction === 'outbound'}
                            />
                          ) : msg.contentType === 'location' ? (
                            /* 2. Location Sharing */
                            <LocationMessageBubble
                              content={msg.content}
                              mediaUrl={msg.mediaUrl}
                              metadata={msg.metadata}
                              isOutbound={msg.direction === 'outbound'}
                            />
                          ) : msg.contentType === 'link' ||
                            (msg.contentType === 'contact' &&
                              (Boolean(msg.metadata?.href || msg.metadata?.url) ||
                                Boolean(
                                  msg.content &&
                                    (msg.content.includes('http://') || msg.content.includes('https://') || msg.content.includes('www.')) &&
                                    !msg.metadata?.phone &&
                                    !msg.metadata?.qrCodeUrl,
                                ))) ? (
                            /* 3. Link Message & Rich Preview Card (hỗ trợ cả tin nhắn cũ từng bị phân loại nhầm thành contact) */
                            <LinkMessageBubble
                              content={msg.content}
                              mediaUrl={msg.mediaUrl}
                              metadata={msg.metadata}
                              isOutbound={msg.direction === 'outbound'}
                            />
                          ) : msg.contentType === 'contact' ? (
                            /* 4. Business Card / Contact Sharing */
                            <ContactMessageBubble
                              content={msg.content}
                              metadata={msg.metadata}
                              isOutbound={msg.direction === 'outbound'}
                            />
                          ) : msg.contentType === 'sticker' ? (
                            /* 5. Zalo Sticker */
                            <StickerMessageBubble
                              mediaUrl={msg.mediaUrl}
                              metadata={msg.metadata}
                              onLoad={() => {
                                if (isNearBottomRef.current && !isPrependLoadingRef.current) {
                                  scrollToBottom('smooth');
                                }
                              }}
                            />
                          ) : (
                            /* 6. Standard Media & Text */
                            <>
                              {msg.mediaUrl && (
                                <img
                                  src={msg.mediaUrl}
                                  alt="Media Attachment"
                                  onLoad={() => {
                                    if (isNearBottomRef.current && !isPrependLoadingRef.current) {
                                      scrollToBottom('smooth');
                                    }
                                  }}
                                  className="max-w-xs max-h-60 rounded-2xl object-cover border border-slate-200 shadow-xs cursor-pointer hover:opacity-95 transition"
                                  onClick={() => setPreviewImage(msg.mediaUrl!)}
                                />
                              )}

                              {msg.content &&
                                msg.content.trim() !== '' &&
                                msg.content !== '[File/Hình ảnh]' &&
                                msg.content !== '[Hình ảnh/File]' &&
                                msg.content !== '[Sticker Zalo]' &&
                                !msg.content.startsWith('Danh thiếp:') &&
                                (!msg.mediaUrl || (msg.content !== msg.mediaUrl && !isImageUrl(msg.content))) && (
                                <div
                                  className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line break-words w-fit max-w-full shadow-2xs ${msg.direction === 'outbound'
                                    ? 'bg-primary-600 text-white rounded-br-xs font-normal'
                                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-xs font-normal'
                                    }`}
                                >
                                  <FormattedMessageText text={msg.content} isOutbound={msg.direction === 'outbound'} />
                                </div>
                              )}

                              {/* Inbound Message Translation Card — CHỈ render nếu khách hàng là người nước ngoài đã xác định */}
                              {isForeignCustomer &&
                                msg.direction === 'inbound' &&
                                msg.contentType === 'text' &&
                                msg.content &&
                                (!msg.mediaUrl || msg.content !== msg.mediaUrl) && (
                                  <MessageTranslationCard
                                    message={msg}
                                    onRetry={(id) => triggerManualRetry(id)}
                                    onChangeLanguage={handleOpenCustomerModal}
                                  />
                                )}

                              {/* Outbound Translation Audit Info */}
                              {msg.direction === 'outbound' &&
                                msg.outboundTranslationMode === 'TRANSLATED' &&
                                msg.originalContent && (
                                  <div className="text-[10px] text-slate-400 dark:text-slate-500 italic mt-0.5 px-1 select-none flex items-center gap-1">
                                    <span>Bản gốc (Tiếng Việt): &ldquo;{msg.originalContent}&rdquo;</span>
                                  </div>
                                )}

                              {/* AI Generated Badge */}
                              {msg.isAiGenerated && (
                                <div className="flex items-center gap-1 text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded-md border border-purple-200/60 w-fit mt-1">
                                  <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
                                  <span>Trợ lý AI</span>
                                </div>
                              )}
                            </>
                          )}
                        </>
                      )}

                      {/* Reactions Display */}
                      {msg.reactions && msg.reactions.length > 0 && (
                        <div className="flex items-center gap-0.5 flex-wrap mt-0.5">
                          {Object.entries(
                            msg.reactions.reduce<Record<string, number>>((acc, r) => {
                              acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                              return acc;
                            }, {}),
                          ).map(([emoji, count]) => (
                            <button
                              key={emoji}
                              onClick={async () => {
                                try { await FrontendInboxService.reactToMessage(msg.id, emoji); }
                                catch { /* silent */ }
                              }}
                              className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-full px-1.5 py-0.5 text-xs transition cursor-pointer"
                              title={msg.reactions?.filter((r) => r.emoji === emoji).map((r) => r.userName).join(', ')}
                            >
                              <span>{emoji}</span>
                              {count > 1 && <span className="text-[9px] text-slate-500 font-bold">{count}</span>}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Outbound Message Status Indicator — Phase 1.5 + UX fix:
                          - Success indicator (sending/sent/delivered/read) chỉ hiện trên
                            tin nhắn OUTBOUND MỚI NHẤT (Messenger/Telegram pattern) — tin
                            cũ hơn mặc định đã được xử lý xong, không cần nhắc lại.
                          - Failed badge + nút "Thử lại" LUÔN hiện trên MỌI tin failed
                            (kể cả không phải mới nhất) — nếu giữa chừng có 1 tin fail
                            user vẫn phải retry được, không bị mất nút. */}
                      {msg.direction === 'outbound' && msg.status && (
                        <div className="flex items-center gap-1 text-[10px] justify-end mt-0.5 px-1 select-none">
                          {/* Success indicators — chỉ trên latest outbound */}
                          {msg.id === lastOutboundMsgId && (
                            <>
                              {(msg.status === 'sending' || msg.status === 'pending') && (
                                <Loader2 className="w-3 h-3 text-slate-400 animate-spin" aria-label="Đang gửi" />
                              )}
                              {msg.status === 'sent' && (
                                <Check className="w-3.5 h-3.5 text-slate-400" aria-label="Đã gửi" />
                              )}
                              {msg.status === 'delivered' && (
                                <CheckCheck className="w-3.5 h-3.5 text-slate-400" aria-label="Đã nhận" />
                              )}
                              {msg.status === 'read' && (
                                <CheckCheck className="w-3.5 h-3.5 text-sky-500" aria-label="Đã đọc" />
                              )}
                            </>
                          )}
                          {/* failed: badge đỏ + nút Thử lại — LUÔN hiện trên mọi tin failed */}
                          {msg.status === 'failed' && (
                            <>
                              {msg.error?.includes('kết nối lại kênh') && (
                                <span className="text-red-500 text-right leading-tight max-w-[260px]">
                                  Token kênh đã hết hạn hoặc bị vô hiệu hóa. Vào Cài đặt → Tài khoản kênh để kết nối lại kênh.
                                </span>
                              )}
                              <div className="flex items-center gap-1 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                                <span className="text-red-600 font-bold flex items-center gap-0.5">
                                  <AlertCircle className="w-3 h-3 text-red-500" /> Gửi thất bại
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleSendMessage(undefined, msg.id)}
                                  className="text-[10px] text-red-700 underline font-bold hover:text-red-900 cursor-pointer ml-1"
                                >
                                  Thử lại
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ));
              })()
            )}
            {/* Animated Typing Indicator Bubble (Trợ lý AI đang soạn tin...) */}
            {typingMap[selectedConvId || '']?.isTyping && (
              <div className="flex items-end gap-2 justify-start animate-in fade-in slide-in-from-bottom-2 duration-200 py-1">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 text-white flex items-center justify-center shadow-xs shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                </div>
                <div className="bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-3.5 py-2.5 rounded-2xl rounded-bl-xs shadow-2xs flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-bounce" />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 ml-0.5">
                    Trợ lý AI đang soạn tin...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Message Input Box */}
          <div className="px-5 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 relative">
            {/* Floating Scroll-to-Bottom Button */}
            {showScrollBottom && (
              <div className="absolute -top-12 right-6 z-20 animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-auto">
                <button
                  type="button"
                  onClick={() => scrollToBottom('smooth')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 shadow-md hover:shadow-lg hover:bg-purple-50 dark:hover:bg-slate-700 transition-all active:scale-95 text-xs font-semibold cursor-pointer group"
                  title="Cuộn xuống tin nhắn mới nhất"
                >
                  <ChevronDown className="w-4 h-4 text-purple-600 dark:text-purple-400 group-hover:translate-y-0.5 transition-transform" />
                  <span>Tin mới nhất</span>
                  {newMessagesBelow > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 bg-purple-600 text-white text-[10px] font-bold rounded-full min-w-[18px] text-center shadow-xs">
                      {newMessagesBelow}
                    </span>
                  )}
                </button>
              </div>
            )}

            {/* AI Handover Alert Banner (hiện nổi bật khi AI bàn giao hội thoại sang nhân viên) */}
            {selectedConvId && handoverAlerts[selectedConvId] && (
              <div className="mb-2.5 p-3 rounded-2xl bg-gradient-to-r from-amber-50 via-rose-50 to-amber-50 border border-amber-300 shadow-sm flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-rose-900">
                      Trợ lý AI đã bàn giao hội thoại này cho nhân viên phụ trách (AI đã tạm tắt)
                    </div>
                    <div className="text-[11px] text-amber-900 leading-relaxed">
                      Lý do: {handoverAlerts[selectedConvId].reason}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setHandoverAlerts((prev) => {
                      const next = { ...prev };
                      delete next[selectedConvId];
                      return next;
                    })
                  }
                  className="text-amber-600 hover:text-amber-900 transition cursor-pointer p-0.5 shrink-0"
                  title="Đóng cảnh báo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* AI Suggestion Banner (L1 One-Click Review & Send) */}
            {aiSuggestion && aiSuggestion.conversationId === selectedConvId && (
              <div className="mb-2.5 p-3 rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/80 to-purple-50/90 border border-blue-200/90 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-150 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
                    <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400 animate-pulse" />
                    <span>Gợi ý trả lời từ AI {aiSuggestion.provider ? `(${aiSuggestion.provider.toUpperCase()})` : ''}</span>
                    {aiSuggestion.isHandover && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-300 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Cần người thật hỗ trợ
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setAiSuggestion(null)}
                    className="text-slate-400 hover:text-slate-600 transition cursor-pointer p-0.5"
                    title="Bỏ qua gợi ý"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-slate-800 leading-relaxed font-medium bg-white/80 p-2.5 rounded-xl border border-indigo-100/80">
                  {aiSuggestion.suggestion}
                </div>

                {/* Attached Product Cards preview if any */}
                {aiSuggestion.productCards && aiSuggestion.productCards.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto py-1">
                    {aiSuggestion.productCards.map((prod: any) => (
                      <div key={prod.id || prod.code} className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs shrink-0 shadow-2xs">
                        {prod.imageUrl && (
                          <img src={prod.imageUrl} alt={prod.name} className="w-6 h-6 rounded object-cover" />
                        )}
                        <span className="font-bold text-slate-800 truncate max-w-[140px]">{prod.name}</span>
                        <span className="font-bold text-primary-600 text-[11px]">{prod.price > 0 ? `${prod.price.toLocaleString('vi-VN')}đ` : 'Liên hệ'}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMessageInput(aiSuggestion.suggestion);
                      setAiSuggestion(null);
                      setTimeout(() => messageInputRef.current?.focus(), 0);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-white text-indigo-700 text-xs font-bold hover:bg-indigo-50 transition cursor-pointer shadow-2xs"
                  >
                    ✏️ Chèn vào ô soạn
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!selectedConvId) return;
                      try {
                        const sug = aiSuggestion.suggestion;
                        const cards = aiSuggestion.productCards;
                        setAiSuggestion(null);

                        // 1. Gửi tin nhắn trả lời đàm thoại của AI
                        await FrontendInboxService.sendMessage(
                          selectedConvId,
                          sug,
                          undefined,
                          'text',
                          undefined,
                          true,
                        );

                        // 2. Nếu có gợi ý sản phẩm, tự động gửi ảnh thật + thông tin chi tiết
                        if (cards && cards.length > 0) {
                          for (const prod of cards.slice(0, 2)) {
                            const formattedPrice = prod.price > 0 ? `${prod.price.toLocaleString('vi-VN')}đ` : 'Liên hệ';
                            const formattedOriginalPrice =
                              prod.originalPrice && prod.originalPrice > 0
                                ? `${prod.originalPrice.toLocaleString('vi-VN')}đ`
                                : null;

                            let productText = `📦 [Mã SP: ${prod.code}] ${prod.name}\n💰 Giá bán: ${formattedPrice}`;
                            if (formattedOriginalPrice) {
                              productText += ` (Giá gốc: ${formattedOriginalPrice})`;
                            }

                            if (prod.unlockFeatures && prod.unlockFeatures.length > 0) {
                              productText += `\n🔑 Mở khoá / Đặc điểm: ${prod.unlockFeatures.join(', ')}`;
                            }

                            if (prod.customAttributes && prod.customAttributes.length > 0) {
                              prod.customAttributes.forEach((attr: any) => {
                                if (attr.name && attr.value) {
                                  productText += `\n• ${attr.name}: ${attr.value}`;
                                }
                              });
                            }

                            const mainImage =
                              prod.imageUrls && prod.imageUrls.length > 0
                                ? prod.imageUrls[0]
                                : prod.imageUrl;

                            await FrontendInboxService.sendMessage(
                              selectedConvId,
                              productText,
                              mainImage || undefined,
                              mainImage ? 'image' : 'text',
                              undefined,
                              true,
                            );
                          }
                        }

                        toast.success('Đã duyệt và gửi câu trả lời AI thành công!');
                      } catch (err: any) {
                        toast.error('Lỗi gửi tin nhắn: ' + (err?.message || err));
                      }
                    }}
                    className="px-4 py-1.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer shadow-sm shadow-purple-500/20 flex items-center gap-1.5 active:scale-95"
                  >
                    <CheckCheck className="w-4 h-4" /> Gửi ngay (1-chạm)
                  </button>
                </div>
              </div>
            )}

            {/* Reply-to Banner */}
            {replyToMessage && (
              <div className="flex items-center gap-2 bg-primary-50 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-800 rounded-xl px-3 py-2 mb-2 animate-in fade-in slide-in-from-bottom-1 duration-100">
                <Reply className="w-4 h-4 text-primary-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-bold text-primary-600 dark:text-primary-400">
                    Trả lời {replyToMessage.senderName || (replyToMessage.direction === 'outbound' ? 'Bạn' : 'Khách')}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {replyToMessage.content || (replyToMessage.mediaUrl ? '[Hình ảnh/File]' : '')}
                  </div>
                </div>
                <button
                  onClick={() => setReplyToMessage(null)}
                  className="text-slate-400 hover:text-slate-600 transition cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {/* Popover gợi ý tin nhắn nhanh khi gõ `/` */}
            {slashMatch && matchingSlashReplies.length > 0 && (
              <div className="absolute left-5 right-5 bottom-full mb-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150 max-h-64 flex flex-col">
                <div className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider px-2 py-1 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 mb-1">
                  <span className="flex items-center gap-1">
                    <Zap className="w-3 h-3 text-amber-500 fill-amber-500" /> Gợi ý tin nhắn nhanh ({matchingSlashReplies.length})
                  </span>
                  <span className="text-[9px] font-mono text-slate-400">Click hoặc nhấn Enter để chọn</span>
                </div>
                <div className="overflow-y-auto space-y-1 p-1">
                  {matchingSlashReplies.map((item) => {
                    const processed = processQuickReplyVariables(
                      item.content,
                      selectedConvData?.customer,
                      selectedConvData?.title,
                    );
                    return (
                      <button
                        key={item.id || item.shortcut}
                        type="button"
                        onClick={() => {
                          const newInput = messageInput.replace(/\/([^\s]*)$/, processed);
                          setMessageInput(newInput);
                          setTimeout(() => messageInputRef.current?.focus(), 0);
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-primary-50 dark:hover:bg-slate-800 transition cursor-pointer flex flex-col min-w-0 border border-transparent hover:border-primary-200 group"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-primary-600 truncate">{item.title}</span>
                          <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200/50">
                            {item.shortcut}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 font-normal">
                          {processed}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Toolbar trên ô nhập tin nhắn */}
            <div className="flex items-center gap-1 mb-2 relative" ref={moreToolsRef}>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFile || isSelectedConvDisconnected}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer transition disabled:opacity-40 shrink-0"
                title="Đính kèm Ảnh/File (Upload Cloudflare R2)"
              >
                {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin text-primary-500" /> : <Paperclip className="w-4 h-4 text-slate-500" />}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFile || isSelectedConvDisconnected}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer transition disabled:opacity-40 shrink-0"
                title="Gửi hình ảnh"
              >
                <ImageIcon className="w-4 h-4 text-slate-500" />
              </button>

              {/* Nút chọn Emoji — Đặt bên phải Gửi ảnh */}
              <div className="relative">
                <button
                  onClick={() => setEmojiPickerOpen(!emojiPickerOpen)}
                  disabled={isSelectedConvDisconnected}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-40 shrink-0 ${emojiPickerOpen
                    ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60'
                    : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  title="Chọn biểu tượng cảm xúc"
                >
                  <Smile className="w-4 h-4" />
                </button>
                <EmojiPicker
                  isOpen={emojiPickerOpen}
                  onClose={() => setEmojiPickerOpen(false)}
                  onSelectEmoji={(emoji) => {
                    setMessageInput((prev) => prev + emoji);
                    messageInputRef.current?.focus();
                  }}
                />
              </div>

              {/* Nút Hẹn Giờ Gửi Tin Nhắn — Đặt bên phải Gửi ảnh, trước 3 chấm */}
              <button
                onClick={() => {
                  if (scheduledMessages.length >= 3) {
                    toast.error('Mỗi cuộc hội thoại chỉ được tạo tối đa 3 tin nhắn hẹn giờ đang chờ gửi.');
                    return;
                  }
                  setEditingScheduledMessage(null);
                  setScheduledModalOpen(true);
                }}
                disabled={!selectedConvId || isSelectedConvDisconnected}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition disabled:opacity-40 shrink-0 relative"
                title="Hẹn giờ gửi tin nhắn"
              >
                <Clock className="w-4 h-4 text-slate-500" />
                {scheduledMessages.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary-500 text-white text-[9px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
                    {scheduledMessages.length}
                  </span>
                )}
              </button>

              {/* More Options / Tools Button (...) — Đặt cạnh nút Gửi hình ảnh */}
              <div className="relative">
                <button
                  onClick={() => setMoreToolsOpen(!moreToolsOpen)}
                  disabled={isSelectedConvDisconnected}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-40 shrink-0 ${moreToolsOpen
                    ? 'bg-violet-100 text-violet-700 font-bold'
                    : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  title="Công cụ tiện ích mở rộng (...)"
                >
                  <MoreHorizontal className="w-4 h-4" />
                  {sendMode === 'translated' && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-primary-500" />
                  )}
                </button>

                {/* More Tools Popover Menu */}
                {moreToolsOpen && (
                  <div className="absolute left-0 bottom-9 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 tracking-wider uppercase px-2 py-1 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-violet-500" /> Tiện ích & Công cụ
                    </div>
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={handleOpenProductPicker}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        <Package className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                        <span className="truncate">Gửi thông tin sản phẩm</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRequestAiSuggestion}
                        disabled={loadingAiSuggestion}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-700 dark:text-purple-300 transition cursor-pointer flex items-center gap-2 text-xs font-semibold"
                      >
                        {loadingAiSuggestion ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600 shrink-0" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-purple-600 fill-purple-200 shrink-0" />
                        )}
                        <span className="truncate">Gợi ý trả lời bằng AI</span>
                      </button>
                    </div>

                    {/* Dịch tin nhắn đi — gom vào đây cho khung soạn tin gọn */}
                    {translationCtl.enabled && (
                      <TranslationMenuSection
                        ctl={translationCtl}
                        onOpenCustomerLanguageModal={handleOpenCustomerModal}
                        onDone={() => setMoreToolsOpen(false)}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Đường phân cách nhỏ */}
              <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-700 shrink-0 mx-1" />

              {/* Thanh cuộn ngang các Mẫu Trả Lời Nhanh thực từ DB */}
              <div className="flex-1 flex items-center gap-1.5 overflow-x-auto min-w-0 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {visibleQuickReplies.length > 0 ? (
                  visibleQuickReplies.map((item) => {
                    const processed = processQuickReplyVariables(
                      item.content,
                      selectedConvData?.customer,
                      selectedConvData?.title,
                    );
                    return (
                      <button
                        key={item.id || item.shortcut}
                        type="button"
                        disabled={isSelectedConvDisconnected}
                        onClick={() => {
                          setMessageInput((prev) => (prev ? `${prev} ${processed}` : processed));
                          messageInputRef.current?.focus();
                        }}
                        className="px-2.5 py-1 rounded-full bg-blue-50/90 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/80 border border-blue-200 dark:border-blue-800/80 text-xs font-bold text-blue-600 dark:text-blue-400 transition-all cursor-pointer shrink-0 flex items-center gap-1 shadow-2xs hover:shadow-xs active:scale-95 disabled:opacity-40"
                        title={`${item.title}: ${processed}`}
                      >
                        <Zap className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                        <span className="font-mono text-xs">{item.shortcut}</span>
                      </button>
                    );
                  })
                ) : (
                  <span className="text-[11px] text-slate-400 font-medium italic pl-1">
                    Chưa có mẫu trả lời nhanh
                  </span>
                )}
              </div>
            </div>

            {/* Dịch tin nhắn đi: tuỳ chọn nằm trong menu "…"; thanh này chỉ hiện khi đang gửi bản dịch / có bản xem trước */}
            <TranslationStatusBar ctl={translationCtl} />

            <div className="flex gap-2 items-center">
              <textarea
                ref={messageInputRef}
                rows={1}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  // Nếu popover gợi ý `/` đang mở và user bấm Tab hoặc Enter -> tự động chọn mẫu gợi ý đầu tiên
                  if (slashMatch && matchingSlashReplies.length > 0 && (e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) {
                    e.preventDefault();
                    const firstReply = matchingSlashReplies[0];
                    const processed = processQuickReplyVariables(
                      firstReply.content,
                      selectedConvData?.customer,
                      selectedConvData?.title,
                    );
                    const newInput = messageInput.replace(/\/([^\s]*)$/, processed);
                    setMessageInput(newInput);
                    return;
                  }

                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    // Chặn Enter 2 lần liên tiếp trong cùng 1 frame
                    if (sendingRef.current) return;
                    if (!isSelectedConvDisconnected && (messageInput.trim() || uploadingFile)) {
                      handleSendMessage();
                    }
                  }
                }}
                disabled={!selectedConvId || isSelectedConvDisconnected}
                placeholder={
                  isSelectedConvDisconnected
                    ? 'Tài khoản đã mất kết nối — Vui lòng kết nối lại để gửi tin nhắn...'
                    : selectedConvId
                      ? 'Nhập tin nhắn...'
                      : 'Chọn một cuộc hội thoại để chat'
                }
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500 text-xs focus:border-primary-400 focus:ring-2 focus:ring-primary-100 dark:focus:ring-primary-900/50 outline-none transition disabled:opacity-50 resize-none max-h-32 leading-relaxed"
              />
              <button
                onClick={() => {
                  // Chặn click 2 lần liên tiếp ngay cả khi `sending` state chưa flush
                  if (sendingRef.current) return;
                  handleSendMessage();
                  setTimeout(() => messageInputRef.current?.focus(), 0);
                }}
                disabled={!selectedConvId || sending || isSelectedConvDisconnected || (!messageInput.trim() && !uploadingFile)}
                className="w-10 h-10 rounded-full bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 transition cursor-pointer shadow-md disabled:opacity-40"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <SendHorizontal className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Right — Customer Info Sidebar (Có thể bật/tắt đóng mở) */}
        {showRightSidebar && (
          <>
            {/* Backdrop cho mobile & tablet (< 1280px) */}
            <div
              className="fixed inset-0 bg-black/40 z-40 xl:hidden animate-in fade-in duration-150"
              onClick={() => setShowRightSidebar(false)}
            />
            <div className="fixed inset-y-0 right-0 z-50 w-[85vw] max-w-[340px] shadow-2xl xl:static xl:w-[300px] xl:shadow-none xl:z-auto border-l border-slate-200 bg-white dark:bg-slate-900 shrink-0 overflow-y-auto animate-in slide-in-from-right duration-200 flex flex-col">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-bold text-xs text-slate-800 dark:text-slate-200">Thông tin hội thoại</span>
                <button
                  onClick={() => setShowRightSidebar(false)}
                  className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  title="Đóng thông tin"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedConvData ? (
                <>
                  {/* Header Info */}
                  <div className="flex flex-col items-center py-5 border-b border-slate-100 px-4">
                    {selectedConvData.avatarUrl ? (
                      <img
                        src={selectedConvData.avatarUrl}
                        alt={selectedConvData.title || ''}
                        className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow-sm"
                      />
                    ) : (
                      <div
                        className={`w-16 h-16 rounded-full ${selectedConvData.isGroup ? 'bg-violet-600' : 'bg-primary-500'
                          } flex items-center justify-center text-white text-xl font-bold`}
                      >
                        {selectedConvData.isGroup ? <Users className="w-8 h-8" /> : (selectedConvData.customer?.name || selectedConvData.title || 'K').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <h3 className="font-bold text-sm text-slate-800 mt-2.5 text-center flex items-center justify-center gap-1.5">
                      <span className="truncate">{selectedConvData.customer?.name || selectedConvData.title || (selectedConvData.isGroup ? 'Nhóm Chat' : 'Khách hàng')}</span>
                      {!selectedConvData.isGroup && (
                        <button
                          onClick={handleOpenCustomerModal}
                          className="text-slate-400 hover:text-primary-600 transition cursor-pointer p-0.5"
                          title="Chỉnh sửa thông tin khách hàng"
                        >
                          <User className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold mt-1">
                      Nền tảng: {selectedConvData.platform} {selectedConvData.isGroup ? '(Nhóm)' : '(Cá nhân)'}
                    </span>
                    {/* P2 (Gộp khách hàng đa kênh) — khách này là 1 định danh đã gộp
                      từ nhiều kênh khác, nhân viên cần biết để không nhầm là 2 khách riêng. */}
                    {!!selectedConvData.customer?.mergedCount && selectedConvData.customer.mergedCount > 0 && (
                      <span
                        className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold mt-1.5"
                        title={`Khách này đã được gộp từ ${selectedConvData.customer.mergedCount} kênh/tài khoản khác`}
                      >
                        <Merge className="w-3 h-3" />
                        Đã gộp {selectedConvData.customer.mergedCount} kênh
                      </span>
                    )}
                  </div>

                  {/* Tag Assignment Box */}
                  <div className="p-4 border-b border-slate-100 space-y-2">
                    <p className="text-xs font-bold text-slate-700">Nhãn cuộc hội thoại:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {filterTagsByChannel(tagMap, selectedConvData.channelId).map((tag) => {
                        const isSelected = (selectedConvData.tagIds || []).includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            onClick={() => handleToggleTagOnConv(selectedConvData.id, tag.id)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 border ${isSelected
                              ? 'bg-slate-800 text-white border-slate-800 shadow-2xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: tag.color }}
                            />
                            {tag.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Accordion Lịch sử bàn giao & Ghi chú */}
                  {convHistory.length > 0 && (
                    <div className="p-3.5 border-b border-slate-100 bg-slate-50/50">
                      <button
                        onClick={() => setOpenHistoryAccordion(!openHistoryAccordion)}
                        className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <ArrowRightLeft className="w-4 h-4 text-primary-500" />
                          <span>Lịch sử bàn giao & Ghi chú</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-primary-100 text-primary-700 text-[10px] font-bold">
                            {convHistory.length}
                          </span>
                        </div>
                        {openHistoryAccordion ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </button>

                      {openHistoryAccordion && (
                        <div className="mt-2.5 space-y-2 max-h-[220px] overflow-y-auto pr-1">
                          {convHistory.map((item, idx) => {
                            const actionLabel =
                              item.action === 'ASSIGN'
                                ? 'Gán việc'
                                : item.action === 'REASSIGN'
                                  ? 'Chuyển việc'
                                  : item.action === 'SELF_CLAIM'
                                    ? 'Tự nhận'
                                    : item.action === 'UNASSIGN'
                                      ? 'Bỏ gán'
                                      : item.action === 'AI_HANDOVER'
                                        ? 'AI bàn giao'
                                        : item.action;
                            return (
                              <div
                                key={item.id || idx}
                                className={`p-2.5 rounded-xl bg-white border shadow-2xs space-y-1 text-left ${
                                  item.action === 'AI_HANDOVER' ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200/80'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 text-[11px]">
                                  <span className="font-bold text-slate-800 truncate">
                                    {item.fromUserName ? `${item.fromUserName} ➔ ` : ''}
                                    {item.toUserName || (item.toUserId ? 'Nhân viên' : 'Chưa gán')}
                                  </span>
                                  <span
                                    className={`px-1.5 py-0.2 rounded font-bold text-[9px] shrink-0 ${
                                      item.action === 'AI_HANDOVER'
                                        ? 'bg-rose-100 text-rose-700'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {actionLabel}
                                  </span>
                                </div>
                                {item.reason && (
                                  <div className="p-1.5 rounded-lg bg-primary-50/70 border border-primary-100 text-[11px] text-slate-700 font-semibold leading-relaxed">
                                    📝 “{item.reason}”
                                  </div>
                                )}
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {new Date(item.createdAt).toLocaleString('vi-VN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    day: '2-digit',
                                    month: '2-digit',
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Accordion Zalo-Style Attachments (Ảnh/Video, File, Link) */}
                  <div className="divide-y divide-slate-100">
                    {/* 1. Accordion Ảnh/Video */}
                    <div className="p-3.5">
                      <button
                        onClick={() => setOpenImages(!openImages)}
                        className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <ImageIcon className="w-4 h-4 text-violet-500" />
                          <span>Ảnh / Video</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                            {imageMessages.length}
                          </span>
                        </div>
                        {openImages ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </button>

                      {openImages && (
                        <div className="mt-2.5">
                          {imageMessages.length === 0 ? (
                            <p className="text-[11px] text-slate-400 italic py-1">Chưa có ảnh/video nào</p>
                          ) : (
                            <>
                              <div className="grid grid-cols-4 gap-1.5">
                                {(showAllImages ? imageMessages : imageMessages.slice(0, 8)).map((imgMsg) => (
                                  <img
                                    key={imgMsg.id}
                                    src={imgMsg.mediaUrl!}
                                    alt="Attachment"
                                    onClick={() => setPreviewImage(imgMsg.mediaUrl!)}
                                    className="w-full h-14 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-80 transition shadow-2xs"
                                  />
                                ))}
                              </div>
                              {imageMessages.length > 8 && (
                                <button
                                  onClick={() => setShowAllImages(!showAllImages)}
                                  className="w-full py-1 text-center text-[11px] font-bold text-primary-600 hover:bg-primary-50 rounded-lg transition mt-2 cursor-pointer"
                                >
                                  {showAllImages ? 'Thu gọn' : `Xem tất cả (${imageMessages.length})`}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 2. Accordion File đính kèm */}
                    <div className="p-3.5">
                      <button
                        onClick={() => setOpenFiles(!openFiles)}
                        className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-sky-500" />
                          <span>File đính kèm</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                            {fileMessages.length}
                          </span>
                        </div>
                        {openFiles ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </button>

                      {openFiles && (
                        <div className="mt-2.5">
                          {fileMessages.length === 0 ? (
                            <p className="text-[11px] text-slate-400 italic py-1">Chưa có file đính kèm nào</p>
                          ) : (
                            <div className="space-y-1.5">
                              {fileMessages.map((fileMsg) => {
                                const rawUrl = fileMsg.mediaUrl?.split('?')[0].split('#')[0] || '';
                                const rawFileName = (fileMsg.metadata as any)?.fileName || (fileMsg.content && fileMsg.content.length < 100 && !fileMsg.content.includes('\n') ? fileMsg.content : '') || rawUrl.split('/').pop() || 'File đính kèm';
                                let fileName = rawFileName;
                                try { fileName = decodeURIComponent(rawFileName); } catch {}
                                const hasDot = fileName.includes('.');
                                const extCandidate = hasDot ? fileName.split('.').pop() || '' : '';
                                const ext = (extCandidate && extCandidate.length <= 5 && /^[a-zA-Z0-9]+$/.test(extCandidate) ? extCandidate : 'FILE').toUpperCase();

                                return (
                                  <div key={fileMsg.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/70 hover:bg-slate-100 transition overflow-hidden">
                                    <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                                      <span className="px-1.5 py-0.5 rounded bg-primary-100 text-primary-700 text-[9px] font-extrabold shrink-0 max-w-[42px] truncate">
                                        {ext}
                                      </span>
                                      <span className="text-[11px] font-semibold text-slate-700 truncate min-w-0 flex-1 block" title={fileName}>
                                        {fileName}
                                      </span>
                                    </div>
                                    <a
                                      href={fileMsg.mediaUrl!}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-1 text-slate-400 hover:text-primary-600 transition shrink-0"
                                      title="Tải xuống"
                                    >
                                      <Download className="w-3.5 h-3.5" />
                                    </a>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* 3. Accordion Link liên kết */}
                    <div className="p-3.5">
                      <button
                        onClick={() => setOpenLinks(!openLinks)}
                        className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Link2 className="w-4 h-4 text-emerald-500" />
                          <span>Link liên kết</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                            {extractedLinks.length}
                          </span>
                        </div>
                        {openLinks ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                      </button>

                      {openLinks && (
                        <div className="mt-2.5">
                          {extractedLinks.length === 0 ? (
                            <p className="text-[11px] text-slate-400 italic py-1">Chưa có link nào</p>
                          ) : (
                            <div className="space-y-1.5">
                              {extractedLinks.map((linkItem) => (
                                <a
                                  key={linkItem.id}
                                  href={linkItem.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/70 hover:bg-primary-50 transition group"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Globe className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary-500 shrink-0" />
                                    <div className="flex flex-col min-w-0">
                                      <span className="text-[11px] font-bold text-slate-800 truncate group-hover:text-primary-600">
                                        {linkItem.domain}
                                      </span>
                                      <span className="text-[9px] text-slate-400 truncate">{linkItem.url}</span>
                                    </div>
                                  </div>
                                  <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-primary-500 shrink-0" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-10 text-slate-400 px-4">
                  <Info className="w-8 h-8 text-slate-300 mx-auto mb-1 stroke-[1.5]" />
                  <p className="text-xs font-semibold text-slate-600">Chưa chọn hội thoại</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      {/* Trash Management Modal */}
      {showTrashModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-100 max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-red-500 text-white flex items-center justify-center font-bold shadow-xs">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">Thùng rác & Khôi phục cuộc hội thoại</h3>
                  <p className="text-xs text-slate-500">Khôi phục về vị trí cũ hoặc Xóa vĩnh viễn dữ liệu khỏi hệ thống</p>
                </div>
              </div>
              <button
                onClick={() => setShowTrashModal(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingTrash ? (
                <div className="py-12 flex items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                  <span className="text-xs">Đang tải danh sách thùng rác...</span>
                </div>
              ) : trashItems.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Trash2 className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
                  <p className="text-sm font-semibold text-slate-600">Thùng rác trống</p>
                  <p className="text-xs text-slate-400">Không có cuộc hội thoại nào bị xóa mềm.</p>
                </div>
              ) : (
                trashItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-sm shrink-0 border border-slate-200">
                        {(item.customer?.name || item.title || 'K').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-800 truncate">{item.customer?.name || item.title || 'Khách hàng'}</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                            {item.platform}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate mt-0.5">{item.lastMessageText || 'Chưa có tin nhắn'}</p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleRestoreConv(item.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Khôi phục
                      </button>
                      <button
                        onClick={() => setConfirmHardDeleteConvId(item.id)}
                        className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Xóa vĩnh viễn
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center text-xs text-slate-500">
              <span>Tổng số mục: <b>{trashItems.length}</b></span>
              <button
                onClick={() => setShowTrashModal(false)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hard Delete Confirm Modal */}
      {confirmHardDeleteConvId && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-100 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-800 text-lg">Xác nhận Xóa Vĩnh Viễn?</h4>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              Hành động này sẽ <strong>XÓA SẠCH VĨNH VIỄN</strong> toàn bộ dữ liệu cuộc hội thoại, lịch sử tin nhắn và khách hàng liên quan khỏi cơ sở dữ liệu.
              <br />
              <span className="text-red-600 font-bold">Thao tác này KHÔNG THỂ KHÔI PHỤC!</span>
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setConfirmHardDeleteConvId(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer transition"
              >
                Hủy bỏ
              </button>
              <button
                onClick={() => handleHardDeleteConv(confirmHardDeleteConvId)}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer transition shadow-xs"
              >
                Xóa vĩnh viễn ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal chuyển conversation cho nhân viên khác */}
      {reassignConv && (
        <ReassignModal
          conv={reassignConv}
          currentUserId={currentUser?.id}
          currentRole={currentRole}
          onClose={() => setReassignConv(null)}
          onSubmit={(assigneeUserId, reason) => handleReassign(reassignConv.id, assigneeUserId, reason)}
        />
      )}

      {/* Product Picker Modal */}
      {isProductPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsProductPickerOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200 dark:border-slate-800 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold shadow-xs">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Chọn sản phẩm gửi cho khách hàng</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Danh sách sản phẩm lưu trong cơ sở dữ liệu thực</p>
                </div>
              </div>
              <button
                onClick={() => setIsProductPickerOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm theo tên sản phẩm hoặc mã SP (vd: SP001)..."
                  value={productSearchQuery}
                  onChange={(e) => setProductSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100 dark:bg-slate-800 dark:text-slate-100 transition"
                />
              </div>
            </div>

            {/* Product List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3 min-h-[300px]">
              {loadingProducts ? (
                <div className="py-12 flex items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                  <span className="text-xs font-semibold">Đang tải danh sách sản phẩm...</span>
                </div>
              ) : productsList.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-2">
                  <Package className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Không có sản phẩm nào</p>
                  <p className="text-xs text-slate-400">Bạn chưa tạo sản phẩm nào trong hệ thống.</p>
                </div>
              ) : (
                productsList
                  .filter((p) => {
                    if (!productSearchQuery.trim()) return true;
                    const q = productSearchQuery.toLowerCase();
                    return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
                  })
                  .map((prod) => {
                    const img = (prod.imageUrls && prod.imageUrls.length > 0) ? prod.imageUrls[0] : prod.imageUrl;
                    return (
                      <div
                        key={prod.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/60 hover:border-primary-300 transition"
                      >
                        <div className="w-14 h-14 rounded-lg bg-slate-100 dark:bg-slate-700 overflow-hidden shrink-0 border border-slate-200 dark:border-slate-600 flex items-center justify-center">
                          {img ? (
                            <img src={img} alt={prod.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-6 h-6 text-slate-400" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-mono font-bold">
                              {prod.code}
                            </span>
                            {prod.isFeatured && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[9px] font-bold">
                                AI Ưu tiên
                              </span>
                            )}
                          </div>
                          <h5 className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate mt-0.5">
                            {prod.name}
                          </h5>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-extrabold text-xs text-emerald-600 dark:text-emerald-400">
                              {prod.price > 0 ? `${prod.price.toLocaleString('vi-VN')}đ` : 'Liên hệ'}
                            </span>
                            {prod.originalPrice && prod.originalPrice > 0 ? (
                              <span className="text-[11px] text-slate-400 line-through">
                                {prod.originalPrice.toLocaleString('vi-VN')}đ
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <button
                          onClick={() => handleSendProduct(prod)}
                          className="px-3 py-1.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white font-bold text-xs cursor-pointer shadow-xs transition shrink-0 flex items-center gap-1"
                        >
                          <SendHorizontal className="w-3.5 h-3.5" /> Gửi
                        </button>
                      </div>
                    );
                  })
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex justify-end">
              <button
                onClick={() => setIsProductPickerOpen(false)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scheduled Message Modal (Popup nhập tin nhắn hẹn giờ) */}
      {selectedConvId && (
        <ScheduledMessageModal
          isOpen={scheduledModalOpen}
          onClose={() => {
            setScheduledModalOpen(false);
            setEditingScheduledMessage(null);
          }}
          conversationId={selectedConvId}
          editItem={editingScheduledMessage}
          onSuccess={() => {
            setScheduledModalOpen(false);
            setEditingScheduledMessage(null);
            if (selectedConvId) fetchScheduledMessages(selectedConvId);
          }}
        />
      )}

      {/* Forward Message Modal */}
      <ForwardMessageModal
        isOpen={forwardModalOpen}
        onClose={() => { setForwardModalOpen(false); setForwardingMessage(null); }}
        message={forwardingMessage}
        conversations={conversations}
        currentConversationId={selectedConvId || undefined}
      />

      {/* Reusable Customer Detail & Notes Modal (cho chat đơn 1:1) */}
      <CustomerDetailModal
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        customer={activeCustomer}
        channelId={selectedConvData?.channelId}
        channelName={selectedConvChannel?.name}
        platform={selectedConvData?.platform}
        canMerge={currentRole === 'orgadmin' || currentRole === 'manager'}
        onSuccess={async (updatedCust, tagIds) => {
          if (!selectedConvData) return;
          // Đồng bộ nhãn cho hội thoại
          await TagService.assignToConversation(selectedConvData.id, { tagIds });

          // Cập nhật state conversations
          setConversations((prev) =>
            prev.map((c) =>
              c.id === selectedConvData.id
                ? {
                  ...c,
                  title: updatedCust.name || c.title,
                  tagIds,
                  customer: {
                    ...(c.customer as any),
                    name: updatedCust.name,
                    phone: updatedCust.phone,
                    tagIds,
                    notes: updatedCust.notes,
                    preferredLanguage: updatedCust.preferredLanguage,
                    languageSource: updatedCust.languageSource,
                    countryCode: updatedCust.countryCode,
                  },
                }
                : c,
            ),
          );
        }}
      />

      {/* Modal Tạo Đơn Hàng từ Inbox */}
      <CreateOrderModal
        isOpen={isCreateOrderModalOpen}
        onClose={() => setIsCreateOrderModalOpen(false)}
        conversation={selectedConvData}
        customer={activeCustomer}
        onOrderCreated={(newOrder) => {
          // Gửi thông báo đơn hàng chốt thành công trong giao diện
          toast.success(`Đơn hàng #${newOrder.orderCode} đã lưu vào danh sách đơn hàng.`);
        }}
      />
    </>
  );
}

// ─── Reassign Modal ─────────────────────────────────────────

function ReassignModal({
  conv,
  currentUserId,
  currentRole,
  onClose,
  onSubmit,
}: {
  conv: ConversationItem;
  currentUserId?: string;
  currentRole: string;
  onClose: () => void;
  onSubmit: (assigneeUserId: string | null, reason?: string) => void;
}) {
  const [staffList, setStaffList] = useState<Array<{
    id: string;
    username: string;
    email: string;
    displayName: string | null;
    avatarUrl: string | null;
    role: 'orgadmin' | 'manager' | 'staff';
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  // Staff bắt buộc ghi lý do khi chủ động chuyển hội thoại của mình cho người khác
  // (P0 — tránh chuyển vô cớ / đá trách nhiệm). OrgAdmin/Manager không bị ép.
  const [reason, setReason] = useState('');
  const requireReason = currentRole === 'staff';
  const reasonMissing = requireReason && !reason.trim();

  // Load danh sách staff + manager trong tenant, lọc theo channel của conversation
  // để chỉ hiển thị người có quyền nhận hội thoại này (deny-by-default channel access).
  useEffect(() => {
    let mounted = true;
    StaffService.list({ status: 'active', channelId: conv.channelId })
      .then((list) => {
        if (!mounted) return;
        // Loại bỏ OrgAdmin khỏi danh sách chuyển — họ đã full quyền, không pick hộ.
        setStaffList(list.filter((s) => s.role !== 'orgadmin'));
      })
      .catch(() => undefined)
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [conv.channelId]);

  const filtered = staffList.filter((s) => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.username.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.displayName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSelect = async (userId: string) => {
    if (reasonMissing) return;
    setSubmitting(true);
    try {
      await onSubmit(userId, reason.trim() || undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnassign = async () => {
    if (reasonMissing) return;
    setSubmitting(true);
    try {
      await onSubmit(null, reason.trim() || undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl shadow-slate-900/20 border border-slate-200 w-full max-w-[480px] max-h-[80vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center">
              <ArrowRightLeft className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-slate-800">Chuyển hội thoại</h2>
              <p className="text-[11px] text-slate-500">
                Hiện tại: <strong>{conv.assignee?.displayName || conv.assignee?.username || '—'}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 py-3 border-b border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên, username, email..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
            />
          </div>
        </div>

        {/* Lý do chuyển việc & Ghi chú bàn giao */}
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] font-bold text-slate-700 block">
              Lý do chuyển / Ghi chú bàn giao {requireReason && <span className="text-red-500">*</span>}
            </label>
            <span className="text-[10px] text-slate-400 font-semibold">Chỉ hiển thị nội bộ</span>
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="VD: Khách cần hỗ trợ kỹ thuật, khách yêu cầu báo giá..."
            rows={2}
            maxLength={500}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition resize-none bg-white"
          />
          {/* Quick chips */}
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {[
              'Khách hỏi kỹ thuật chuyên sâu',
              'Khách khiếu nại',
              'Khách cần gặp quản lý',
              'Đổi ca trực',
              'Đã tư vấn, nhờ hỗ trợ chốt đơn',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setReason((prev) => (prev ? `${prev} - ${chip}` : chip))}
                className="text-[10px] px-2 py-0.5 rounded-md bg-slate-200/70 hover:bg-primary-100 hover:text-primary-700 text-slate-600 font-medium transition cursor-pointer"
              >
                + {chip}
              </button>
            ))}
          </div>
          {requireReason && (
            <p className="text-[10px] text-slate-400 mt-1">Bắt buộc nhập đối với nhân viên để người nhận nắm ngữ cảnh.</p>
          )}
        </div>

        {/* Staff list */}
        <div className="flex-1 overflow-y-auto px-2 py-2 min-h-[200px]">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-xs">Đang tải danh sách nhân viên...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-10 text-slate-400">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs">Không tìm thấy nhân viên phù hợp</p>
            </div>
          ) : (
            filtered.map((s) => {
              const isCurrent = s.id === conv.assignee?.id;
              const isMe = s.id === currentUserId;
              const roleColor =
                s.role === 'manager'
                  ? 'bg-violet-500 text-white'
                  : 'bg-slate-500 text-white';
              const roleLabel = s.role === 'manager' ? 'Quản lý' : 'Nhân viên';
              const initials = (s.displayName || s.username).charAt(0).toUpperCase();
              return (
                <button
                  key={s.id}
                  onClick={() => handleSelect(s.id)}
                  disabled={submitting || isCurrent || reasonMissing}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition text-left mb-1 ${isCurrent
                    ? 'bg-slate-50 opacity-50 cursor-not-allowed'
                    : 'hover:bg-primary-50 cursor-pointer disabled:opacity-60 disabled:cursor-wait'
                    }`}
                  title={
                    isCurrent
                      ? 'Người này đang giữ hội thoại'
                      : reasonMissing
                        ? 'Vui lòng nhập lý do trước khi chuyển'
                        : `Chuyển cho ${s.displayName || s.username}`
                  }
                >
                  <SafeAvatarImg
                    src={s.avatarUrl}
                    alt={s.displayName || s.username}
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                    fallbackLetter={initials}
                    fallbackBg={s.role === 'manager' ? 'bg-violet-500' : 'bg-slate-500'}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs text-slate-800 truncate">
                        {s.displayName || s.username}
                      </span>
                      {isMe && (
                        <span className="px-1.5 py-0.2 rounded bg-cyan-100 text-cyan-700 text-[9px] font-bold">
                          Bạn
                        </span>
                      )}
                      {isCurrent && (
                        <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-700 text-[9px] font-bold">
                          Đang giữ
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 truncate block">
                      @{s.username} · {s.email}
                    </span>
                  </div>
                  <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${roleColor}`}>
                    {roleLabel}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer — nút bỏ gán (chỉ OrgAdmin/Manager thấy) */}
        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="text-[10px] text-slate-500 italic">
            Chỉ nhân viên trong tenant có thể nhận hội thoại.
          </div>
          <div className="flex items-center gap-2">
            {currentRole !== 'staff' && (
              <button
                onClick={handleUnassign}
                disabled={submitting || !conv.assignee}
                className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-700 hover:bg-amber-50 text-xs font-bold cursor-pointer flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Bỏ gán — chuyển về trạng thái chưa ai nhận"
              >
                <UserMinus className="w-3 h-3" />
                Bỏ gán
              </button>
            )}
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
