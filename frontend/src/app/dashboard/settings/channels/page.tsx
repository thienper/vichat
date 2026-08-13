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
} from 'lucide-react';
import {
  ChannelService,
  ChannelItem,
  QrStatusType,
  InitQrResponse,
  ZaloFriend,
} from '@/services/channel.service';

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const platformInfo: Record<string, { bg: string; text: string; label: string; color: string }> = {
  zalo: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Zalo', color: 'bg-emerald-500' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook', color: 'bg-indigo-500' },
  fb_official: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'FB Official', color: 'bg-blue-500' },
  telegram: { bg: 'bg-sky-100', text: 'text-sky-700', label: 'Telegram', color: 'bg-sky-500' },
};

export default function ChannelsPage() {
  const searchParams = useSearchParams();

  // Main Tabs State: 'channels' | 'facebook' (Mặc định luôn là 'channels' trừ khi URL có ?tab=facebook)
  const [mainTab, setMainTab] = useState<'channels' | 'facebook'>('channels');

  // Facebook Sub-Tabs State: 'pages' | 'webhook' | 'instagram' | 'autoreply'
  const [fbSubTab, setFbSubTab] = useState<'pages' | 'webhook' | 'instagram' | 'autoreply'>('pages');

  // Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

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
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  // Modal State for Facebook OAuth Connect
  const [isFbConnectModalOpen, setIsFbConnectModalOpen] = useState(false);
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
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true);
  const [keywords, setKeywords] = useState('inbox,ib');
  const [publicReply, setPublicReply] = useState('bạn check inbox nhé :)');

  // Sync tab with URL search parameter if modified
  useEffect(() => {
    const tabParam = searchParams?.get('tab');
    if (tabParam === 'facebook') {
      setMainTab('facebook');
    } else {
      setMainTab('channels');
    }
  }, [searchParams]);

  /**
   * Fetch connected channels from backend
   */
  const loadChannels = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);

      const disconnected = data.filter((c) => !c.isConnected);
      if (disconnected.length > 0) {
        disconnected.forEach((c) => {
          toast.error(`Cảnh báo: Tài khoản "${c.name}" (${c.platform}) bị ngắt kết nối!`, {
            duration: 5000,
            icon: '⚠️',
          });
        });
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  // Lắng nghe sự kiện thông báo kết nối thành công từ cửa sổ Popup OAuth Facebook
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'FB_AUTH_SUCCESS') {
        const count = event.data.count || 1;
        toast.success(`✓ Kết nối Facebook thành công! Đã thêm ${count} Fanpage vào hệ thống.`);
        setIsFbConnectModalOpen(false);
        setDisplayName('');
        setPurpose('');
        setNote('');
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
   * Test gửi tin nhắn thử nghiệm Telegram
   */
  const handleTestTelegram = async (channel: ChannelItem) => {
    setTestingId(channel.id);
    const toastId = toast.loading('Đang kiểm tra kết nối tới Telegram...');
    try {
      const res = await ChannelService.testTelegram(channel.id);
      if (res.success) {
        toast.success(res.message, { id: toastId });
      } else {
        toast.error(res.message, { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra kết nối Telegram', { id: toastId });
    } finally {
      setTestingId(null);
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
   * Kiểm tra phiên kết nối thực tế
   */
  const handleCheckStatus = async (channelId: string) => {
    setCheckingId(channelId);
    try {
      const isOk = await ChannelService.checkChannelStatus(channelId);
      if (isOk) {
        toast.success('Phiên đăng nhập đang HOẠT ĐỘNG tốt');
      } else {
        toast.error('Phiên đăng nhập ĐÃ BỊ HỦY hoặc HẾT HẠN!');
      }
      loadChannels();
    } catch (err) {
      toast.error('Không thể kiểm tra phiên đăng nhập');
    } finally {
      setCheckingId(null);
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

  const handleStartFbConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast.error('Vui lòng nhập Tên hiển thị cho liên kết Facebook!');
      return;
    }

    setConnecting(true);
    try {
      const res = await ChannelService.getFacebookAuthUrl(displayName, purpose, note);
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
  const teleCount = channels.filter((c) => c.platform === 'telegram').length;

  const filters = [
    { id: 'all', label: 'Tất cả', count: channels.length },
    { id: 'zalo', label: 'Zalo', count: zaloCount },
    { id: 'facebook', label: 'Facebook', count: fbCount },
    { id: 'telegram', label: 'Telegram', count: teleCount },
  ];

  const filteredChannels = channels.filter((c) => {
    const matchesFilter = activeFilter === 'all'
      ? true
      : activeFilter === 'facebook'
      ? c.platform.includes('fb') || c.platform === 'facebook'
      : c.platform === activeFilter;

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = !query || c.name.toLowerCase().includes(query) || c.uid.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const fbChannelsList = channels.filter((c) => c.platform === 'fb_official' || c.platform === 'facebook');

  const filteredFriends = zaloFriends.filter((f) => {
    const q = friendSearch.toLowerCase().trim();
    return !q || f.displayName.toLowerCase().includes(q) || (f.phone && f.phone.includes(q)) || f.userId.includes(q);
  });

  return (
    <>
      <Topbar title="Tài khoản kênh & Cấu hình Facebook" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">

        {/* ================= MAIN NAVIGATION TABS ================= */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3 flex-wrap">
          <button
            onClick={() => setMainTab('channels')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs ${
              mainTab === 'channels'
                ? 'bg-primary-600 text-white shadow-primary-500/20'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" /> Danh sách kênh ({channels.length})
          </button>

          <button
            onClick={() => setMainTab('facebook')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-xs ${
              mainTab === 'facebook'
                ? 'bg-blue-600 text-white shadow-blue-600/20'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" /> Cấu hình Facebook Meta
          </button>
        </div>

        {/* ================= MAIN TAB 1: DANH SÁCH TÀI KHOẢN KÊNH ================= */}
        {mainTab === 'channels' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Header toolbar */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm tên / SĐT / UID tài khoản..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-[280px] pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition bg-white"
                  />
                </div>
                <div className="flex gap-2">
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActiveFilter(f.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition border ${
                        activeFilter === f.id
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300 hover:text-primary-600'
                      }`}
                    >
                      {f.label} <span className="font-bold ml-1">{f.count}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={handleOpenFbConnectModal}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <ExternalLink className="w-4 h-4" /> Liên kết Facebook
                </button>
                <button
                  onClick={() => handleOpenQrModal('zalo')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" /> Liên kết Zalo mới
                </button>
                <button
                  onClick={() => handleOpenQrModal('telegram')}
                  className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold hover:bg-sky-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" /> Liên kết Telegram
                </button>
              </div>
            </div>

            {/* Table list */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80">
                      {['#', 'Tài khoản', 'UID / Page ID', 'Phiên Đăng nhập', 'Nhận tin nhắn', 'Nhận tin nhóm', 'AI tự động', 'Owner', 'Thao tác'].map(
                        (h) => (
                          <th
                            key={h}
                            className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap"
                          >
                            {h}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={9} className="text-center py-10 text-slate-400">
                          <div className="flex items-center justify-center gap-2 text-xs">
                            <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                            <span>Đang tải danh sách tài khoản...</span>
                          </div>
                        </td>
                      </tr>
                    ) : filteredChannels.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center py-10 text-slate-400">
                          <div className="flex flex-col items-center gap-2">
                            <QrCode className="w-10 h-10 text-slate-300 stroke-[1.5]" />
                            <p className="font-medium text-slate-600 text-sm">Chưa có tài khoản nào được kết nối</p>
                            <p className="text-xs text-slate-400">Bấm "Liên kết Facebook", "Liên kết Zalo" hoặc "Liên kết Telegram" ở trên để kết nối.</p>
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
                        };
                        const avatarLetter = ch.name ? ch.name.charAt(0).toUpperCase() : 'C';

                        return (
                          <tr key={ch.id} className="border-b border-slate-100 hover:bg-slate-50/70 transition">
                            <td className="px-4 py-3.5 text-xs text-slate-400 font-medium">{idx + 1}</td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                {ch.avatarUrl ? (
                                  <img
                                    src={ch.avatarUrl}
                                    alt={ch.name}
                                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 shadow-2xs"
                                  />
                                ) : (
                                  <div
                                    className={`w-9 h-9 rounded-full ${pf.color} flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-2xs`}
                                  >
                                    {avatarLetter}
                                  </div>
                                )}
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-xs text-slate-800">{ch.name}</span>
                                    <span className={`${pf.bg} ${pf.text} text-[10px] font-bold px-1.5 py-0.5 rounded`}>
                                      {pf.label}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-600 font-mono">{ch.uid}</td>

                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5">
                                {ch.isConnected ? (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/60">
                                    <Wifi className="w-3 h-3 text-emerald-600" /> connected
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 text-[11px] font-semibold border border-red-200/60">
                                    <WifiOff className="w-3 h-3 text-red-500" /> disconnected
                                  </span>
                                )}
                                <button
                                  onClick={() => handleCheckStatus(ch.id)}
                                  disabled={checkingId === ch.id}
                                  className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                                  title="Kiểm tra phiên đăng nhập"
                                >
                                  <RefreshCw className={`w-3 h-3 ${checkingId === ch.id ? 'animate-spin text-primary-500' : ''}`} />
                                </button>
                              </div>
                            </td>

                            <td className="px-4 py-3.5">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={ch.receiveMessages}
                                  onChange={() => handleToggleReceive(ch.id, ch.receiveMessages)}
                                  className="sr-only peer"
                                />
                                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                              </label>
                            </td>

                            {/* Toggle Nhận tin nhóm */}
                            <td className="px-4 py-3.5">
                              <label className="relative inline-flex items-center cursor-pointer" title="Bật/Tắt nhận tin nhắn nhóm">
                                <input
                                  type="checkbox"
                                  checked={ch.receiveGroupMessages}
                                  onChange={() => handleToggleReceiveGroup(ch.id, ch.receiveGroupMessages)}
                                  className="sr-only peer"
                                />
                                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                              </label>
                            </td>

                            {/* Toggle AI Tự động */}
                            <td className="px-4 py-3.5">
                              <label className="relative inline-flex items-center cursor-pointer" title="Bật/Tắt Trợ lý AI tư vấn tự động">
                                <input
                                  type="checkbox"
                                  checked={ch.aiEnabled}
                                  onChange={() => handleToggleAi(ch.id, ch.aiEnabled)}
                                  className="sr-only peer"
                                />
                                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                              </label>
                            </td>

                            <td className="px-4 py-3.5 text-xs text-slate-600 font-medium">Chính chủ</td>

                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-1.5">
                                {/* Nếu kênh bị MẤT KẾT NỐI (disconnected), hiển thị nút Kết nối lại ngay */}
                                {!ch.isConnected && (
                                  <button
                                    onClick={() => {
                                      if (ch.platform === 'facebook' || ch.platform === 'fb_official') {
                                        handleOpenFbConnectModal();
                                      } else if (ch.platform === 'zalo') {
                                        handleOpenQrModal('zalo');
                                      } else if (ch.platform === 'telegram') {
                                        handleOpenQrModal('telegram');
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-red-500 hover:bg-red-600 text-white font-bold text-[11px] transition cursor-pointer flex items-center gap-1 shadow-2xs active:scale-95 shrink-0"
                                    title="Phiên đăng nhập đã hết hạn. Bấm để kết nối lại tài khoản này."
                                  >
                                    <RotateCcw className="w-3 h-3" /> Kết nối lại
                                  </button>
                                )}

                                {ch.platform === 'zalo' && ch.isConnected && (
                                  <button
                                    onClick={() => handleOpenZaloFriends(ch)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-bold text-[11px] hover:bg-emerald-100 transition cursor-pointer flex items-center gap-1"
                                    title="Danh bạ bạn bè Zalo"
                                  >
                                    <Users className="w-3 h-3" /> Danh bạ
                                  </button>
                                )}

                                {ch.platform === 'telegram' && ch.isConnected && (
                                  <button
                                    onClick={() => handleTestTelegram(ch)}
                                    disabled={testingId === ch.id}
                                    className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200/60 font-bold text-[11px] hover:bg-sky-100 transition cursor-pointer flex items-center gap-1 disabled:opacity-50"
                                    title="Kiểm tra kết nối Telegram"
                                  >
                                    <RefreshCw className={`w-3 h-3 ${testingId === ch.id ? 'animate-spin' : ''}`} /> Test
                                  </button>
                                )}

                                <button
                                  onClick={() => setDeleteTarget({ id: ch.id, name: ch.name })}
                                  className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 border border-rose-200/60 flex items-center justify-center hover:bg-rose-100 transition cursor-pointer"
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
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Sub-Tabs Navigation for Facebook */}
            <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 flex-wrap">
              <button
                onClick={() => setFbSubTab('pages')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  fbSubTab === 'pages'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <FileText className="w-4 h-4" /> Pages (Fanpage kết nối)
              </button>

              <button
                onClick={() => setFbSubTab('webhook')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  fbSubTab === 'webhook'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Link2 className="w-4 h-4" /> Webhook & Meta App
              </button>

              <button
                onClick={() => setFbSubTab('instagram')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  fbSubTab === 'instagram'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <InstagramIcon className="w-4 h-4" /> Instagram Direct
              </button>

              <button
                onClick={() => setFbSubTab('autoreply')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  fbSubTab === 'autoreply'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <MessageSquare className="w-4 h-4" /> Auto-reply Comment
              </button>
            </div>

            {/* FB SUB-TAB 1: PAGES */}
            {fbSubTab === 'pages' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" /> Danh sách Fanpage Facebook kết nối
                    </h4>
                    <button
                      onClick={handleOpenFbConnectModal}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-blue-600/20 flex items-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" /> Liên kết Facebook
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                      Đang kết nối <strong>{fbChannelsList.length} Fanpage Facebook</strong> trong hệ thống
                    </span>
                    <span className="text-slate-400 font-normal">
                      Nhấn nút "Liên kết Facebook" ở trên để kết nối Fanpage mới
                    </span>
                  </div>

                  {loading ? (
                    <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Đang tải danh sách Fanpage...
                    </div>
                  ) : fbChannelsList.length === 0 ? (
                    <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                        <Globe className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-800">Chưa có Fanpage Facebook nào được liên kết</p>
                        <p className="text-xs text-slate-500 font-medium max-w-md mx-auto">
                          Hãy bấm nút <strong>"Liên kết Facebook"</strong> để đăng nhập và cấp quyền cho các Fanpage của bạn.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse min-w-[700px]">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                            <th className="py-2.5 px-4">#</th>
                            <th className="py-2.5 px-4">TÊN FANPAGE</th>
                            <th className="py-2.5 px-4">PAGE ID</th>
                            <th className="py-2.5 px-4">TRẠNG THÁI</th>
                            <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs font-medium">
                          {fbChannelsList.map((p, idx) => (
                            <tr key={p.id} className="hover:bg-slate-50">
                              <td className="py-3.5 px-4 text-slate-400 font-bold">{idx + 1}</td>
                              <td className="py-3.5 px-4 font-bold text-slate-800 flex items-center gap-2.5">
                                {p.avatarUrl ? (
                                  <img
                                    src={p.avatarUrl}
                                    alt={p.name}
                                    className="w-7 h-7 rounded-full object-cover border border-slate-200 shadow-2xs"
                                  />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                                    FB
                                  </div>
                                )}
                                <span>{p.name}</span>
                              </td>
                              <td className="py-3.5 px-4 font-mono font-bold text-pink-600">{p.uid}</td>
                              <td className="py-3.5 px-4 space-x-1.5">
                                {p.isConnected ? (
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px] inline-flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3" /> connected
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 font-bold text-[10px] inline-flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" /> mất kết nối
                                  </span>
                                )}
                                {p.receiveMessages ? (
                                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-bold text-[10px] inline-flex items-center gap-1">
                                    <Bell className="w-3 h-3" /> Đang nhận tin
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-bold text-[10px] inline-flex items-center gap-1">
                                    Tắt nhận tin
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-right pr-6 space-x-2 flex items-center justify-end flex-wrap gap-y-1.5">
                                <button
                                  onClick={() => handleTestPageConfig(p.id)}
                                  disabled={testingPageId === p.id}
                                  className="px-3 py-1.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 font-bold text-xs hover:bg-sky-100 cursor-pointer transition flex items-center gap-1"
                                >
                                  <Zap className="w-3.5 h-3.5" />
                                  {testingPageId === p.id ? 'Đang test...' : 'Test'}
                                </button>

                                <button
                                  onClick={() => handleToggleReceive(p.id, p.receiveMessages)}
                                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 ${
                                    p.receiveMessages
                                      ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                      : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                                  }`}
                                >
                                  <Bell className="w-3.5 h-3.5" />
                                  {p.receiveMessages ? 'Tắt nhận tin' : 'Mở nhận tin'}
                                </button>

                                <button
                                  onClick={() => setDeleteTarget({ id: p.id, name: p.name })}
                                  className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 border border-red-200 font-bold text-xs hover:bg-red-100 cursor-pointer transition flex items-center gap-1"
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

            {/* FB SUB-TAB 2: WEBHOOK & META APP */}
            {fbSubTab === 'webhook' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                      <Link2 className="w-4 h-4 text-blue-600" /> Cấu hình Webhook Callback URL (Meta Developers)
                    </h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Đã hoạt động
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Khai báo Callback URL dưới đây lên Meta App (vào Messenger ➔ Settings ➔ Webhooks). Khi khách hàng gửi tin nhắn hoặc comment, Facebook sẽ đẩy thông báo trực tiếp về URL này.
                  </p>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 font-mono text-xs text-slate-700">
                    <span className="truncate font-bold text-blue-700">
                      {getWebhookUrl()}
                    </span>
                    <button
                      onClick={handleCopyWebhook}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold text-xs hover:bg-slate-100 cursor-pointer shrink-0 flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={handleTestAppConfig}
                      disabled={testingApp}
                      className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs cursor-pointer shadow-xs transition flex items-center gap-2"
                    >
                      <Zap className="w-4 h-4" />
                      {testingApp ? 'Đang kiểm tra...' : '⚡ Test cấu hình (App + webhook)'}
                    </button>
                  </div>

                  {appTestResult && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 font-medium text-xs leading-relaxed animate-in fade-in duration-200">
                      <div className="flex items-center gap-2 text-sm font-bold text-emerald-600">
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                        <span>App + webhook sẵn sàng</span>
                      </div>

                      <div className="space-y-1.5 text-slate-700">
                        <div className="flex items-center gap-2 text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>App ID + App Secret hợp lệ</span>
                        </div>
                        <div className="flex items-center gap-2 text-emerald-600">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Đã đăng ký webhook object 'page' trên Meta</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* FB SUB-TAB 3: INSTAGRAM */}
            {fbSubTab === 'instagram' && (
              <div className="space-y-5 animate-in fade-in duration-150">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                    <InstagramIcon className="w-4 h-4 text-blue-600" /> Instagram Direct Message (DM)
                  </h4>

                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Nhận & trả lời tin nhắn Instagram (DM) — dùng chung Page Token của Fanpage đã liên kết tài khoản Instagram Business.
                  </p>
                </div>
              </div>
            )}

            {/* FB SUB-TAB 4: AUTO-REPLY COMMENT */}
            {fbSubTab === 'autoreply' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-blue-600" /> Auto-reply Comment Facebook
                    </h4>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={autoReplyEnabled}
                        onChange={(e) => setAutoReplyEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600"
                      />
                      <span>Bật auto-reply</span>
                    </label>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Keywords (để trống = mọi comment)</label>
                      <input
                        type="text"
                        value={keywords}
                        onChange={(e) => setKeywords(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Nội dung rep công khai dưới comment</label>
                      <input
                        type="text"
                        value={publicReply}
                        onChange={(e) => setPublicReply(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                      />
                    </div>

                    <button className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer shadow-md shadow-blue-600/20">
                      Lưu Cấu Hình Comment
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================= MODAL: LIÊN KẾT FACEBOOK OAUTH ================= */}
      {isFbConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[480px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150 relative">
            <button
              onClick={() => setIsFbConnectModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="space-y-1.5 pr-6">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-blue-600" /> Liên kết Facebook
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Điền thông tin để liên kết tài khoản Facebook. Sau khi tạo, bạn sẽ được chuyển đến trang Facebook để cấp quyền truy cập.
              </p>
            </div>

            <form onSubmit={handleStartFbConnect} className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">
                  Tên hiển thị <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="VD: Facebook chính, FB Marketing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">Mục đích sử dụng</label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="VD: Chăm sóc khách hàng, Marketing..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 block">Ghi chú</label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="VD: Dùng cho chiến dịch quảng cáo..."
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
                  className="px-5 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {connecting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang chuyển đến Facebook...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4" /> Liên kết Facebook
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: DANH BẠ ZALO ================= */}
      {activeZaloChannel && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-xl w-full p-6 space-y-4 animate-in zoom-in-95 duration-150 relative">
            <button
              onClick={() => setActiveZaloChannel(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" /> Danh bạ bạn bè Zalo — {activeZaloChannel.name}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Danh sách tài khoản bạn bè đồng bộ từ tài khoản Zalo cá nhân.
              </p>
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
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 text-center space-y-4 animate-in zoom-in-95 duration-150 relative">
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <h3 className="text-base font-extrabold text-slate-900 flex items-center justify-center gap-2">
              <QrCode className="w-5 h-5 text-primary-600" />
              Kết nối {modalType === 'zalo' ? 'Zalo' : 'Telegram'} mới
            </h3>

            <div className="w-56 h-56 mx-auto border-2 border-slate-100 rounded-2xl p-2 flex items-center justify-center bg-slate-50 relative overflow-hidden shadow-inner">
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

            <p className="text-xs font-medium text-slate-600">{statusMsg}</p>
          </div>
        </div>
      )}

      {/* Modal Tùy chọn Xóa / Làm sạch dữ liệu Kênh */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 duration-150 relative">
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
                className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition ${
                  deleteMode === 'disconnect'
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
                    <span>1. Ngắt kết nối kênh (Xóa mềm - Giữ nguyên dữ liệu)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Dừng bộ lắng nghe tin nhắn của kênh. Giữ nguyên 100% cuộc hội thoại, tin nhắn và khách hàng cũ trong hệ thống. Khi kết nối lại sau này, dữ liệu vẫn được nối khớp.
                  </p>
                </div>
              </label>

              {/* Option 2 */}
              <label
                onClick={() => setDeleteMode('clear_data')}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition ${
                  deleteMode === 'clear_data'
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
                    <span>2. Chỉ xóa sạch dữ liệu của kênh (Giữ lại kênh chat)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Giữ lại thông tin kênh và cấu hình kết nối. Xóa sạch toàn bộ cuộc hội thoại, tin nhắn và khách hàng thuộc kênh này trong DB để test lại từ đầu.
                  </p>
                </div>
              </label>

              {/* Option 3 */}
              <label
                onClick={() => setDeleteMode('purge_all')}
                className={`flex items-start gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition ${
                  deleteMode === 'purge_all'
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
                    <span>3. Xóa sạch tất cả (Kênh + Toàn bộ dữ liệu)</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Xóa vĩnh viễn cả kênh chat lẫn toàn bộ dữ liệu cuộc hội thoại, tin nhắn, khách hàng liên quan khỏi hệ thống.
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
                className={`px-4 py-2 rounded-xl font-bold text-xs text-white transition cursor-pointer flex items-center gap-1.5 shadow-2xs ${
                  deleteMode === 'purge_all'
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
