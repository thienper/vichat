'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import ConfirmModal from '@/components/common/ConfirmModal';
import {
  Search,
  Plus,
  RefreshCw,
  ClipboardList,
  Trash2,
  Wifi,
  WifiOff,
  FlaskConical,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  QrCode,
  ShieldCheck,
  Power,
  UserCheck,
  Phone,
  Users,
  Globe,
  Link2,
  FileText,
  MessageSquare,
  Copy,
  ExternalLink,
  Zap,
  Bell,
  AlertTriangle,
  Settings,
  Sparkles,
} from 'lucide-react';
import {
  ChannelService,
  ChannelItem,
  QrStatusType,
  InitQrResponse,
  ZaloFriend,
} from '@/services/channel.service';
import PlatformLogo from '@/components/common/PlatformLogo';
import { playNotificationSound } from '@/lib/sound';

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
);

const platformInfo: Record<string, { bg: string; text: string; label: string; color: string; border: string }> = {
  zalo: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Zalo Cá Nhân', color: 'bg-emerald-500', border: 'border-emerald-200' },
  zalo_oa: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Zalo OA', color: 'bg-emerald-500', border: 'border-emerald-200' },
  facebook: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Facebook Fanpage', color: 'bg-blue-600', border: 'border-blue-200' },
  fb_official: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'FB Meta Official', color: 'bg-blue-600', border: 'border-blue-200' },
  fb_cookie: { bg: 'bg-blue-50', text: 'text-blue-700', label: 'FB Fanpage', color: 'bg-blue-600', border: 'border-blue-200' },
  telegram: { bg: 'bg-sky-50', text: 'text-sky-700', label: 'Telegram', color: 'bg-sky-500', border: 'border-sky-200' },
  instagram: { bg: 'bg-pink-50', text: 'text-pink-700', label: 'Instagram Business', color: 'bg-pink-500', border: 'border-pink-200' },
  shopee: { bg: 'bg-orange-50', text: 'text-orange-700', label: 'Shopee Shop', color: 'bg-orange-500', border: 'border-orange-200' },
  tiktok: { bg: 'bg-slate-100', text: 'text-slate-800', label: 'TikTok Shop', color: 'bg-slate-900', border: 'border-slate-300' },
};

