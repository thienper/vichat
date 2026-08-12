'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { getInboxSocket, disconnectInboxSocket } from '@/lib/socket';
import {
  Search, CheckCheck, Pin, Image as ImageIcon, FileText, Link2,
  Paperclip, SendHorizontal, Info, Tag as TagIcon, ChevronDown, ChevronUp, Check, Layers, Sparkles, Loader2,
  Volume2, VolumeX, Users, MoreHorizontal, PanelRightClose, PanelRightOpen, Download, ExternalLink, Globe, X,
  WifiOff, QrCode, Lock, AlertTriangle, AlertCircle, Trash2, RotateCcw, Zap, ShoppingCart, Package
} from 'lucide-react';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import { QuickReplyService, QuickReply } from '@/services/quick-reply.service';
import { ProductService, Product } from '@/services/product.service';
import {
  FrontendInboxService,
  ConversationItem,
  MessageItem,
} from '@/services/inbox.service';

const tagsList = [
  { id: 'quoted', label: 'Đã báo giá', color: 'bg-amber-500' },
  { id: 'closed', label: 'Đã chốt', color: 'bg-emerald-500' },
  { id: 'contacted', label: 'Đã liên hệ', color: 'bg-cyan-500' },
  { id: 'new', label: 'Khách mới', color: 'bg-blue-500' },
  { id: 'lost', label: 'Mất', color: 'bg-red-500' },
  { id: 'vip', label: 'VIP', color: 'bg-purple-500' },
];