export default function ChannelsPage() {
  const searchParams = useSearchParams();

  // Main Tabs State: 'channels' | 'facebook' | 'instagram'
  const [mainTab, setMainTab] = useState<'channels' | 'facebook' | 'instagram'>('channels');

  // Facebook Sub-Tabs State: 'pages' | 'autoreply'
  const [fbSubTab, setFbSubTab] = useState<'pages' | 'autoreply'>('pages');

  // Instagram Sub-Tabs State: 'accounts' | 'autoreply'
  const [igSubTab, setIgSubTab] = useState<'accounts' | 'autoreply'>('accounts');

  // Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkingIds, setCheckingIds] = useState<Set<string>>(new Set());
  const [isCheckingAll, setIsCheckingAll] = useState(false);

  // QR Modal State (Zalo / Telegram)
  const [modalType, setModalType] = useState<'zalo' | 'telegram' | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<QrStatusType>('initializing');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [isInitializing, setIsInitializing] = useState(false);

  // Zalo Friends Modal State
  const [activeZaloChannel, setActiveZaloChannel] = useState<ChannelItem | null>(null);
  const [zaloFriends, setZaloFriends] = useState<ZaloFriend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [friendSearch, setFriendSearch] = useState('');

  // Delete Confirm Modal State
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; platform?: string } | null>(null);

  // Modal State for Facebook OAuth Connect
  const [isFbConnectModalOpen, setIsFbConnectModalOpen] = useState(false);
  const [isIgDirectConnectModalOpen, setIsIgDirectConnectModalOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [note, setNote] = useState('');
  const [connecting, setConnecting] = useState(false);

  // App & Page Testing States (Facebook)
  const [appTestResult, setAppTestResult] = useState<any | null>(null);
  const [testingApp, setTestingApp] = useState(false);
  const [pageTestResults, setPageTestResults] = useState<Record<string, any>>({});
  const [testingPageId, setTestingPageId] = useState<string | null>(null);

  // Auto-reply Comment States (Facebook)
  const [selectedFbChannelId, setSelectedFbChannelId] = useState<string>('');
  const [fbAutoReplyEnabled, setFbAutoReplyEnabled] = useState(false);
  const [fbKeywords, setFbKeywords] = useState('giá, tư vấn, inbox, ib');
  const [fbPublicReply, setFbPublicReply] = useState('Dạ bạn check inbox để shop hỗ trợ tư vấn chi tiết nhé ạ! ❤️');
  const [fbPrivateReply, setFbPrivateReply] = useState('Chào bạn, shop đã nhận được yêu cầu của bạn qua comment. Bạn cần tư vấn sản phẩm nào ạ?');
  const [loadingFbComment, setLoadingFbComment] = useState(false);
  const [savingFbComment, setSavingFbComment] = useState(false);

  // Auto-reply Comment States (Instagram)
  const [selectedIgChannelId, setSelectedIgChannelId] = useState<string>('');
  const [igAutoReplyEnabled, setIgAutoReplyEnabled] = useState(false);
  const [igKeywords, setIgKeywords] = useState('giá, price, dm, shop');
  const [igPublicReply, setIgPublicReply] = useState('Dạ bạn check direct message (DM) để shop hỗ trợ tư vấn nhé! ✨');
  const [igPrivateReply, setIgPrivateReply] = useState('Chào bạn! Cảm ơn bạn đã quan tâm đến sản phẩm của shop trên Instagram. Mình có thể giúp gì cho bạn?');
  const [loadingIgComment, setLoadingIgComment] = useState(false);
  const [savingIgComment, setSavingIgComment] = useState(false);

  // Sync tab with URL search parameter if modified
  useEffect(() => {
    const tabParam = searchParams?.get('tab');
    if (tabParam === 'facebook') {
      setMainTab('facebook');
    } else if (tabParam === 'instagram') {
      setMainTab('instagram');
    } else {
      setMainTab('channels');
    }
  }, [searchParams]);

  /**
   * Tự động kiểm tra phiên đăng nhập thực tế của tất cả các kênh ngầm (Auto Health Check - Chạy ngầm êm ái)
   */
  const autoCheckAllChannels = useCallback(async (currentChannels: ChannelItem[]) => {
    if (!currentChannels || currentChannels.length === 0) return;
    const allIds = new Set(currentChannels.map((c) => c.id));
    setCheckingIds(allIds);

    try {
      const updatedChannels = await ChannelService.checkAllChannelsStatus();
      if (updatedChannels && updatedChannels.length > 0) {
        setChannels(updatedChannels);
      }
    } catch (err) {
      console.warn('Lỗi auto check phiên đăng nhập:', err);
    } finally {
      setCheckingIds(new Set());
    }
  }, []);

  /**
   * Fetch connected channels from backend và kích hoạt kiểm tra phiên ngầm
   */
  const loadChannels = useCallback(async (shouldAutoCheck = true) => {
    setLoading(true);
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);

      // Tự động kiểm tra phiên ngầm cập nhật trạng thái bảng mà không spam toast
      if (shouldAutoCheck && data.length > 0) {
        autoCheckAllChannels(data);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    } finally {
      setLoading(false);
    }
  }, [autoCheckAllChannels]);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  // Lắng nghe sự kiện thông báo kết nối thành công từ cửa sổ Popup OAuth Facebook / Instagram
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'FB_AUTH_SUCCESS') {
        const count = event.data.count ?? 0;
        if (count > 0) {
          toast.success(`✓ Kết nối Facebook thành công! Đã thêm ${count} Fanpage vào hệ thống.`);
        } else {
          toast('Kết nối Facebook hoàn tất.');
        }
        setIsFbConnectModalOpen(false);
        setDisplayName('');
        setPurpose('');
        setNote('');
        loadChannels();
      } else if (event.data && event.data.type === 'IG_AUTH_SUCCESS') {
        const count = event.data.count ?? 0;
        if (count > 0) {
          toast.success(`✓ Kết nối Instagram thành công! Đã thêm ${count} tài khoản vào hệ thống.`);
        } else {
          toast('Kết nối Instagram hoàn tất.');
        }
        setIsIgDirectConnectModalOpen(false);
        setDisplayName('');
        loadChannels();
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, [loadChannels]);

  /**
   * Bắt đầu phiên đăng nhập QR Zalo/Telegram
   */
  const handleOpenQrModal = async (type: 'zalo' | 'telegram') => {
    setModalType(type);
    setSessionId(null);
    setQrCode(null);
    setQrStatus('initializing');
    setStatusMsg('Đang tạo mã QR kết nối...');
    setIsInitializing(true);

    try {
      let res: InitQrResponse;
      if (type === 'zalo') {
        res = await ChannelService.startZaloQr();
      } else {
        res = await ChannelService.startTelegramQr();
      }

      setSessionId(res.sessionId);
      if (res.qrCode) setQrCode(res.qrCode);
      setQrStatus(res.status || 'waiting_scan');
    } catch (err: any) {
      console.error(`Tạo mã QR ${type} thất bại:`, err);
      setQrStatus('failed');
      setStatusMsg(err?.message || 'Không thể tạo mã QR. Vui lòng thử lại sau.');
      toast.error(err?.message || 'Không thể tạo mã QR kết nối');
    } finally {
      setIsInitializing(false);
    }
  };

  /**
   * Đóng QR modal và reset state
   */
  const handleCloseModal = () => {
    setModalType(null);
    setSessionId(null);
    setQrCode(null);
    setQrStatus('initializing');
    setStatusMsg('');
  };

  /**
   * Mở modal Danh bạ Zalo
   */
  const handleOpenZaloFriends = async (channel: ChannelItem) => {
    setActiveZaloChannel(channel);
    setZaloFriends([]);
    setLoadingFriends(true);
    setFriendSearch('');

    try {
      const friends = await ChannelService.getZaloFriends(channel.id);
      setZaloFriends(friends);
      toast.success(`Đã tải ${friends.length} bạn bè từ Zalo`);
    } catch (err: any) {
      console.error('Lỗi tải danh bạ Zalo:', err);
      toast.error(err?.message || 'Không thể tải danh bạ Zalo');
    } finally {
      setLoadingFriends(false);
    }
  };

  /**
   * Polling trạng thái QR code
   */
  useEffect(() => {
    if (!modalType || !sessionId || qrStatus === 'connected' || qrStatus === 'failed' || qrStatus === 'expired') {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const res = modalType === 'zalo'
          ? await ChannelService.getZaloQrStatus(sessionId)
          : await ChannelService.getTelegramQrStatus(sessionId);

        setQrStatus(res.status);
        if (res.qrCode) setQrCode(res.qrCode);
        if (res.message) setStatusMsg(res.message);

        if (res.status === 'connected') {
          clearInterval(interval);
          setStatusMsg('Đăng nhập thành công! Đã kết nối tài khoản.');
          toast.success('Kết nối tài khoản thành công!');
          setTimeout(() => {
            handleCloseModal();
            loadChannels();
          }, 1500);
        }
      } catch (err) {
        console.error('Lỗi kiểm tra trạng thái QR:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [modalType, sessionId, qrStatus, loadChannels]);

  /**
   * Kiểm tra phiên kết nối thực tế cho 1 kênh
   */
  const handleCheckStatus = async (channelId: string) => {
    setCheckingIds((prev) => new Set([...prev, channelId]));
    try {
      const updatedChannel = await ChannelService.checkChannelStatus(channelId);
      if (updatedChannel) {
        setChannels((prev) => prev.map((c) => (c.id === channelId ? updatedChannel : c)));
        if (updatedChannel.isConnected) {
          toast.success(`Phiên đăng nhập "${updatedChannel.name}" đang HOẠT ĐỘNG tốt`);
        } else {
          playNotificationSound('system');
          toast.error(`Phiên đăng nhập "${updatedChannel.name}" ĐÃ BỊ HỦY hoặc HẾT HẠN!`, {
            duration: 6000,
            icon: '⚠️',
          });
        }
      }
    } catch (err) {
      toast.error('Không thể kiểm tra phiên đăng nhập');
    } finally {
      setCheckingIds((prev) => {
        const next = new Set(prev);
        next.delete(channelId);
        return next;
      });
    }
  };

  /**
   * Kiểm tra phiên đăng nhập thực tế của toàn bộ kênh thủ công (1-click check all)
   */
  const handleCheckAllManually = async () => {
    if (channels.length === 0) {
      toast('Không có kênh nào để kiểm tra');
      return;
    }

    setIsCheckingAll(true);
    const allIds = new Set(channels.map((c) => c.id));
    setCheckingIds(allIds);
    toast.loading('Đang kiểm tra phiên đăng nhập của tất cả các kênh...', { id: 'check-all-channels' });

    try {
      const updatedChannels = await ChannelService.checkAllChannelsStatus();
      toast.dismiss('check-all-channels');
      if (updatedChannels && updatedChannels.length > 0) {
        setChannels(updatedChannels);
        const disconnected = updatedChannels.filter((c) => !c.isConnected);
        if (disconnected.length > 0) {
          playNotificationSound('system');
          toast.error(`Phát hiện ${disconnected.length} tài khoản bị hết hạn phiên đăng nhập!`, {
            duration: 6000,
            icon: '⚠️',
          });
        } else {
          toast.success('Tất cả tài khoản kênh đang hoạt động bình thường!');
        }
      } else {
        toast.error('Không thể kiểm tra phiên đăng nhập');
      }
    } catch (err) {
      toast.dismiss('check-all-channels');
      toast.error('Lỗi khi kiểm tra phiên đăng nhập');
    } finally {
      setIsCheckingAll(false);
      setCheckingIds(new Set());
    }
  };

  /**
   * Bật / Tắt nhận tin nhắn cho 1 kênh
   */
  const handleToggleReceive = async (channelId: string, currentStatus: boolean) => {
    try {
      await ChannelService.toggleReceive(channelId, !currentStatus);
      toast.success(!currentStatus ? 'Đã BẬT nhận tin nhắn' : 'Đã TẮT nhận tin nhắn');
      loadChannels();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể bật/tắt nhận tin');
    }
  };

  /**
   * Bật / Tắt nhận tin nhóm cho 1 kênh
   */
  const handleToggleReceiveGroup = async (channelId: string, currentStatus: boolean) => {
    try {
      await ChannelService.toggleReceiveGroup(channelId, !currentStatus);
      toast.success(!currentStatus ? 'Đã BẬT nhận tin nhóm' : 'Đã TẮT nhận tin nhóm');
      loadChannels();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể bật/tắt nhận tin nhóm');
    }
  };

  /**
   * Bật / Tắt Trợ lý AI tự động cho 1 kênh
   */
  const handleToggleAi = async (channelId: string, currentStatus: boolean) => {
    try {
      await ChannelService.toggleAi(channelId, !currentStatus);
      toast.success(!currentStatus ? 'Đã BẬT Trợ lý AI tự động' : 'Đã TẮT Trợ lý AI tự động');
      loadChannels();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể bật/tắt AI tự động');
    }
  };

  const [deleteMode, setDeleteMode] = useState<'disconnect' | 'clear_data' | 'purge_all'>('disconnect');
  const [deletingChannel, setDeletingChannel] = useState(false);

  /**
   * Xóa / Ngắt kết nối / Làm sạch dữ liệu kênh chat theo mode
   */
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingChannel(true);
    try {
      const res = await ChannelService.deleteChannel(deleteTarget.id, deleteMode);
      toast.success(res.message || `Thao tác thành công trên kênh "${deleteTarget.name}"`);
      setDeleteTarget(null);
      loadChannels();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thực hiện thao tác xóa kênh');
    } finally {
      setDeletingChannel(false);
    }
  };

  /**
   * Mở modal kết nối Facebook OAuth
   */
  const handleOpenFbConnectModal = () => {
    setDisplayName('');
    setPurpose('');
    setNote('');
    setIsFbConnectModalOpen(true);
  };

  const startFbOAuth = async (name: string, purposeText: string, noteText: string) => {
    setConnecting(true);
    try {
      const res = await ChannelService.getFacebookAuthUrl(name, purposeText, noteText);
      if (res?.authUrl) {
        const width = 600;
        const height = 750;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        window.open(
          res.authUrl,
          'FacebookOAuthPopup',
          `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,status=yes`,
        );
      } else {
        toast.error('Không sinh được URL kết nối Facebook');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi tạo liên kết Facebook');
    } finally {
      setConnecting(false);
    }
  };

  const handleStartFbConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error('Vui lòng nhập Tên hiển thị cho liên kết Facebook!');
      return;
    }
    await startFbOAuth(displayName, purpose, note);
  };

  /**
   * Kết nối lại kênh Facebook: mở thẳng cửa sổ đăng nhập Facebook, không hỏi lại thông tin.
   * Tên hiển thị lấy từ phần trước " - " của tên kênh hiện có (vd "AAA - Web Nhanh" → "AAA")
   * để tên các Fanpage sau khi kết nối lại không bị đổi.
   */
  const handleReconnectFb = (channelName: string) => {
    const prefix = channelName.includes(' - ') ? channelName.split(' - ')[0] : '';
    return startFbOAuth(prefix, '', '');
  };

  /**
   * Bắt đầu phiên đăng nhập trực tiếp Instagram (Instagram Login for Business)
   */
  const handleStartIgDirectConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      const res = await ChannelService.getIgDirectAuthUrl(displayName);
      if (res?.authUrl) {
        const width = 600;
        const height = 750;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        window.open(
          res.authUrl,
          'InstagramDirectOAuthPopup',
          `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,status=yes`,
        );
      } else {
        toast.error('Không sinh được URL đăng nhập Instagram');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi tạo liên kết Instagram trực tiếp');
    } finally {
      setConnecting(false);
    }
  };

  const [discoveringIg, setDiscoveringIg] = useState(false);

  /**
   * Tự động dò Instagram Business Account từ các Facebook Pages đã kết nối
   */
  const handleDiscoverIg = async () => {
    setDiscoveringIg(true);
    try {
      toast.loading('Đang quét Facebook Pages để tìm Instagram...', { id: 'ig-discover' });
      const result = await ChannelService.discoverIgFromFbPages();
      toast.dismiss('ig-discover');
      if (result.success) {
        toast.success(result.message);
        setIsIgDirectConnectModalOpen(false);
        loadChannels();
      } else {
        toast.error(result.message);
      }
    } catch (err: any) {
      toast.dismiss('ig-discover');
      toast.error(err?.message || 'Lỗi khi dò Instagram từ Facebook Pages');
    } finally {
      setDiscoveringIg(false);
    }
  };

  /**
   * Test Cấu hình App + Webhook Facebook Meta
   */
  const handleTestAppConfig = async () => {
    setTestingApp(true);
    try {
      const res = await ChannelService.testAppConfig();
      setAppTestResult(res);
      toast.success('Đã kiểm tra cấu hình Meta App & Webhook!');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra cấu hình App Meta');
    } finally {
      setTestingApp(false);
    }
  };

  /**
   * Test Cấu hình từng Fanpage
   */
  const handleTestPageConfig = async (channelId: string) => {
    setTestingPageId(channelId);
    try {
      const res = await ChannelService.testPageConfig(channelId);
      setPageTestResults((prev) => ({ ...prev, [channelId]: res }));
      toast.success('Đã kiểm tra trạng thái Fanpage!');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra Fanpage');
    } finally {
      setTestingPageId(null);
    }
  };

  const getWebhookUrl = () => {
    const origin = (process.env.NEXT_PUBLIC_API_URL || 'https://grievously-untwirling-justa.ngrok-free.dev').replace(/\/+$/, '');
    return `${origin}/channels/fb-bridge/callback`;
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(getWebhookUrl());
    toast.success('Đã sao chép Callback URL Webhook vào bộ nhớ tạm!');
  };

  // Filter channels
  const zaloCount = channels.filter((c) => c.platform === 'zalo').length;
  const fbCount = channels.filter((c) => c.platform === 'facebook' || c.platform === 'fb_official' || c.platform === 'fb_cookie').length;
  const igCount = channels.filter((c) => c.platform === 'instagram').length;
  const teleCount = channels.filter((c) => c.platform === 'telegram').length;

  const filters: { id: string; label: string; count: number; platform?: string }[] = [
    { id: 'all', label: 'Tất cả', count: channels.length },
    { id: 'zalo', label: 'Zalo', count: zaloCount, platform: 'zalo' },
    { id: 'facebook', label: 'Facebook', count: fbCount, platform: 'facebook' },
    { id: 'instagram', label: 'Instagram', count: igCount, platform: 'instagram' },
    { id: 'telegram', label: 'Telegram', count: teleCount, platform: 'telegram' },
  ];

  const filteredChannels = channels.filter((c) => {
    const matchesFilter = activeFilter === 'all'
      ? true
      : activeFilter === 'facebook'
        ? c.platform.includes('fb') || c.platform === 'facebook'
        : activeFilter === 'instagram'
          ? c.platform === 'instagram'
          : c.platform === activeFilter;

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query || c.name.toLowerCase().includes(query) || c.uid.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const fbChannelsList = channels.filter((c) => c.platform === 'fb_official' || c.platform === 'facebook');
  const igChannelsList = channels.filter((c) => c.platform === 'instagram');

  const filteredFriends = zaloFriends.filter((f) => {
    const q = friendSearch.toLowerCase().trim();
    return !q || f.displayName.toLowerCase().includes(q) || (f.phone && f.phone.includes(q)) || f.userId.includes(q);
  });

  // Auto-load comment auto-reply config when selected channel changes
  const loadFbCommentConfig = async (channelId: string) => {
    if (!channelId) return;
    setLoadingFbComment(true);
    try {
      const config = await ChannelService.getCommentConfig(channelId);
      if (config) {
        setFbAutoReplyEnabled(Boolean(config.enabled));
        setFbKeywords(Array.isArray(config.keywords) ? config.keywords.join(', ') : '');
        setFbPublicReply(config.publicReply || '');
        setFbPrivateReply(config.privateReply || '');
      }
    } catch {
      // ignore
    } finally {
      setLoadingFbComment(false);
    }
  };

  const loadIgCommentConfig = async (channelId: string) => {
    if (!channelId) return;
    setLoadingIgComment(true);
    try {
      const config = await ChannelService.getCommentConfig(channelId);
      if (config) {
        setIgAutoReplyEnabled(Boolean(config.enabled));
        setIgKeywords(Array.isArray(config.keywords) ? config.keywords.join(', ') : '');
        setIgPublicReply(config.publicReply || '');
        setIgPrivateReply(config.privateReply || '');
      }
    } catch {
      // ignore
    } finally {
      setLoadingIgComment(false);
    }
  };

  useEffect(() => {
    if (fbChannelsList.length > 0) {
      const targetId = selectedFbChannelId || fbChannelsList[0].id;
      if (!selectedFbChannelId) setSelectedFbChannelId(targetId);
      loadFbCommentConfig(targetId);
    }
  }, [channels]);

  useEffect(() => {
    if (igChannelsList.length > 0) {
      const targetId = selectedIgChannelId || igChannelsList[0].id;
      if (!selectedIgChannelId) setSelectedIgChannelId(targetId);
      loadIgCommentConfig(targetId);
    }
  }, [channels]);

  const handleSaveFbCommentConfig = async () => {
    if (!selectedFbChannelId) {
      toast.error('Vui lòng chọn Fanpage để lưu cấu hình');
      return;
    }
    setSavingFbComment(true);
    try {
      const kwList = fbKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      await ChannelService.saveCommentConfig(selectedFbChannelId, {
        enabled: fbAutoReplyEnabled,
        keywords: kwList,
        publicReply: fbPublicReply,
        privateReply: fbPrivateReply || null,
      });
      toast.success('Đã lưu cấu hình Auto-reply Comment Facebook!');
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi lưu cấu hình Comment Facebook');
    } finally {
      setSavingFbComment(false);
    }
  };

  const handleSaveIgCommentConfig = async () => {
    if (!selectedIgChannelId) {
      toast.error('Vui lòng chọn tài khoản Instagram để lưu cấu hình');
      return;
    }
    setSavingIgComment(true);
    try {
      const kwList = igKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      await ChannelService.saveCommentConfig(selectedIgChannelId, {
        enabled: igAutoReplyEnabled,
        keywords: kwList,
        publicReply: igPublicReply,
        privateReply: igPrivateReply || null,
      });
      toast.success('Đã lưu cấu hình Auto-reply Comment Instagram!');
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi lưu cấu hình Comment Instagram');
    } finally {
      setSavingIgComment(false);
    }
  };

  return (
    <>
      <Topbar
        title={
          mainTab === 'instagram'
            ? 'Cấu hình Kênh Instagram'
            : mainTab === 'facebook'
              ? 'Cấu hình Kênh Facebook Meta'
              : 'Tài khoản kênh kết nối'
        }
      />
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 select-none bg-slate-50/50 dark:bg-transparent">

        {/* ================= MAIN NAVIGATION TABS ================= */}
        <div className="flex items-center gap-2 p-1.5 bg-slate-100/90 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 w-fit overflow-x-auto scrollbar-none max-w-full shadow-2xs">
          <button
            onClick={() => setMainTab('channels')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${mainTab === 'channels'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'
              }`}
          >
            <Users className="w-4 h-4 text-primary-600 dark:text-primary-400" />
            <span>Danh sách kênh ({channels.length})</span>
          </button>

          <button
            onClick={() => setMainTab('facebook')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${mainTab === 'facebook'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'
              }`}
          >
            <PlatformLogo platform="facebook" size="xs" />
            <span>Cấu hình Facebook Meta</span>
          </button>

          <button
            onClick={() => setMainTab('instagram')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${mainTab === 'instagram'
                ? 'bg-white dark:bg-slate-900 text-pink-700 dark:text-pink-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'
              }`}
          >
            <PlatformLogo platform="instagram" size="xs" />
            <span>Cấu hình Instagram ({igChannelsList.length})</span>
          </button>
        </div>

        {/* ================= MAIN TAB 1: DANH SÁCH TÀI KHOẢN KÊNH ================= */}
        {mainTab === 'channels' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* 1. COMPACT CHANNEL QUICK CONNECT CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Facebook Meta */}
              <div className="bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-all flex items-center justify-between gap-3 group">
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformLogo platform="facebook" size="md" className="rounded-xl shrink-0 shadow-2xs group-hover:scale-105 transition-transform" />
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-800 truncate leading-tight">Facebook Meta</h4>
                    <p className="text-xs text-slate-400 truncate mt-1">{fbCount > 0 ? `${fbCount} Fanpage` : 'Chưa kết nối'}</p>
                  </div>
                </div>
                <button
                  onClick={handleOpenFbConnectModal}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border border-blue-200/60 hover:border-blue-600 shadow-2xs active:scale-95"
                  title="Liên kết Fanpage Facebook"
                >
                  <Plus className="w-3.5 h-3.5" /> Kết nối
                </button>
              </div>

              {/* Zalo */}
              <div className="bg-white border border-slate-200/90 hover:border-emerald-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-all flex items-center justify-between gap-3 group">
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformLogo platform="zalo" size="md" className="rounded-xl shrink-0 shadow-2xs group-hover:scale-105 transition-transform" />
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-800 truncate leading-tight">Zalo</h4>
                    <p className="text-xs text-slate-400 truncate mt-1">{zaloCount > 0 ? `${zaloCount} tài khoản` : 'Chưa kết nối'}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenQrModal('zalo')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border border-emerald-200/60 hover:border-emerald-600 shadow-2xs active:scale-95"
                  title="Quét mã QR kết nối Zalo"
                >
                  <Plus className="w-3.5 h-3.5" /> Quét QR
                </button>
              </div>

              {/* Instagram */}
              <div className="bg-white border border-slate-200/90 hover:border-pink-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-all flex items-center justify-between gap-3 group">
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformLogo platform="instagram" size="md" className="rounded-xl shrink-0 shadow-2xs group-hover:scale-105 transition-transform" />
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-800 truncate leading-tight">Instagram</h4>
                    <p className="text-xs text-slate-400 truncate mt-1">{igCount > 0 ? `${igCount} tài khoản` : 'Chưa kết nối'}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setDisplayName('');
                    setIsIgDirectConnectModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-pink-50 hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 text-pink-700 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border border-pink-200/60 hover:border-transparent shadow-2xs active:scale-95"
                  title="Liên kết tài khoản Instagram"
                >
                  <Plus className="w-3.5 h-3.5" /> Kết nối
                </button>
              </div>

              {/* Telegram */}
              <div className="bg-white border border-slate-200/90 hover:border-sky-300 rounded-2xl p-3.5 shadow-2xs hover:shadow-xs transition-all flex items-center justify-between gap-3 group">
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformLogo platform="telegram" size="md" className="rounded-xl shrink-0 shadow-2xs group-hover:scale-105 transition-transform" />
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-800 truncate leading-tight">Telegram</h4>
                    <p className="text-xs text-slate-400 truncate mt-1">{teleCount > 0 ? `${teleCount} tài khoản` : 'Chưa kết nối'}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenQrModal('telegram')}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-500 text-sky-700 hover:text-white font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 border border-sky-200/60 hover:border-sky-500 shadow-2xs active:scale-95"
                  title="Quét mã QR kết nối Telegram"
                >
                  <Plus className="w-3.5 h-3.5" /> Quét QR
                </button>
              </div>
            </div>

            {/* 2. SEARCH & FILTER TOOLBAR */}
            {/* 2. REFINED FILTER & SEARCH BAR */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-2.5 sm:p-3 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
                <div className="relative min-w-[200px] sm:w-[260px] shrink-0">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm theo tên, SĐT, UID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 dark:focus:ring-primary-900/50 transition bg-slate-50/50 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 h-9.5"
                  />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:pb-0 scrollbar-none items-center">
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActiveFilter(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-all border flex items-center gap-1.5 whitespace-nowrap shrink-0 h-9.5 ${activeFilter === f.id
                          ? 'bg-slate-900 dark:bg-primary-600 text-white border-slate-900 dark:border-primary-500 shadow-xs'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                        }`}
                    >
                      {f.platform ? (
                        <PlatformLogo platform={f.platform} size="xs" />
                      ) : (
                        <Users className="w-3.5 h-3.5" />
                      )}
                      <span>{f.label}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${activeFilter === f.id ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                        {f.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Right: Refresh button */}
              <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                <button
                  onClick={handleCheckAllManually}
                  disabled={isCheckingAll || loading || channels.length === 0}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold transition cursor-pointer flex items-center gap-2 shadow-2xs whitespace-nowrap disabled:opacity-50 h-9.5"
                  title="Kiểm tra đồng loạt phiên đăng nhập của tất cả các kênh"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingAll ? 'animate-spin text-primary-600' : 'text-slate-500 dark:text-slate-400'}`} />
                  <span>Kiểm tra ({channels.length})</span>
                </button>
              </div>
            </div>

            {/* 3. REFINED TABLE */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[900px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/80 text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                      <th className="w-10 px-4 py-3.5 text-center">#</th>
                      <th className="min-w-[220px] px-4 py-3.5">Tài khoản kênh</th>
                      <th className="min-w-[150px] px-4 py-3.5">UID / Page ID</th>
                      <th className="min-w-[140px] px-4 py-3.5">Phiên đăng nhập</th>
                      <th className="px-4 py-3.5 text-center">Nhận tin</th>
                      <th className="px-4 py-3.5 text-center">Nhận nhóm</th>
                      <th className="px-4 py-3.5 text-center">AI Chat</th>
                      <th className="px-4 py-3.5">Quyền</th>
                      <th className="px-4 py-3.5 text-right pr-4">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="text-center py-12 text-slate-400">
                          <div className="flex items-center justify-center gap-2.5 text-sm font-medium">
                            <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                            <span>Đang tải danh sách tài khoản kênh...</span>
                          </div>
                        </td>
                      </tr>
                    ) : filteredChannels.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="p-0">
                          <div className="p-10 text-center space-y-2">
                            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                              <QrCode className="w-6 h-6 stroke-[1.5]" />
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm font-bold text-slate-800">Không tìm thấy tài khoản nào</p>
                              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                Sử dụng các nút kết nối ở các thẻ phía trên để thêm kênh mới vào hệ thống.
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredChannels.map((ch, idx) => {
                        const pf = platformInfo[ch.platform] || {
                          bg: 'bg-slate-100',
                          text: 'text-slate-700',
                          label: ch.platform,
                          color: 'bg-slate-500',
                          border: 'border-slate-200',
                        };
                        const avatarLetter = ch.name ? ch.name.charAt(0).toUpperCase() : 'C';

                        return (
                          <tr key={ch.id} className="border-b border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition">
                            <td className="px-4 py-3.5 text-xs text-slate-400 font-bold text-center">{idx + 1}</td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="relative shrink-0">
                                  {ch.avatarUrl ? (
                                    <img
                                      src={ch.avatarUrl}
                                      alt={ch.name}
                                      className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-2xs"
                                    />
                                  ) : (
                                    <div
                                      className={`w-9 h-9 rounded-full ${pf.color} flex items-center justify-center text-white text-xs font-bold shadow-2xs`}
                                    >
                                      {avatarLetter}
                                    </div>
                                  )}
                                  <div className="absolute -bottom-1 -right-1 ring-2 ring-white dark:ring-slate-900 rounded-full bg-white dark:bg-slate-900 shadow-2xs">
                                    <PlatformLogo platform={ch.platform} size="xs" />
                                  </div>
                                </div>
                                <div className="min-w-0">
                                  <span className="font-bold text-sm text-slate-900 dark:text-white block truncate max-w-[190px] leading-snug">{ch.name}</span>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${pf.bg} ${pf.text} border ${pf.border}`}>
                                      {pf.label}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600">
                              <div className="flex items-center gap-1.5 font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-100/90 dark:bg-slate-800/90 px-2.5 py-1 rounded-lg w-fit border border-slate-200/80 dark:border-slate-700">
                                <span className="truncate max-w-[120px] font-medium">{ch.uid}</span>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(ch.uid);
                                    toast.success('Đã sao chép ID tài khoản!');
                                  }}
                                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer p-0.5"
                                  title="Sao chép UID / Page ID"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5">
                                {ch.isConnected ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200/80 shadow-2xs whitespace-nowrap">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> connected
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold border border-red-200/80 shadow-2xs whitespace-nowrap">
                                    <span className="w-2 h-2 rounded-full bg-red-500" /> disconnected
                                  </span>
                                )}
                                <button
                                  onClick={() => handleCheckStatus(ch.id)}
                                  disabled={checkingIds.has(ch.id)}
                                  className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                                  title="Kiểm tra phiên đăng nhập"
                                >
                                  <RefreshCw className={`w-3.5 h-3.5 ${checkingIds.has(ch.id) ? 'animate-spin text-primary-500' : ''}`} />
                                </button>
                              </div>
                            </td>

                            <td className="px-4 py-3.5 text-center">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={ch.receiveMessages}
                                onClick={() => handleToggleReceive(ch.id, ch.receiveMessages)}
                                className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out p-0.5 ${
                                  ch.receiveMessages ? 'bg-emerald-500' : 'bg-slate-200'
                                }`}
                                title={ch.receiveMessages ? 'Đang nhận tin nhắn (Bấm để tắt)' : 'Đã tắt nhận tin (Bấm để bật)'}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                                    ch.receiveMessages ? 'translate-x-4.5' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </td>

                            {/* Toggle Nhận tin nhóm */}
                            <td className="px-4 py-3.5 text-center">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={ch.receiveGroupMessages}
                                onClick={() => handleToggleReceiveGroup(ch.id, ch.receiveGroupMessages)}
                                className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out p-0.5 ${
                                  ch.receiveGroupMessages ? 'bg-emerald-500' : 'bg-slate-200'
                                }`}
                                title={ch.receiveGroupMessages ? 'Đang nhận tin nhắn nhóm (Bấm để tắt)' : 'Đã tắt nhận tin nhóm (Bấm để bật)'}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                                    ch.receiveGroupMessages ? 'translate-x-4.5' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </td>

                            {/* Toggle AI Tự động */}
                            <td className="px-4 py-3.5 text-center">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={ch.aiEnabled}
                                onClick={() => handleToggleAi(ch.id, ch.aiEnabled)}
                                className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out p-0.5 ${
                                  ch.aiEnabled ? 'bg-purple-600' : 'bg-slate-200'
                                }`}
                                title={ch.aiEnabled ? 'AI đang tự động trả lời (Bấm để tắt)' : 'AI đang tắt (Bấm để bật)'}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                                    ch.aiEnabled ? 'translate-x-4.5' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            </td>

                            <td className="px-4 py-3.5 text-xs text-slate-600 font-medium whitespace-nowrap">
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs border border-slate-200/60 dark:border-slate-700">
                                Chính chủ
                              </span>
                            </td>

                            <td className="px-4 py-3.5 text-right pr-4">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Nếu kênh bị MẤT KẾT NỐI (disconnected), hiển thị nút Kết nối lại ngay */}
                                {!ch.isConnected && (
                                  <button
                                    onClick={() => {
                                      if (ch.platform === 'facebook' || ch.platform === 'fb_official') {
                                        handleReconnectFb(ch.name);
                                      } else if (ch.platform === 'zalo') {
                                        handleOpenQrModal('zalo');
                                      } else if (ch.platform === 'telegram') {
                                        handleOpenQrModal('telegram');
                                      } else if (ch.platform === 'instagram') {
                                        setIsIgDirectConnectModalOpen(true);
                                      }
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-2xs active:scale-95 shrink-0 whitespace-nowrap"
                                    title="Phiên đăng nhập đã hết hạn. Bấm để kết nối lại tài khoản này."
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" /> Kết nối lại
                                  </button>
                                )}

                                {ch.platform === 'zalo' && ch.isConnected && (
                                  <button
                                    onClick={() => handleOpenZaloFriends(ch)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold text-xs hover:bg-emerald-100 transition cursor-pointer flex items-center gap-1.5 shadow-2xs whitespace-nowrap"
                                    title="Danh bạ bạn bè Zalo"
                                  >
                                    <Users className="w-3.5 h-3.5" /> Danh bạ
                                  </button>
                                )}

                                <button
                                  onClick={() => setDeleteTarget({ id: ch.id, name: ch.name, platform: ch.platform })}
                                  className="w-7.5 h-7.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200/60 flex items-center justify-center hover:bg-rose-100 transition cursor-pointer"
                                  title="Xóa kênh"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= MAIN TAB 2: CẤU HÌNH FACEBOOK META ================= */}
        {mainTab === 'facebook' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            {/* Sub-Tabs Navigation for Facebook */}
            <div className="flex items-center gap-1.5 border-b border-slate-200/80 dark:border-slate-800 pb-2 flex-wrap">
              <button
                onClick={() => setFbSubTab('pages')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${fbSubTab === 'pages'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
              >
                <PlatformLogo platform="facebook" size="2xs" /> Pages (Fanpage kết nối)
              </button>

              <button
                onClick={() => setFbSubTab('autoreply')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${fbSubTab === 'autoreply'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Auto-reply Comment
              </button>
            </div>

            {/* FB SUB-TAB 1: PAGES */}
            {fbSubTab === 'pages' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 flex-wrap gap-2">
                    <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <PlatformLogo platform="facebook" size="xs" /> Danh sách Fanpage Facebook kết nối
                    </h4>
                    <button
                      onClick={handleOpenFbConnectModal}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-blue-600/20 flex items-center gap-2"
                    >
                      <PlatformLogo platform="facebook" size="2xs" /> Liên kết Facebook
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                      Đang kết nối <strong className="text-blue-900 dark:text-blue-300">{fbChannelsList.length} Fanpage Facebook</strong> trong hệ thống
                    </span>
                    <span className="text-slate-400 dark:text-slate-400 font-normal">
                      Nhấn nút "Liên kết Facebook" ở trên để kết nối Fanpage mới
                    </span>
                  </div>

                  {loading ? (
                    <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Đang tải danh sách Fanpage...
                    </div>
                  ) : fbChannelsList.length === 0 ? (
                    <div className="p-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                        <Globe className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Chưa có Fanpage Facebook nào được liên kết</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium max-w-md mx-auto">
                          Hãy bấm nút <strong>"Liên kết Facebook"</strong> để đăng nhập và cấp quyền cho các Fanpage của bạn.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xs">
                      <table className="w-full text-left border-collapse min-w-[750px]">
                        <thead>
                          <tr className="bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                            <th className="py-3.5 px-4">#</th>
                            <th className="py-3.5 px-4">TÊN FANPAGE</th>
                            <th className="py-3.5 px-4">PAGE ID</th>
                            <th className="py-3.5 px-4">TRẠNG THÁI</th>
                            <th className="py-3.5 px-4 text-right pr-6">THAO TÁC</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm font-medium">
                          {fbChannelsList.map((p, idx) => (
                            <tr key={p.id} className="hover:bg-slate-50/70 transition">
                              <td className="py-3.5 px-4 text-slate-400 font-bold text-xs">{idx + 1}</td>
                              <td className="py-3.5 px-4 font-bold text-slate-800 flex items-center gap-3">
                                {p.avatarUrl ? (
                                  <img
                                    src={p.avatarUrl}
                                    alt={p.name}
                                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-2xs"
                                  />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                                    FB
                                  </div>
                                )}
                                <span className="text-sm font-bold text-slate-900">{p.name}</span>
                              </td>
                              <td className="py-3.5 px-4 font-mono font-bold text-xs text-pink-600">{p.uid}</td>
                              <td className="py-3.5 px-4 space-x-2">
                                {p.isConnected ? (
                                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs inline-flex items-center gap-1.5 border border-emerald-200/80">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> connected
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 font-bold text-xs inline-flex items-center gap-1.5 border border-rose-200/80">
                                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> mất kết nối
                                  </span>
                                )}
                                {p.receiveMessages ? (
                                  <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-bold text-xs inline-flex items-center gap-1.5 border border-blue-200/80">
                                    <Bell className="w-3.5 h-3.5" /> Đang nhận tin
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-bold text-xs inline-flex items-center gap-1.5 border border-slate-200/80">
                                    Tắt nhận tin
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right pr-6 space-x-2 flex items-center justify-end flex-wrap gap-y-1.5">
                                <button
                                  onClick={() => handleTestPageConfig(p.id)}
                                  disabled={testingPageId === p.id}
                                  className="px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 text-sky-700 font-bold text-xs hover:bg-sky-100 cursor-pointer transition flex items-center gap-1.5"
                                >
                                  <Zap className="w-3.5 h-3.5" />
                                  {testingPageId === p.id ? 'Đang test...' : 'Test'}
                                </button>

                                <button
                                  onClick={() => handleToggleReceive(p.id, p.receiveMessages)}
                                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${p.receiveMessages
                                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                      : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                                    }`}
                                >
                                  <Bell className="w-3.5 h-3.5" />
                                  {p.receiveMessages ? 'Tắt nhận tin' : 'Mở nhận tin'}
                                </button>

                                <button
                                  onClick={() => setDeleteTarget({ id: p.id, name: p.name, platform: p.platform })}
                                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 font-bold text-xs hover:bg-red-100 cursor-pointer transition flex items-center gap-1.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Xoá
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Fanpage Test Result Cards */}
                  {fbChannelsList.map(
                    (p) =>
                      pageTestResults[p.id] && (
                        <div
                          key={`test-card-${p.id}`}
                          className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 text-xs font-medium leading-relaxed animate-in fade-in duration-200"
                        >
                          <h5 className="font-bold text-emerald-600 text-sm flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            Page SẴN SÀNG nhận tin & comment · {pageTestResults[p.id].pageName || p.name}
                          </h5>

                          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2 text-emerald-900">
                            <p className="font-bold text-[11px] text-emerald-700 tracking-wide uppercase">
                              TRẠNG THÁI HOẠT ĐỘNG
                            </p>
                            <div className="space-y-1.5 font-bold">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Page token còn sống
                              </div>
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Webhook 'messages' (nhận tin nhắn)
                              </div>
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Webhook 'feed' (nhận comment)
                              </div>
                            </div>
                          </div>
                        </div>
                      ),
                  )}
                </div>
              </div>
            )}

            {/* FB SUB-TAB 2: AUTO-REPLY COMMENT */}
            {fbSubTab === 'autoreply' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-blue-600" /> Tự động phản hồi Comment bài viết (Facebook Page)
                    </h4>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={fbAutoReplyEnabled}
                        onChange={(e) => setFbAutoReplyEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>Bật Auto-reply</span>
                    </label>
                  </div>

                  {fbChannelsList.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 text-amber-400" />
                      <p className="text-xs font-semibold text-slate-600">Chưa có Facebook Page nào được liên kết</p>
                      <p className="text-[11px] text-slate-400 mt-1">Vui lòng liên kết Facebook Fanpage ở tab "Pages" trước.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Chọn Fanpage */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">Áp dụng cho Fanpage</label>
                        <select
                          value={selectedFbChannelId}
                          onChange={(e) => {
                            const newId = e.target.value;
                            setSelectedFbChannelId(newId);
                            loadFbCommentConfig(newId);
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-blue-500 bg-white"
                        >
                          {fbChannelsList.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.name} (Page ID: {ch.uid})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Keywords */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">
                          Từ khóa kích hoạt (phân cách bằng dấu phẩy)
                        </label>
                        <input
                          type="text"
                          value={fbKeywords}
                          onChange={(e) => setFbKeywords(e.target.value)}
                          placeholder="VD: giá, tư vấn, inbox, ib, ship, mua..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-blue-500"
                        />
                        <p className="text-[11px] text-slate-400">Để trống = tự động trả lời cho <strong>tất cả</strong> comment mới.</p>
                      </div>

                      {/* Public reply */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700 block">
                            Nội dung rep công khai dưới comment <span className="text-rose-500">*</span>
                          </label>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="text-slate-400">Chèn biến:</span>
                            <button
                              type="button"
                              onClick={() => setFbPublicReply((prev) => `${prev ? prev + ' ' : ''}{{name}}`)}
                              className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold transition cursor-pointer border border-blue-200/60"
                            >
                              + {'{{name}}'}
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={3}
                          value={fbPublicReply}
                          onChange={(e) => setFbPublicReply(e.target.value)}
                          placeholder="VD: Dạ shop chào {{name}}! Bạn check inbox để shop hỗ trợ tư vấn chi tiết nhé ạ! ❤️"
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-blue-500 resize-none"
                        />
                      </div>

                      {/* Private reply DM */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700 block">
                            (Tùy chọn) Gửi kèm tin nhắn riêng (Messenger DM) cho người comment
                          </label>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="text-slate-400">Chèn biến:</span>
                            <button
                              type="button"
                              onClick={() => setFbPrivateReply((prev) => `${prev ? prev + ' ' : ''}{{name}}`)}
                              className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold transition cursor-pointer border border-blue-200/60"
                            >
                              + {'{{name}}'}
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          value={fbPrivateReply}
                          onChange={(e) => setFbPrivateReply(e.target.value)}
                          placeholder="VD: Chào bạn {{name}}, shop đã nhận được yêu cầu của bạn qua comment..."
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-blue-500 resize-none"
                        />
                        <p className="text-[11px] text-slate-400">Meta hỗ trợ gửi tin nhắn riêng cho người comment trong vòng 7 ngày kể từ lúc comment.</p>
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={handleSaveFbCommentConfig}
                          disabled={savingFbComment || loadingFbComment}
                          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-blue-600/20 flex items-center gap-2 disabled:opacity-50"
                        >
                          {savingFbComment ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4" /> Lưu cấu hình Comment Facebook
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= MAIN TAB 3: CẤU HÌNH INSTAGRAM ================= */}
        {mainTab === 'instagram' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Sub-Tabs Navigation for Instagram */}
            <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-3 flex-wrap">
              <button
                onClick={() => setIgSubTab('accounts')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${igSubTab === 'accounts'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
              >
                <PlatformLogo platform="instagram" size="2xs" /> Tài khoản Instagram ({igChannelsList.length})
              </button>

              <button
                onClick={() => setIgSubTab('autoreply')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${igSubTab === 'autoreply'
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
              >
                <MessageSquare className="w-4 h-4" /> Auto-reply Comment
              </button>
            </div>

            {/* IG SUB-TAB 1: TÀI KHOẢN INSTAGRAM */}
            {igSubTab === 'accounts' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 flex-wrap gap-3">
                    <div>
                      <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <PlatformLogo platform="instagram" size="xs" /> Tài khoản Instagram đã kết nối ({igChannelsList.length})
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Hỗ trợ đăng nhập trực tiếp qua Instagram hoặc tự dò từ Facebook Pages đã liên kết.
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      {/* Nút 1: Đăng nhập trực tiếp Instagram */}
                      <button
                        onClick={() => {
                          setDisplayName('');
                          setIsIgDirectConnectModalOpen(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs font-bold cursor-pointer shadow-md shadow-pink-600/20 transition-all"
                      >
                        <PlatformLogo platform="instagram" size="2xs" /> + Đăng nhập trực tiếp Instagram
                      </button>

                      {/* Nút 2: Tự dò từ FB Pages */}
                      {fbChannelsList.length > 0 && (
                        <button
                          onClick={async () => {
                            try {
                              toast.loading('Đang quét Facebook Pages để tìm Instagram...', { id: 'ig-discover' });
                              const result = await ChannelService.discoverIgFromFbPages();
                              toast.dismiss('ig-discover');
                              if (result.success) {
                                toast.success(result.message);
                                loadChannels();
                              } else {
                                toast.error(result.message);
                              }
                            } catch (err: any) {
                              toast.dismiss('ig-discover');
                              toast.error(err?.message || 'Lỗi khi dò Instagram từ Facebook Pages');
                            }
                          }}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer transition-all"
                        >
                          <Search className="w-3.5 h-3.5 text-slate-500" /> Tự dò từ Fanpage FB ({fbChannelsList.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Danh sách IG Accounts đã kết nối */}
                  {igChannelsList.length === 0 ? (
                    <div className="text-center py-10 text-slate-400 space-y-4">
                      <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-pink-200/50 dark:border-pink-900/50 flex items-center justify-center mx-auto text-pink-600 dark:text-pink-400">
                        <InstagramIcon className="w-8 h-8 stroke-[1.75]" />
                      </div>
                      <div className="max-w-md mx-auto space-y-1">
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Chưa có tài khoản Instagram nào được liên kết</p>
                        <p className="text-xs text-slate-400 dark:text-slate-400 leading-relaxed font-medium">
                          Bạn có thể bấm <strong>"+ Đăng nhập trực tiếp Instagram"</strong> để đăng nhập bằng tài khoản Instagram của shop, hoặc bấm <strong>"Tự dò từ Fanpage FB"</strong> nếu Instagram đã liên kết với Page.
                        </p>
                      </div>
                      <div className="pt-2 flex justify-center gap-3">
                        <button
                          onClick={() => {
                            setDisplayName('');
                            setIsIgDirectConnectModalOpen(true);
                          }}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-pink-600/20 flex items-center gap-2"
                        >
                          <InstagramIcon className="w-4 h-4" /> Đăng nhập bằng Instagram
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-700">
                        Tài khoản Instagram đang hoạt động ({igChannelsList.length})
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {igChannelsList.map((ch) => (
                            <div key={ch.id} className="flex items-center justify-between bg-white border border-slate-200/90 rounded-2xl p-4 hover:border-pink-300 hover:shadow-xs transition">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold shrink-0 overflow-hidden shadow-2xs">
                                  {ch.avatarUrl ? (
                                    <img src={ch.avatarUrl} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <InstagramIcon className="w-5 h-5" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-bold text-slate-800 truncate">{ch.name}</p>
                                  <p className="text-xs text-slate-500 font-mono">IG ID: {ch.uid}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${ch.isConnected ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80' : 'bg-rose-50 text-rose-600 border-rose-200/80'}`}>
                                  {ch.isConnected ? <><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Sẵn sàng</> : <><AlertCircle className="w-3.5 h-3.5 text-rose-600" /> Mất kết nối</>}
                                </span>
                                <button
                                  onClick={async () => {
                                    try {
                                      setCheckingIds((prev) => new Set([...prev, ch.id]));
                                      const result = await ChannelService.testIgConfig(ch.id);
                                      if (result.isReady) {
                                        toast.success(`✅ ${result.accountName}: Token hoạt động tốt`);
                                      } else {
                                        toast.error(`❌ ${result.accountName}: Token đã hết hạn — cần liên kết lại`);
                                      }
                                    } catch {
                                      toast.error('Lỗi kiểm tra trạng thái');
                                    } finally {
                                      setCheckingIds((prev) => {
                                        const next = new Set(prev);
                                        next.delete(ch.id);
                                        return next;
                                      });
                                    }
                                  }}
                                  disabled={checkingIds.has(ch.id)}
                                  className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
                                  title="Kiểm tra kết nối"
                                >
                                  {checkingIds.has(ch.id) ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FlaskConical className="w-3.5 h-3.5" />}
                                </button>
                                <button
                                  onClick={() => setDeleteTarget({ id: ch.id, name: ch.name, platform: ch.platform })}
                                  className="p-2 rounded-xl bg-rose-50 text-rose-600 border border-rose-200/60 hover:bg-rose-100 cursor-pointer"
                                  title="Ngắt kết nối"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Hướng dẫn setup Instagram Professional */}
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
                  <h5 className="text-xs font-bold text-amber-800 flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5" /> Hướng dẫn thiết lập tài khoản Instagram Business
                  </h5>
                  <ol className="text-[11px] text-amber-700 space-y-1.5 list-decimal list-inside font-medium leading-relaxed">
                    <li>Chuyển Instagram sang tài khoản <strong>Professional / Business</strong> (Trên app IG: Cài đặt → Tài khoản → Chuyển sang tài khoản chuyên nghiệp).</li>
                    <li>Liên kết Instagram Professional Account với <strong>Facebook Page</strong> trong <strong>Meta Business Suite</strong> (Cài đặt → Tài khoản đã liên kết).</li>
                    <li>Bật quyền truy cập tin nhắn trên Instagram (Cài đặt → Quyền riêng tư → Tin nhắn → Cho phép truy cập vào tin nhắn).</li>
                    <li>Quay lại đây nhấn <strong>"Quét &amp; Liên kết Instagram"</strong> — hệ thống sẽ tự tìm và kết nối tất cả IG Business Account thuộc các Facebook Page của bạn.</li>
                  </ol>
                </div>
              </div>
            )}

            {/* IG SUB-TAB 2: AUTO-REPLY COMMENT */}
            {igSubTab === 'autoreply' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-pink-600" /> Tự động phản hồi Comment bài viết (Instagram Post / Reel)
                    </h4>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={igAutoReplyEnabled}
                        onChange={(e) => setIgAutoReplyEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-pink-600"
                      />
                      <span>Bật Auto-reply</span>
                    </label>
                  </div>

                  {igChannelsList.length === 0 ? (
                    <div className="text-center py-8 text-slate-400">
                      <AlertCircle className="w-8 h-8 mx-auto mb-2 text-amber-400" />
                      <p className="text-xs font-semibold text-slate-600">Chưa có tài khoản Instagram nào được liên kết</p>
                      <p className="text-[11px] text-slate-400 mt-1">Vui lòng liên kết tài khoản Instagram ở tab "Tài khoản Instagram" trước.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Chọn tài khoản Instagram */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">Áp dụng cho tài khoản Instagram</label>
                        <select
                          value={selectedIgChannelId}
                          onChange={(e) => {
                            const newId = e.target.value;
                            setSelectedIgChannelId(newId);
                            loadIgCommentConfig(newId);
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-pink-500 bg-white"
                        >
                          {igChannelsList.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.name.startsWith('@') ? ch.name : `@${ch.name}`} (IG ID: {ch.uid})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Keywords */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">
                          Từ khóa kích hoạt (phân cách bằng dấu phẩy)
                        </label>
                        <input
                          type="text"
                          value={igKeywords}
                          onChange={(e) => setIgKeywords(e.target.value)}
                          placeholder="VD: giá, price, dm, shop, tư vấn..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-pink-500"
                        />
                        <p className="text-[11px] text-slate-400">Để trống = tự động trả lời cho <strong>tất cả</strong> comment mới trên Instagram Post / Reel.</p>
                      </div>

                      {/* Public reply */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700 block">
                            Nội dung rep công khai dưới comment Instagram <span className="text-rose-500">*</span>
                          </label>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="text-slate-400">Chèn biến:</span>
                            <button
                              type="button"
                              onClick={() => setIgPublicReply((prev) => `${prev ? prev + ' ' : ''}{{name}}`)}
                              className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 hover:bg-pink-100 font-semibold transition cursor-pointer border border-pink-200/60"
                            >
                              + {'{{name}}'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setIgPublicReply((prev) => `${prev ? prev + ' ' : ''}@{{username}}`)}
                              className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 hover:bg-purple-100 font-semibold transition cursor-pointer border border-purple-200/60"
                            >
                              + {'@{{username}}'}
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={3}
                          value={igPublicReply}
                          onChange={(e) => setIgPublicReply(e.target.value)}
                          placeholder="VD: Dạ shop chào {{name}}! Bạn check direct message (DM) để shop hỗ trợ tư vấn nhé! ✨"
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-pink-500 resize-none"
                        />
                      </div>

                      {/* Private reply DM */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700 block">
                            (Tùy chọn) Gửi kèm tin nhắn riêng (Instagram DM) cho người comment
                          </label>
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="text-slate-400">Chèn biến:</span>
                            <button
                              type="button"
                              onClick={() => setIgPrivateReply((prev) => `${prev ? prev + ' ' : ''}{{name}}`)}
                              className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-700 hover:bg-pink-100 font-semibold transition cursor-pointer border border-pink-200/60"
                            >
                              + {'{{name}}'}
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          value={igPrivateReply}
                          onChange={(e) => setIgPrivateReply(e.target.value)}
                          placeholder="VD: Chào bạn {{name}}! Cảm ơn bạn đã quan tâm đến sản phẩm của shop trên Instagram..."
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-pink-500 resize-none"
                        />
                        <p className="text-[11px] text-slate-400">Gửi tự động tin nhắn DM trực tiếp đến Instagram của khách hàng khi họ comment.</p>
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={handleSaveIgCommentConfig}
                          disabled={savingIgComment || loadingIgComment}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-pink-600/20 flex items-center gap-2 disabled:opacity-50"
                        >
                          {savingIgComment ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4" /> Lưu cấu hình Comment Instagram
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= MODAL: LIÊN KẾT FACEBOOK (OAUTH) ================= */}
      {isFbConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-[480px] p-4 sm:p-6 space-y-4 sm:space-y-5 animate-in zoom-in-95 duration-150 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsFbConnectModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="flex items-start gap-3 pr-6">
              <PlatformLogo platform="facebook" size="lg" className="shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900">
                  Liên kết Facebook Fanpage (Meta)
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Đăng nhập qua Meta OAuth để tự động đồng bộ Fanpage và nhận tin nhắn / bình luận trực tiếp.
                </p>
              </div>
            </div>

            <form onSubmit={handleStartFbConnect} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Tên gợi nhớ liên kết <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="VD: Facebook chính, Fanpage Cửa hàng..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">Mục đích sử dụng</label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="VD: Chăm sóc khách hàng, Bán hàng..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">Ghi chú</label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Dùng cho trang fanpage chính thức..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFbConnectModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={connecting}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-blue-600/20 flex items-center gap-2 disabled:opacity-50"
                >
                  {connecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang chuyển đến Facebook...
                    </>
                  ) : (
                    <>
                      <PlatformLogo platform="facebook" size="2xs" /> Đăng nhập qua Facebook
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: LIÊN KẾT INSTAGRAM (2 OPTIONS) ================= */}
      {isIgDirectConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-[540px] p-4 sm:p-6 space-y-4 sm:space-y-5 animate-in zoom-in-95 duration-150 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsIgDirectConnectModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="flex items-start gap-3 pr-6">
              <PlatformLogo platform="instagram" size="lg" className="shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-slate-900">
                  Liên kết tài khoản Instagram Business
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed font-medium">
                  Hỗ trợ 2 phương thức kết nối linh hoạt phù hợp với cấu hình tài khoản của bạn.
                </p>
              </div>
            </div>

            {/* 2 LỰA CHỌN KẾT NỐI */}
            <div className="space-y-3.5 pt-1">
              {/* OPTION 1: ĐĂNG NHẬP TRỰC TIẾP INSTAGRAM */}
              <div className="border border-purple-200 bg-gradient-to-br from-purple-50/70 via-pink-50/40 to-white rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PlatformLogo platform="instagram" size="md" className="shadow-xs" />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                        1. Đăng nhập trực tiếp bằng Instagram
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-pink-100 text-pink-700">Khuyên dùng</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium leading-relaxed mt-0.5">
                        Kết nối trực tiếp tài khoản Instagram Business/Creator nhanh chóng.
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleStartIgDirectConnect} className="space-y-3 pt-1 border-t border-purple-100">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-700 block">
                      Tên gợi nhớ cho kênh (Tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="VD: Shop Thời Trang IG, Kênh IG Chính..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-pink-500 transition"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={connecting}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-pink-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {connecting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Đang mở cửa sổ Instagram...
                      </>
                    ) : (
                      <>
                        <PlatformLogo platform="instagram" size="2xs" /> Mở đăng nhập trực tiếp Instagram
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* OPTION 2: TỰ DÒ TỪ FACEBOOK PAGE */}
              <div className="border border-slate-200 bg-slate-50/70 rounded-2xl p-4 space-y-3 hover:border-slate-300 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <PlatformLogo platform="facebook" size="md" className="shadow-xs" />
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                        2. Tự dò từ Facebook Fanpage đã kết nối
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-700">Tự động</span>
                      </h4>
                      <p className="text-[11px] text-slate-500 font-medium leading-relaxed mt-0.5">
                        Quét tất cả Fanpage Facebook bạn đã kết nối trong ViChat để tự động tìm tài khoản IG liên kết.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-200/80">
                  <button
                    type="button"
                    disabled={discoveringIg}
                    onClick={handleDiscoverIg}
                    className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {discoveringIg ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Đang quét Facebook Pages...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 text-blue-600" /> Quét &amp; Liên kết từ Facebook Page
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setIsIgDirectConnectModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: DANH BẠ ZALO ================= */}
      {activeZaloChannel && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-[95vw] sm:max-w-xl p-4 sm:p-6 space-y-4 animate-in zoom-in-95 duration-150 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setActiveZaloChannel(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="flex items-start gap-3">
              <PlatformLogo platform="zalo" size="md" className="shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-slate-900">
                  Danh bạ bạn bè Zalo — {activeZaloChannel.name}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Danh sách bạn bè đã đồng bộ từ tài khoản Zalo cá nhân.
                </p>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm bạn bè theo tên / SĐT / User ID..."
                value={friendSearch}
                onChange={(e) => setFriendSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition"
              />
            </div>

            <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {loadingFriends ? (
                <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" /> Đang tải danh bạ...
                </div>
              ) : filteredFriends.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">Không tìm thấy bạn bè nào.</div>
              ) : (
                filteredFriends.map((f) => (
                  <div key={f.userId} className="p-3 flex items-center justify-between hover:bg-slate-50 transition">
                    <div className="flex items-center gap-3">
                      {f.avatar ? (
                        <img src={f.avatar} alt={f.displayName} className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-bold text-xs flex items-center justify-center">
                          {f.displayName.charAt(0)}
                        </div>
                      )}
                      <div>
                        <p className="font-bold text-xs text-slate-800">{f.displayName}</p>
                        <p className="text-[11px] text-slate-400 font-mono">{f.userId}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: MÃ QR (ZALO / TELEGRAM) ================= */}
      {modalType && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-[92vw] sm:max-w-sm p-4 sm:p-6 text-center space-y-4 animate-in zoom-in-95 duration-150 relative">
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="flex flex-col items-center gap-2">
              <PlatformLogo platform={modalType} size="lg" className="shadow-md" />
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Kết nối tài khoản {modalType === 'zalo' ? 'Zalo' : 'Telegram'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Dùng ứng dụng {modalType === 'zalo' ? 'Zalo' : 'Telegram'} trên điện thoại quét mã QR bên dưới
                </p>
              </div>
            </div>

            <div className="w-48 h-48 sm:w-56 sm:h-56 mx-auto border-2 border-slate-100 rounded-2xl p-2 flex items-center justify-center bg-slate-50 relative overflow-hidden shadow-inner">
              {isInitializing ? (
                <div className="flex flex-col items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-7 h-7 animate-spin text-primary-500" />
                  <span>Đang khởi tạo mã QR...</span>
                </div>
              ) : qrCode ? (
                <img src={qrCode} alt="QR Code" className="w-full h-full object-contain rounded-xl" />
              ) : (
                <div className="text-xs text-slate-400">Chưa có mã QR.</div>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs font-semibold text-slate-700">{statusMsg || 'Đang chờ bạn quét mã QR...'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tùy chọn Xóa / Làm sạch dữ liệu Kênh */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-[95vw] sm:max-w-lg p-4 sm:p-6 space-y-4 sm:space-y-5 animate-in zoom-in-95 duration-150 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setDeleteTarget(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Quản lý dữ liệu kênh: {deleteTarget.name}
                </h3>
                <p className="text-xs text-slate-500">Vui lòng chọn 1 trong 3 tùy chọn xử lý bên dưới:</p>
              </div>
            </div>

            <div className="space-y-3">
              {/* Option 1 */}
              <label
                onClick={() => setDeleteMode('disconnect')}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition ${deleteMode === 'disconnect'
                    ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
              >
                <input
                  type="radio"
                  name="deleteMode"
                  checked={deleteMode === 'disconnect'}
                  onChange={() => setDeleteMode('disconnect')}
                  className="mt-0.5 text-primary-600 focus:ring-primary-500"
                />
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span>
                      {deleteTarget.platform === 'zalo' || deleteTarget.platform === 'telegram'
                        ? '1. Đăng xuất & Ngắt kết nối (Giữ nguyên dữ liệu)'
                        : '1. Ngắt kết nối kênh (Giữ nguyên dữ liệu)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {deleteTarget.platform === 'zalo' || deleteTarget.platform === 'telegram'
                      ? 'Đăng xuất tài khoản khỏi hệ thống và dừng bộ lắng nghe tin nhắn. Giữ nguyên 100% cuộc hội thoại, tin nhắn và thông tin khách hàng cũ. Bạn có thể quét QR đăng nhập lại bất cứ lúc nào.'
                      : 'Dừng bộ lắng nghe tin nhắn của kênh. Giữ nguyên 100% cuộc hội thoại, tin nhắn và khách hàng cũ trong hệ thống. Khi kết nối lại sau này, dữ liệu vẫn được nối khớp.'}
                  </p>
                </div>
              </label>

              {/* Option 2 */}
              <label
                onClick={() => setDeleteMode('clear_data')}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition ${deleteMode === 'clear_data'
                    ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
              >
                <input
                  type="radio"
                  name="deleteMode"
                  checked={deleteMode === 'clear_data'}
                  onChange={() => setDeleteMode('clear_data')}
                  className="mt-0.5 text-amber-600 focus:ring-amber-500"
                />
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                    <span>
                      {deleteTarget.platform === 'zalo' || deleteTarget.platform === 'telegram'
                        ? '2. Chỉ xóa sạch dữ liệu của kênh (Không đăng xuất - Giữ lại kênh)'
                        : '2. Chỉ xóa sạch dữ liệu của kênh (Giữ lại kênh chat)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {deleteTarget.platform === 'zalo' || deleteTarget.platform === 'telegram'
                      ? 'Giữ nguyên phiên đăng nhập và kết nối của kênh. Xóa sạch toàn bộ cuộc hội thoại, tin nhắn và khách hàng thuộc kênh này trong DB để test lại từ đầu.'
                      : 'Giữ lại thông tin kênh và cấu hình kết nối. Xóa sạch toàn bộ cuộc hội thoại, tin nhắn và khách hàng thuộc kênh này trong DB để test lại từ đầu.'}
                  </p>
                </div>
              </label>

              {/* Option 3 */}
              <label
                onClick={() => setDeleteMode('purge_all')}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition ${deleteMode === 'purge_all'
                    ? 'border-red-500 bg-red-50/50 dark:bg-red-950/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
              >
                <input
                  type="radio"
                  name="deleteMode"
                  checked={deleteMode === 'purge_all'}
                  onChange={() => setDeleteMode('purge_all')}
                  className="mt-0.5 text-red-600 focus:ring-red-500"
                />
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-red-800 dark:text-red-400 flex items-center gap-1.5">
                    <span>
                      {deleteTarget.platform === 'zalo' || deleteTarget.platform === 'telegram'
                        ? '3. Đăng xuất & Xóa sạch tất cả (Kênh + Toàn bộ dữ liệu)'
                        : '3. Xóa sạch tất cả (Kênh + Toàn bộ dữ liệu)'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {deleteTarget.platform === 'zalo' || deleteTarget.platform === 'telegram'
                      ? 'Đăng xuất phiên làm việc, hủy bộ lắng nghe tin nhắn và xóa vĩnh viễn cả kênh chat lẫn toàn bộ dữ liệu cuộc hội thoại, tin nhắn, khách hàng liên quan khỏi hệ thống.'
                      : 'Xóa vĩnh viễn cả kênh chat lẫn toàn bộ dữ liệu cuộc hội thoại, tin nhắn, khách hàng liên quan khỏi hệ thống.'}
                  </p>
                </div>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 font-bold text-xs transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingChannel}
                className={`px-4 py-2 rounded-xl font-bold text-xs text-white transition cursor-pointer flex items-center gap-1.5 shadow-2xs ${deleteMode === 'purge_all'
                    ? 'bg-red-600 hover:bg-red-700'
                    : deleteMode === 'clear_data'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-primary-600 hover:bg-primary-700'
                  }`}
              >
                {deletingChannel ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xử lý...</span>
                  </>
                ) : (
                  <span>Thực hiện</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