const quickReplyTemplates = [
  {
    shortcut: '/chao',
    title: 'Xin chào khách hàng',
    text: 'Xin chào quý khách! VieChat có thể hỗ trợ thông tin gì cho bạn ạ?',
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
  zalo: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Zalo', color: 'bg-emerald-500' },
  telegram: { bg: 'bg-sky-100', text: 'text-sky-700', label: 'Telegram', color: 'bg-sky-500' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook', color: 'bg-indigo-500' },
  fb_official: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Facebook', color: 'bg-blue-500' },
};

function SafeAvatarImg({
  src,
  alt,
  className,
  fallbackLetter,
  fallbackBg = 'bg-slate-400',
  title,
}: {
  src?: string | null;
  alt: string;
  className: string;
  fallbackLetter: string;
  fallbackBg?: string;
  title?: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (!src || imgError) {
    return (
      <div
        className={`${className} ${fallbackBg} flex items-center justify-center text-white font-bold shrink-0 shadow-2xs select-none`}
        title={title || alt}
      >
        {fallbackLetter}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      title={title || alt}
      onError={() => setImgError(true)}
    />
  );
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

  // Xóa khoảng trắng thừa nếu biến bị rỗng
  result = result.replace(/  +/g, ' ').trim();

  return result;
}

export default function InboxPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramConvId = searchParams?.get('convId') || null;
  const paramCustomerId = searchParams?.get('customerId') || null;
  const paramRemoteId = searchParams?.get('remoteId') || null;

  // Accounts / Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);

  // Quick Replies State
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);

  // Conversations State
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);

  // Messages State
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  // UI Sidebar & Accordion State
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [openImages, setOpenImages] = useState(true);
  const [openFiles, setOpenFiles] = useState(true);
  const [openLinks, setOpenLinks] = useState(true);
  const [showAllImages, setShowAllImages] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Trash & Soft Delete State
  const [showTrashModal, setShowTrashModal] = useState(false);
  const [trashItems, setTrashItems] = useState<ConversationItem[]>([]);
  const [loadingTrash, setLoadingTrash] = useState(false);
  const [confirmHardDeleteConvId, setConfirmHardDeleteConvId] = useState<string | null>(null);

  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [actionMenuConvId, setActionMenuConvId] = useState<string | null>(null);
  const [showTagSubmenu, setShowTagSubmenu] = useState(false);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);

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

  // Refs
  const accountRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const moreToolsRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);

  // Cuộn xuống dưới cùng của khung chat
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior,
      });
    } else if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior });
    }
  }, []);

  // Tải danh sách kênh chat đã kết nối
  const loadChannels = useCallback(async () => {
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    }
  }, []);

  // Tải danh sách trả lời nhanh thực từ DB
  const loadQuickReplies = useCallback(async () => {
    try {
      const data = await QuickReplyService.getQuickReplies();
      setQuickReplies(data);
    } catch (err) {
      console.error('Lỗi khi tải trả lời nhanh:', err);
    }
  }, []);

  // Tải danh sách cuộc hội thoại (luôn luôn tải 'all' về client để lọc tức thì 0ms)
  const loadConversations = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoadingConvs(true);
    try {
      const data = await FrontendInboxService.getConversations(
        'all',
        'all',
        '',
        'all',
      );
      setConversations(data);

      // Tự chọn hội thoại phù hợp từ URL query params (convId / remoteId / customerId) hoặc hội thoại đầu tiên
      setSelectedConvId((prev) => {
        let matched: ConversationItem | undefined;
        if (paramConvId) {
          matched = data.find((c) => c.id === paramConvId);
        }
        if (!matched && paramRemoteId) {
          matched = data.find((c) => c.remoteId === paramRemoteId);
        }
        if (!matched && paramCustomerId) {
          matched = data.find((c) => c.customerId === paramCustomerId || c.customer?.id === paramCustomerId);
        }

        if (matched) return matched.id;
        if (!prev && data.length > 0) return data[0].id;
        return prev;
      });
    } catch (err) {
      console.error('Lỗi khi tải cuộc hội thoại:', err);
    } finally {
      if (!isSilent) setLoadingConvs(false);
    }
  }, [paramConvId, paramRemoteId, paramCustomerId]);

  // Lọc danh sách cuộc hội thoại tức thì trên client-side (0ms latency, không gọi API, không nhảy spinner)
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      // 1. Lọc theo Kênh / Tài khoản kết nối
      if (selectedAccountId !== 'all' && c.channelId !== selectedAccountId) {
        return false;
      }
      // 2. Lọc theo Tab (Chưa đọc, Ghim, Nhóm)
      if (activeTab === 'unread' && !c.unreadCount) return false;
      if (activeTab === 'pinned' && !c.isPinned) return false;
      if (activeTab === 'group' && !c.isGroup) return false;

      // 3. Lọc theo Nhãn (Tags)
      if (selectedTagIds.length > 0) {
        const convTags = c.tags || [];
        if (!selectedTagIds.some((t) => convTags.includes(t))) return false;
      }

      // 4. Lọc theo Từ khóa tìm kiếm
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const name = (c.customer?.name || c.title || '').toLowerCase();
        const msg = (c.lastMessageText || '').toLowerCase();
        const remoteId = (c.remoteId || '').toLowerCase();
        if (!name.includes(q) && !msg.includes(q) && !remoteId.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [conversations, selectedAccountId, activeTab, selectedTagIds, searchQuery]);

  // Tự động chuyển hội thoại khi đổi kênh hoặc tab nếu hội thoại hiện tại không nằm trong danh sách đã lọc
  useEffect(() => {
    if (filteredConversations.length > 0) {
      const isVisible = filteredConversations.some((c) => c.id === selectedConvId);
      if (!isVisible) {
        setSelectedConvId(filteredConversations[0].id);
      }
    }
  }, [selectedAccountId, activeTab, filteredConversations, selectedConvId]);

  // Tải lịch sử tin nhắn khi chọn hội thoại
  const loadMessages = useCallback(async (convId: string, isSilent = false) => {
    if (!isSilent) setLoadingMessages(true);
    try {
      const data = await FrontendInboxService.getMessages(convId);
      setMessages(data);
    } catch (err) {
      console.error('Lỗi khi tải tin nhắn:', err);
    } finally {
      if (!isSilent) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    loadChannels();
    loadQuickReplies();
  }, [loadChannels, loadQuickReplies]);

  useEffect(() => {
    loadConversations(false);
  }, [loadConversations]);

  // Tự động chuyển hội thoại active nếu URL param thay đổi khi conversations đã có sẵn
  useEffect(() => {
    if (conversations.length === 0) return;
    let matched: ConversationItem | undefined;
    if (paramConvId) {
      matched = conversations.find((c) => c.id === paramConvId);
    }
    if (!matched && paramRemoteId) {
      matched = conversations.find((c) => c.remoteId === paramRemoteId);
    }
    if (!matched && paramCustomerId) {
      matched = conversations.find((c) => c.customerId === paramCustomerId || c.customer?.id === paramCustomerId);
    }

    if (matched) {
      setSelectedConvId(matched.id);
    }
  }, [paramConvId, paramRemoteId, paramCustomerId, conversations]);

  useEffect(() => {
    if (selectedConvId) {
      loadMessages(selectedConvId, false);
      setConversations((prev) =>
        prev.map((conv) => (conv.id === selectedConvId ? { ...conv, unreadCount: 0 } : conv)),
      );
    } else {
      setMessages([]);
    }
  }, [selectedConvId, loadMessages]);

  // Auto scroll xuống tin nhắn dưới cùng khi chọn hội thoại hoặc tin nhắn thay đổi
  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom('auto');
      const timer1 = setTimeout(() => scrollToBottom('smooth'), 100);
      const timer2 = setTimeout(() => scrollToBottom('smooth'), 300);
      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, [messages, selectedConvId, scrollToBottom]);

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
      // Nếu tin nhắn thuộc conversation đang xem → append vào messages ngay lập tức
      if (msg.conversationId === selectedConvId) {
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
        setTimeout(() => scrollToBottom('smooth'), 100);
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
            return {
              ...conv,
              lastMessageText: msg.content || (msg.mediaUrl ? '[Hình ảnh/File]' : ''),
              lastMessageAt: msg.createdAt,
              // Nếu user đang xem conversation này → không tăng unreadCount
              unreadCount: msg.direction === 'inbound' && conv.id !== selectedConvId
                ? (conv.unreadCount || 0) + 1
                : conv.id === selectedConvId ? 0 : conv.unreadCount,
            };
          }
          return conv;
        });
        // Sắp xếp: pinned trước, lastMessageAt mới nhất lên đầu
        return updated.sort((a, b) => {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          return new Date(b.lastMessageAt || 0).getTime() - new Date(a.lastMessageAt || 0).getTime();
        });
      });
    };

    const handleConversationUpdated = (data: { id: string; lastMessageAt?: string; lastMessageText?: string; unreadCount?: number }) => {
      // Patch in-memory lập tức
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id === data.id) {
            return {
              ...conv,
              ...(data.lastMessageText !== undefined && { lastMessageText: data.lastMessageText }),
              ...(data.lastMessageAt !== undefined && { lastMessageAt: data.lastMessageAt }),
              // Nếu user đang xem conversation này → giữ unreadCount = 0
              ...(data.unreadCount !== undefined && { unreadCount: data.id === selectedConvId ? 0 : data.unreadCount }),
            };
          }
          return conv;
        }),
      );
    };

    socket.on('new_message', handleNewMessage);
    socket.on('conversation_updated', handleConversationUpdated);

    return () => {
      if (syncTimer) clearTimeout(syncTimer);
      socket.off('new_message', handleNewMessage);
      socket.off('conversation_updated', handleConversationUpdated);
    };
  }, [selectedConvId, scrollToBottom, loadConversations]);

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
  const handleSendMessage = async (mediaUrl?: string, retryMsgId?: string) => {
    if (!selectedConvId) return;
    let targetContent = messageInput.trim();
    let targetMediaUrl = mediaUrl;

    if (retryMsgId) {
      const existing = messages.find((m) => m.id === retryMsgId);
      if (existing) {
        targetContent = existing.content || '';
        targetMediaUrl = existing.mediaUrl || undefined;
      }
    }

    if (!targetContent && !targetMediaUrl) return;

    const tempId = retryMsgId || `temp-${Date.now()}`;
    const selectedConv = conversations.find((c) => c.id === selectedConvId);
    const convChannel = channels.find((c) => c.id === selectedConv?.channelId);
    const accountAvatar = convChannel?.avatarUrl || (convChannel as any)?.avatar || (selectedAccount as any)?.avatarUrl || undefined;

    const tempMsg: MessageItem = {
      id: tempId,
      tenantId: selectedConv?.tenantId || '',
      conversationId: selectedConvId,
      platform: selectedConv?.platform || 'zalo',
      direction: 'outbound',
      senderName: convChannel?.name || selectedAccount?.name,
      senderAvatar: accountAvatar,
      contentType: targetMediaUrl ? 'media' : 'text',
      content: targetContent,
      mediaUrl: targetMediaUrl,
      isAiGenerated: false,
      createdAt: new Date().toISOString(),
      status: 'sending',
    };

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
      const realMsg = await FrontendInboxService.sendMessage(selectedConvId, targetContent, targetMediaUrl);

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
      setSending(false);
    }
  };

  // Ghim / Bỏ ghim cuộc hội thoại
  const handleTogglePin = async (convId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      const updated = await FrontendInboxService.togglePin(convId);
      setConversations((prev) => prev.map((c) => (c.id === convId ? updated : c)));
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

  // Cập nhật nhãn cho cuộc hội thoại
  const handleToggleTagOnConv = async (convId: string, tagId: string) => {
    const conv = conversations.find((c) => c.id === convId);
    if (!conv) return;

    const currentTags = conv.tags || [];
    const newTags = currentTags.includes(tagId)
      ? currentTags.filter((t) => t !== tagId)
      : [...currentTags, tagId];

    try {
      const updated = await FrontendInboxService.updateTags(convId, newTags);
      setConversations((prev) => prev.map((c) => (c.id === convId ? updated : c)));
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
      await handleSendMessage(res.mediaUrl);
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
  const selectedConvChannel = selectedConvData ? channels.find((c) => c.id === selectedConvData.channelId) : null;
  const isSelectedConvDisconnected = selectedConvChannel ? selectedConvChannel.isConnected === false : isSelectedAccountDisconnected;

  // Lọc mẫu trả lời nhanh phù hợp theo kênh của hội thoại đang chọn
  const visibleQuickReplies = quickReplies.filter((item) => {
    // 1. Không tick kênh nào (channelIds rỗng hoặc không có) -> Hiện cho mọi kênh
    if (!item.channelIds || item.channelIds.length === 0) return true;
    // 2. Có chọn kênh hội thoại -> Chỉ hiện nếu channelId thuộc danh sách channelIds của mẫu
    if (selectedConvData?.channelId) {
      return item.channelIds.includes(selectedConvData.channelId);
    }
    return true;
  });

  const handleReconnectFromInbox = (ch?: any) => {
    const targetChannel = ch || selectedConvChannel || (selectedAccount as any);
    if (targetChannel && (targetChannel.platform === 'facebook' || targetChannel.platform === 'fb_official')) {
      router.push('/dashboard/settings/facebook');
    } else {
      router.push('/dashboard/settings/channels');
    }
  };

  // Phân loại đính kèm theo kiểu Zalo (Ảnh/Video, File, Link)
  const imageMessages = messages.filter((m) => {
    if (!m.mediaUrl) return false;
    return (
      /\.(jpg|jpeg|png|gif|webp|svg)/i.test(m.mediaUrl) ||
      m.contentType === 'image' ||
      m.mediaUrl.includes('r2.dev') ||
      m.mediaUrl.includes('/api/v1/inbox/media')
    );
  });

  const fileMessages = messages.filter((m) => {
    if (!m.mediaUrl) return false;
    return !/\.(jpg|jpeg|png|gif|webp|svg)/i.test(m.mediaUrl) && m.contentType !== 'image';
  });

  const extractedLinks = messages.flatMap((m) => {
    if (!m.content) return [];
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const matches = m.content.match(urlRegex);
    if (!matches) return [];
    return matches.map((url) => {
      let domain = url;
      try {
        domain = new URL(url).hostname;
      } catch (e) {}
      return {
        id: `${m.id}_${url}`,
        url,
        domain,
        createdAt: m.createdAt,
        senderName: m.senderName,
      };
    });
  });



  const tabs = [
    { id: 'all', label: 'Tất cả' },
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
        <div className="w-[320px] border-r border-slate-200 flex flex-col bg-white shrink-0 select-none">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span className="font-bold text-sm text-slate-800">
              Hộp thư <span className="text-slate-400 font-medium">({filteredConversations.length})</span>
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => {
                  loadConversations(false);
                  toast.success('Đã làm mới danh sách hội thoại');
                }}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
                title="Làm mới"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="px-3 py-2 border-b border-slate-100">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm hội thoại..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100 transition"
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-slate-100">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition ${
                  activeTab === tab.id
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tag Filter Popup Menu & Trash Button */}
          <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between relative" ref={tagRef}>
            <button
              onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer transition ${
                selectedTagIds.length > 0
                  ? 'border-primary-400 bg-primary-50 text-primary-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <TagIcon className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {selectedTagIds.length > 0 ? `Lọc nhãn (${selectedTagIds.length})` : 'Nhãn lọc...'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            <button
              onClick={() => {
                setShowTrashModal(true);
                loadTrashItems();
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer transition shadow-2xs"
              title="Mở thùng rác để khôi phục hoặc xóa vĩnh viễn"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-500" />
              <span>Thùng rác</span>
            </button>

            {tagDropdownOpen && (
              <div className="absolute left-3 top-10 w-[220px] bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="space-y-1 max-h-52 overflow-y-auto">
                  {tagsList.map((tag) => {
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
                        className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-semibold text-slate-700 transition"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                        />
                        <span className={`w-2.5 h-2.5 rounded-full ${tag.color} shrink-0`} />
                        <span className="flex-1 truncate">{tag.label}</span>
                      </label>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100 px-1">
                  <button
                    onClick={() => setSelectedTagIds([])}
                    className="text-xs font-semibold text-primary-500 hover:underline cursor-pointer"
                  >
                    Bỏ lọc
                  </button>
                  <button
                    onClick={() => setTagDropdownOpen(false)}
                    className="px-3 py-1 bg-primary-500 text-white rounded-lg text-xs font-bold hover:bg-primary-600 transition cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Account Selector Bar & Dropdown */}
          <div className="p-3 border-b border-slate-100 relative" ref={accountRef}>
            <div
              onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
              className="flex items-center justify-between p-2.5 rounded-xl border border-primary-200 bg-primary-50/50 hover:bg-primary-50 cursor-pointer transition shadow-2xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {selectedAccountId === 'all' ? (
                  <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                ) : (selectedAccount as any).avatarUrl ? (
                  <img
                    src={(selectedAccount as any).avatarUrl}
                    alt={selectedAccount.name}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {selectedAccount.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-xs text-slate-800 truncate">
                    {selectedAccount.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {selectedAccountId === 'all' ? `Kênh: ${channels.length}` : (selectedAccount as any).platform}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {(selectedAccount as any).isConnected === false && (
                  <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 font-bold text-[10px] border border-red-200">
                    Mất kết nối
                  </span>
                )}
                <ChevronDown className="w-4 h-4 text-primary-500" />
              </div>
            </div>

            {/* Banner Cảnh báo mất kết nối nếu chọn tài khoản disconnected */}
            {isSelectedAccountDisconnected && (
              <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Tài khoản đã mất kết nối</span>
                </div>
                <p className="text-[11px] text-amber-700 leading-tight">
                  Phiên đăng nhập của kênh này đã hết hạn. Vui lòng kết nối lại để tiếp tục xem hội thoại & gửi tin nhắn.
                </p>
                <button
                  onClick={() => handleReconnectFromInbox()}
                  className="w-full py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] cursor-pointer shadow-xs transition flex items-center justify-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" /> Kết nối lại ngay
                </button>
              </div>
            )}

            {/* Account Selector Popup Dropdown */}
            {accountDropdownOpen && (
              <div className="absolute left-3 right-3 top-16 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  <div
                    onClick={() => {
                      setSelectedAccountId('all');
                      setAccountDropdownOpen(false);
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition ${
                      selectedAccountId === 'all'
                        ? 'bg-primary-50 text-primary-600 font-bold'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold truncate">Tất cả tài khoản</span>
                    </div>
                    {selectedAccountId === 'all' && (
                      <Check className="w-4 h-4 text-primary-500" strokeWidth={2.5} />
                    )}
                  </div>

                  {channels.map((acc) => {
                    const isSelected = selectedAccountId === acc.id;
                    const pf = platformLabel[acc.platform] || {
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      label: acc.platform,
                      color: 'bg-slate-500',
                    };

                    return (
                      <div
                        key={acc.id}
                        onClick={() => {
                          setSelectedAccountId(acc.id);
                          setAccountDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition ${
                          isSelected
                            ? 'bg-primary-50 text-primary-600 font-bold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {acc.avatarUrl ? (
                            <img
                              src={acc.avatarUrl}
                              alt={acc.name}
                              className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                            />
                          ) : (
                            <div
                              className={`w-7 h-7 rounded-full ${pf.color} flex items-center justify-center text-white text-xs font-bold shrink-0`}
                            >
                              {acc.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold truncate">{acc.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{acc.uid}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!acc.isConnected && (
                            <span className="px-1.5 py-0.5 rounded bg-red-50 text-red-600 font-bold text-[10px] border border-red-200">
                              Mất kết nối
                            </span>
                          )}
                          <span className={`${pf.bg} ${pf.text} text-[9px] font-bold px-1.5 py-0.5 rounded`}>
                            {pf.label}
                          </span>
                          {isSelected && (
                            <Check className="w-4 h-4 text-primary-500" strokeWidth={2.5} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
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
                <p className="text-xs font-semibold text-slate-600">Chưa có hội thoại nào</p>
                <p className="text-[11px] text-slate-400 mt-1">Khi khách nhắn tin đến Zalo/Telegram, cuộc hội thoại sẽ tự động xuất hiện ở đây.</p>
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
                const isMenuOpen = actionMenuConvId === conv.id;

                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setConversations((prev) =>
                        prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c)),
                      );
                      setTimeout(() => scrollToBottom('auto'), 50);
                    }}
                    className={`flex items-start gap-2.5 px-3 py-2.5 cursor-pointer transition border-l-3 group relative ${
                      selectedConvId === conv.id
                        ? 'bg-primary-50/80 border-l-primary-500'
                        : 'border-l-transparent hover:bg-slate-50'
                    }`}
                  >
                    {/* Avatar (Group vs Private with Connected Channel Badge) */}
                    <div className="relative shrink-0">
                      <SafeAvatarImg
                        src={avatarUrl}
                        alt={title}
                        className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 shadow-2xs"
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

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-800 truncate">{title}</span>
                        {conv.isGroup && (
                          <span className="px-1.5 py-0.2 rounded bg-violet-100 text-violet-700 text-[9px] font-bold shrink-0">
                            Nhóm
                          </span>
                        )}
                        {conv.isMuted && (
                          <span title="Đang tắt nhận tin">
                            <VolumeX className="w-3 h-3 text-red-400 shrink-0" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{conv.lastMessageText || 'Chưa có tin nhắn'}</p>

                      {/* Platform & Tags badges */}
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        <span className={`${pf.bg} ${pf.text} text-[9px] font-semibold px-1.5 py-0.5 rounded`}>
                          {pf.label}
                        </span>
                        {(conv.tags || []).map((tagId) => {
                          const tagObj = tagsList.find((t) => t.id === tagId);
                          return tagObj ? (
                            <span
                              key={tagId}
                              className={`w-2 h-2 rounded-full ${tagObj.color}`}
                              title={tagObj.label}
                            />
                          ) : null;
                        })}
                      </div>
                    </div>

                    {/* Right Side: Timestamp, Pin Icon & 3-Dots Action Menu */}
                    <div className="flex flex-col items-end gap-1 shrink-0 relative">
                      <div className="flex items-center gap-1">
                        {conv.isPinned && <Pin className="w-3 h-3 text-primary-500 fill-primary-500" />}
                        <span className="text-[10px] text-slate-400">
                          {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </span>
                      </div>

                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}

                      {/* 3-Dots Action Button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActionMenuConvId(isMenuOpen ? null : conv.id);
                          setShowTagSubmenu(false);
                        }}
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-200 transition ${
                          isMenuOpen ? 'bg-slate-200 text-slate-700' : 'opacity-0 group-hover:opacity-100'
                        }`}
                        title="Tùy chọn"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>

                      {/* Action Menu Popup */}
                      {isMenuOpen && (
                        <div
                          ref={actionMenuRef}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-8 w-44 bg-white rounded-xl shadow-xl border border-slate-200 p-1 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs font-semibold text-slate-700"
                        >
                          <button
                            onClick={() => handleTogglePin(conv.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition cursor-pointer"
                          >
                            <Pin className="w-3.5 h-3.5 text-primary-500" />
                            <span>{conv.isPinned ? 'Bỏ ghim' : 'Ghim hội thoại'}</span>
                          </button>

                          <button
                            onClick={() => handleToggleMute(conv.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition cursor-pointer"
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
                              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-left transition cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <TagIcon className="w-3.5 h-3.5 text-amber-500" />
                                <span>Gán nhãn</span>
                              </div>
                              <ChevronDown className="w-3 h-3 text-slate-400" />
                            </button>

                            {/* Submenu choose tags */}
                            {showTagSubmenu && (
                              <div className="p-1.5 border-t border-slate-100 space-y-1 bg-slate-50 rounded-b-lg">
                                {tagsList.map((tag) => {
                                  const isTagged = (conv.tags || []).includes(tag.id);
                                  return (
                                    <div
                                      key={tag.id}
                                      onClick={() => handleToggleTagOnConv(conv.id, tag.id)}
                                      className="flex items-center gap-2 px-2 py-1 rounded hover:bg-slate-200/60 cursor-pointer"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isTagged}
                                        onChange={() => {}}
                                        className="w-3 h-3 rounded border-slate-300 text-primary-500 cursor-pointer"
                                      />
                                      <span className={`w-2 h-2 rounded-full ${tag.color}`} />
                                      <span className="text-[11px] font-medium">{tag.label}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <div className="border-t border-slate-100 my-1" />
                          <button
                            onClick={() => handleSoftDeleteConv(conv.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-red-50 text-red-600 text-left transition cursor-pointer font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            <span>Xóa cuộc hội thoại</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center — Chat Screen */}
        <div className="flex-1 flex flex-col bg-slate-50 min-w-0 relative">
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
          <div className="flex items-center justify-between px-4 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0 gap-2 min-w-0">
            {selectedConvData ? (
              <div className="flex items-center gap-3 min-w-0 flex-1">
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
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 text-[10px] font-bold uppercase tracking-wider">
                      {selectedConvData.platform}
                    </span>
                    {selectedConvData.isGroup && (
                      <span className="px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[10px] font-bold flex items-center gap-1">
                        <Users className="w-3 h-3" /> Nhóm Chat
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm font-semibold text-slate-500">Chọn cuộc hội thoại để bắt đầu chat</div>
            )}

            {selectedConvData && (
              <div className="flex items-center gap-1.5 shrink-0">
                {/* Nút Bật/Tắt nhận tin nhắn riêng cho đoạn hội thoại */}
                <button
                  onClick={() => handleToggleMute(selectedConvData.id)}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                    selectedConvData.isMuted
                      ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100 dark:bg-red-950/50 dark:border-red-800 dark:text-red-400'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                  }`}
                  title={selectedConvData.isMuted ? 'Đang TẮT nhận tin — Bấm để BẬT lại' : 'Đang BẬT nhận tin — Bấm để TẮT'}
                >
                  {selectedConvData.isMuted ? (
                    <VolumeX className="w-4 h-4 text-red-500 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  )}
                  <span className="hidden xl:inline">
                    {selectedConvData.isMuted ? 'Tắt nhận tin' : 'Bật nhận tin'}
                  </span>
                </button>

                {/* Nút Đóng / Mở Khung thông tin hội thoại */}
                <button
                  onClick={() => setShowRightSidebar(!showRightSidebar)}
                  className={`h-8 px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                    showRightSidebar
                      ? 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100 dark:bg-violet-950/60 dark:border-violet-800 dark:text-violet-300'
                      : 'bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                  }`}
                  title={showRightSidebar ? 'Thu gọn khung thông tin hội thoại' : 'Mở rộng khung thông tin hội thoại'}
                >
                  {showRightSidebar ? <PanelRightClose className="w-4 h-4 shrink-0" /> : <PanelRightOpen className="w-4 h-4 shrink-0" />}
                  <span className="hidden xl:inline">
                    {showRightSidebar ? 'Ẩn thông tin' : 'Thông tin'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Messages Area — Modern Compact Chat Bubbles */}
          <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-5 space-y-3">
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
            {loadingMessages && messages.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                <span className="text-xs">Đang tải lịch sử tin nhắn...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Sparkles className="w-10 h-10 text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-sm font-medium text-slate-600">Chưa có tin nhắn nào</p>
                <p className="text-xs text-slate-400">Gửi tin nhắn đầu tiên cho khách hàng bên dưới.</p>
              </div>
            ) : (
              (() => {
                const lastOutboundMsgId = [...messages].reverse().find((m) => m.direction === 'outbound')?.id;

                return messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 ${msg.direction === 'outbound' ? 'flex-row-reverse ml-auto' : 'mr-auto'}`}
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
                    <div className={`flex flex-col ${msg.direction === 'outbound' ? 'items-end' : 'items-start'} max-w-[70%] space-y-1`}>
                    {/* Sender Name & Timestamp Header */}
                    <div className="text-[10px] text-slate-400 px-1 italic flex items-center gap-1.5">
                      {msg.senderName && msg.direction === 'inbound' && (
                        <span className="font-bold text-slate-700 not-italic">{msg.senderName}</span>
                      )}
                      <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    {/* Media Attachment */}
                    {msg.mediaUrl && (
                      <img
                        src={msg.mediaUrl}
                        alt="Media Attachment"
                        onLoad={() => scrollToBottom('smooth')}
                        className="max-w-xs max-h-60 rounded-2xl object-cover border border-slate-200 shadow-xs cursor-pointer hover:opacity-95 transition"
                        onClick={() => setPreviewImage(msg.mediaUrl!)}
                      />
                    )}

                    {/* Text Bubble - Compact & Beautiful */}
                    {msg.content && msg.content.trim() !== '' && msg.content !== '[File/Hình ảnh]' && msg.content !== '[Hình ảnh/File]' && (
                      <div
                        className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line break-words w-fit max-w-full shadow-2xs ${
                          msg.direction === 'outbound'
                            ? 'bg-primary-600 text-white rounded-br-xs font-normal'
                            : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs font-normal'
                        }`}
                      >
                        {msg.content}
                      </div>
                    )}

                    {/* Outbound Message Status Indicator (Chỉ hiển thị khi gửi THẤT BẠI để bấm Thử lại) */}
                    {msg.direction === 'outbound' && msg.status === 'failed' && (
                      <div className="flex items-center gap-1 text-[10px] justify-end mt-0.5 px-1 select-none">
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
                      </div>
                    )}
                  </div>
                  </div>
                ));
              })()
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input Box */}
          <div className="px-5 py-3 bg-white border-t border-slate-200">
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

              {/* Nút 3 Chấm (...) và Popover Menu Tiện ích đặt TRƯỚC các mẫu trả lời nhanh */}
              <div className="relative shrink-0">
                <button
                  onClick={() => setMoreToolsOpen(!moreToolsOpen)}
                  disabled={isSelectedConvDisconnected}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer disabled:opacity-40 ${
                    moreToolsOpen
                      ? 'bg-violet-100 text-violet-700 font-bold'
                      : 'text-slate-500 hover:bg-slate-100'
                  }`}
                  title="Công cụ tiện ích mở rộng (...)"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {/* More Tools Popover Menu */}
                {moreToolsOpen && (
                  <div className="absolute left-0 bottom-9 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 tracking-wider uppercase px-2 py-1 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-1 mb-1">
                      <Layers className="w-3.5 h-3.5 text-violet-500" /> Tiện ích & Công cụ
                    </div>
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={handleOpenProductPicker}
                        className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-950/50 transition cursor-pointer flex items-center gap-2 text-xs font-bold text-primary-700 dark:text-primary-300"
                      >
                        <Package className="w-4 h-4 text-primary-600 shrink-0" />
                        <span className="truncate">Gửi thông tin sản phẩm</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          toast.success('Đang mở mẫu báo giá...');
                          setMoreToolsOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        <FileText className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                        <span className="truncate">Gửi thông tin báo giá</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          toast.success('Chuyển tới tạo đơn hàng nhanh...');
                          setMoreToolsOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        <ShoppingCart className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">Tạo đơn hàng nhanh</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          toast.success('AI đang tạo câu gợi ý trả lời...');
                          setMoreToolsOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span className="truncate">Gợi ý trả lời bằng AI</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Đường phân cách nhỏ */}
              <div className="h-4 w-[1px] bg-slate-200 shrink-0 mx-1" />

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
            <div className="flex gap-2 items-center">
              <textarea
                ref={messageInputRef}
                rows={1}
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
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
                    ? 'Nhập tin nhắn... (Enter để gửi, Shift+Enter để xuống dòng)'
                    : 'Chọn một cuộc hội thoại để chat'
                }
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition disabled:opacity-50 resize-none max-h-32 leading-relaxed"
              />
              <button
                onClick={() => {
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
          <div className="w-[300px] border-l border-slate-200 bg-white shrink-0 overflow-y-auto animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <span className="font-bold text-xs text-slate-800">Thông tin hội thoại</span>
              <button
                onClick={() => setShowRightSidebar(false)}
                className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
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
                      className={`w-16 h-16 rounded-full ${
                        selectedConvData.isGroup ? 'bg-violet-600' : 'bg-primary-500'
                      } flex items-center justify-center text-white text-xl font-bold`}
                    >
                      {selectedConvData.isGroup ? <Users className="w-8 h-8" /> : (selectedConvData.customer?.name || selectedConvData.title || 'K').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <h3 className="font-bold text-sm text-slate-800 mt-2.5 text-center">
                    {selectedConvData.customer?.name || selectedConvData.title || (selectedConvData.isGroup ? 'Nhóm Chat' : 'Khách hàng')}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold mt-1">
                    Nền tảng: {selectedConvData.platform} {selectedConvData.isGroup ? '(Nhóm)' : '(Cá nhân)'}
                  </span>
                </div>

                {/* Tag Assignment Box */}
                <div className="p-4 border-b border-slate-100 space-y-2">
                  <p className="text-xs font-bold text-slate-700">Nhãn cuộc hội thoại:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {tagsList.map((tag) => {
                      const isSelected = (selectedConvData.tags || []).includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          onClick={() => handleToggleTagOnConv(selectedConvData.id, tag.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer flex items-center gap-1 border ${
                            isSelected
                              ? 'bg-slate-800 text-white border-slate-800 shadow-2xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${tag.color}`} />
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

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
                              const fileName = fileMsg.mediaUrl?.split('/').pop() || 'File đính kèm';
                              const ext = fileName.split('.').pop()?.toUpperCase() || 'FILE';
                              return (
                                <div key={fileMsg.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/70 hover:bg-slate-100 transition">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="px-1.5 py-0.5 rounded bg-primary-100 text-primary-700 text-[9px] font-extrabold shrink-0">
                                      {ext}
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-700 truncate" title={fileName}>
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

      {/* Product Picker Modal */}
      {isProductPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-bold text-sm">
                <Package className="w-4 h-4 text-primary-500" />
                <span>Chọn sản phẩm để gửi cho khách hàng</span>
              </div>
              <button
                onClick={() => setIsProductPickerOpen(false)}
                className="w-7 h-7 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={productSearchQuery}
                  onChange={(e) => setProductSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên sản phẩm hoặc mã SP (vd: SP001)..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 outline-none focus:border-primary-500"
                />
              </div>
            </div>

            {/* Product List */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 max-h-[60vh]">
              {loadingProducts ? (
                <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                  <span className="text-xs font-semibold">Đang tải danh sách sản phẩm...</span>
                </div>
              ) : productsList.filter((p) => {
                  if (!productSearchQuery.trim()) return true;
                  const q = productSearchQuery.toLowerCase();
                  return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
                }).length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs">
                  Không tìm thấy sản phẩm phù hợp.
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
          </div>
        </div>
      )}
    </>
  );
}
