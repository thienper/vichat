'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
  QrCode,
  ShieldCheck,
  Power,
  UserCheck,
  Phone,
  Users,
} from 'lucide-react';
import {
  ChannelService,
  ChannelItem,
  QrStatusType,
  InitQrResponse,
  ZaloFriend,
} from '@/services/channel.service';

const platformInfo: Record<string, { bg: string; text: string; label: string; color: string }> = {
  zalo: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Zalo', color: 'bg-emerald-500' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook', color: 'bg-indigo-500' },
  telegram: { bg: 'bg-sky-100', text: 'text-sky-700', label: 'Telegram', color: 'bg-sky-500' },
};

export default function ChannelsPage() {
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);

  // QR Modal State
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

  /**
   * Bắt đầu phiên đăng nhập QR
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
   * Polling trạng thái QR code mỗi 2 giây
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
          loadChannels();
          setTimeout(() => {
            handleCloseModal();
          }, 1800);
        }
      } catch (err) {
        console.error('Lỗi khi kiểm tra trạng thái QR:', err);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [modalType, sessionId, qrStatus, loadChannels]);

  /**
   * Bật/Tắt cấu hình nhận tin nhắn
   */
  const handleToggleReceive = async (channel: ChannelItem) => {
    try {
      const updated = await ChannelService.toggleReceive(channel.id, !channel.receiveMessages);
      setChannels((prev) => prev.map((c) => (c.id === channel.id ? updated : c)));
      if (updated.receiveMessages) {
        toast.success(`Đã MỞ nhận tin nhắn cho tài khoản ${channel.name}`);
      } else {
        toast.error(`Đã TẮT nhận tin nhắn cho tài khoản ${channel.name}`, { icon: '⏹️' });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi cấu hình nhận tin');
    }
  };

  /**
   * Bật/Tắt cấu hình nhận tin nhắn nhóm
   */
  const handleToggleReceiveGroup = async (channel: ChannelItem) => {
    try {
      const updated = await ChannelService.toggleReceiveGroup(channel.id, !channel.receiveGroupMessages);
      setChannels((prev) => prev.map((c) => (c.id === channel.id ? updated : c)));
      if (updated.receiveGroupMessages) {
        toast.success(`Đã MỞ nhận tin nhắn nhóm cho ${channel.name}`);
      } else {
        toast.error(`Đã TẮT nhận tin nhắn nhóm cho ${channel.name}`, { icon: '👥' });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi cấu hình nhận tin nhóm');
    }
  };

  /**
   * Kiểm tra phiên đăng nhập thực tế
   */
  const handleCheckStatus = async (channelId: string) => {
    setCheckingId(channelId);
    const toastId = toast.loading('Đang kiểm tra phiên đăng nhập...');
    try {
      const updated = await ChannelService.checkChannelStatus(channelId);
      setChannels((prev) => prev.map((c) => (c.id === channelId ? updated : c)));
      if (!updated.isConnected) {
        toast.error('Cảnh báo: Tài khoản này đã bị hết session hoặc bị đăng xuất!', { id: toastId });
      } else {
        toast.success('Phiên đăng nhập đang hoạt động bình thường!', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kiểm tra trạng thái phiên', { id: toastId });
    } finally {
      setCheckingId(null);
    }
  };

  /**
   * Xóa kênh chat với Popup Xác nhận ConfirmModal
   */
  const handleDeleteChannel = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDeleteChannel = async () => {
    if (!deleteTarget) return;
    try {
      await ChannelService.deleteChannel(deleteTarget.id);
      setChannels((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success(`Đã xóa tài khoản "${deleteTarget.name}" khỏi hệ thống`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa kênh chat');
    } finally {
      setDeleteTarget(null);
    }
  };

  /**
   * Bật/tắt AI tự động
   */
  const handleToggleAi = async (channel: ChannelItem) => {
    try {
      const updated = await ChannelService.toggleAi(channel.id, !channel.aiEnabled);
      setChannels((prev) => prev.map((c) => (c.id === channel.id ? updated : c)));
      toast.success(updated.aiEnabled ? `Đã BẬT AI tư vấn cho ${channel.name}` : `Đã TẮT AI tư vấn cho ${channel.name}`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thay đổi trạng thái AI');
    }
  };

  /**
   * Kết nối lại kênh bị disconnected
   */
  const handleReconnectChannel = (channel: ChannelItem) => {
    if (channel.platform === 'zalo') {
      handleOpenQrModal('zalo');
    } else if (channel.platform === 'telegram') {
      handleOpenQrModal('telegram');
    } else if (channel.platform.includes('fb') || channel.platform === 'facebook') {
      window.location.href = '/dashboard/settings/facebook';
    } else {
      handleOpenQrModal('zalo');
    }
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

  const filteredFriends = zaloFriends.filter((f) => {
    const q = friendSearch.toLowerCase().trim();
    return !q || f.displayName.toLowerCase().includes(q) || (f.phone && f.phone.includes(q)) || f.userId.includes(q);
  });

  return (
    <>
      <Topbar title="Tài khoản kênh (Zalo · Facebook · Telegram)" />
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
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
                className="w-[280px] pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition"
              />
            </div>
            <div className="flex gap-2">
              {filters.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActiveFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium cursor-pointer transition border ${
                    activeFilter === f.id
                      ? 'bg-primary-500 text-white border-primary-500'
                      : 'bg-white text-slate-500 border-slate-200 hover:border-primary-300 hover:text-primary-500'
                  }`}
                >
                  {f.label} <span className="font-bold ml-1">{f.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => handleOpenQrModal('zalo')}
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Liên kết Zalo mới
            </button>
            <button
              onClick={() => handleOpenQrModal('telegram')}
              className="px-4 py-2 rounded-lg bg-sky-500 text-white text-sm font-medium hover:bg-sky-600 transition cursor-pointer flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" /> Liên kết Telegram
            </button>
          </div>
        </div>

        {/* Table list */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  {['#', 'Tài khoản', 'UID', 'Phiên Đăng nhập', 'Nhận tin nhắn', 'Nhận tin nhóm', 'AI tự động', 'Hệ thống đơn', 'Owner', 'Thao tác'].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap"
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
                    <td colSpan={10} className="text-center py-8 text-slate-400">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                        <span>Đang tải danh sách tài khoản...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredChannels.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-10 text-slate-400">
                      <div className="flex flex-col items-center gap-2">
                        <QrCode className="w-10 h-10 text-slate-300 stroke-[1.5]" />
                        <p className="font-medium text-slate-600">Chưa có tài khoản nào được kết nối</p>
                        <p className="text-xs text-slate-400">Bấm "Liên kết Zalo mới" hoặc "Liên kết Telegram" để quét QR đăng nhập thật.</p>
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
                        <td className="px-4 py-3.5 text-sm text-slate-400">{idx + 1}</td>
                        {/* Tài khoản */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            {ch.avatarUrl ? (
                              <img
                                src={ch.avatarUrl}
                                alt={ch.name}
                                className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 shadow-xs"
                              />
                            ) : (
                              <div
                                className={`w-9 h-9 rounded-full ${pf.color} flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-sm`}
                              >
                                {avatarLetter}
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm text-slate-800">{ch.name}</span>
                                <span className={`${pf.bg} ${pf.text} text-[10px] font-bold px-1.5 py-0.5 rounded`}>
                                  {pf.label}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        {/* UID */}
                        <td className="px-4 py-3.5 text-sm text-slate-600 font-mono">{ch.uid}</td>

                        {/* 1. Trạng thái Session */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {ch.isConnected ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200/60">
                                <Wifi className="w-3 h-3 text-emerald-600" /> connected
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-[11px] font-semibold border border-red-200/60">
                                <WifiOff className="w-3 h-3 text-red-500" /> disconnected
                              </span>
                            )}
                            <button
                              onClick={() => handleCheckStatus(ch.id)}
                              disabled={checkingId === ch.id}
                              className="w-7 h-7 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                              title="Kiểm tra phiên đăng nhập thực tế với Zalo/Telegram"
                            >
                              <RefreshCw className={`w-3 h-3 ${checkingId === ch.id ? 'animate-spin text-primary-500' : ''}`} />
                            </button>
                          </div>
                        </td>

                        {/* 2. Toggle Switch Mở / Tắt Nhận Tin nhắn */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div
                              onClick={() => handleToggleReceive(ch)}
                              className={`relative w-9 h-5 rounded-full cursor-pointer transition-colors ${
                                ch.receiveMessages ? 'bg-primary-500' : 'bg-slate-200'
                              }`}
                              title={ch.receiveMessages ? 'Bấm để Tắt nhận tin từ tài khoản này' : 'Bấm để Mở nhận tin từ tài khoản này'}
                            >
                              <div
                                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                  ch.receiveMessages ? 'translate-x-4' : ''
                                }`}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-600">
                              {ch.receiveMessages ? 'Bật' : 'Tắt'}
                            </span>
                          </div>
                        </td>

                        {/* 3. Toggle Switch Mở / Tắt Nhận Tin nhắn Nhóm */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div
                              onClick={() => handleToggleReceiveGroup(ch)}
                              className={`relative w-9 h-5 rounded-full cursor-pointer transition-colors ${
                                ch.receiveGroupMessages !== false ? 'bg-primary-500' : 'bg-slate-200'
                              }`}
                              title={ch.receiveGroupMessages !== false ? 'Bấm để Tắt nhận tin nhóm từ tài khoản này' : 'Bấm để Mở nhận tin nhóm cho tài khoản này'}
                            >
                              <div
                                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                  ch.receiveGroupMessages !== false ? 'translate-x-4' : ''
                                }`}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-600">
                              {ch.receiveGroupMessages !== false ? 'Bật' : 'Tắt'}
                            </span>
                          </div>
                        </td>

                        {/* AI tự động */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <div
                              onClick={() => handleToggleAi(ch)}
                              className={`relative w-9 h-5 rounded-full cursor-pointer transition-colors ${
                                ch.aiEnabled ? 'bg-primary-500' : 'bg-slate-200'
                              }`}
                            >
                              <div
                                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                                  ch.aiEnabled ? 'translate-x-4' : ''
                                }`}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-500">
                              {ch.aiEnabled ? ch.aiLevel || 'L1' : 'Tắt'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-slate-400 text-sm">—</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-slate-700">Chủ shop PRO</span>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 text-[10px] font-bold w-fit mt-0.5">
                              ADMIN
                            </span>
                          </div>
                        </td>
                        {/* Thao tác */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            {!ch.isConnected && (
                              <button
                                onClick={() => handleReconnectChannel(ch)}
                                className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-bold hover:bg-amber-100 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                                title="Kết nối lại và quét mã QR"
                              >
                                <QrCode className="w-3.5 h-3.5 text-amber-600" /> Kết nối lại
                              </button>
                            )}
                            {ch.platform === 'zalo' && (
                              <button
                                onClick={() => handleOpenZaloFriends(ch)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-blue-600 hover:bg-blue-50 transition cursor-pointer border border-slate-200/80 hover:border-blue-300"
                                title="Xem Danh bạ bạn bè Zalo"
                              >
                                <ClipboardList className="w-4 h-4" />
                              </button>
                            )}
                            {ch.platform === 'telegram' && (
                              <button
                                onClick={() => handleTestTelegram(ch)}
                                disabled={testingId === ch.id}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-100 hover:border-sky-300 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                                title="Kiểm tra kết nối Telegram"
                              >
                                <FlaskConical className={`w-3.5 h-3.5 text-sky-500 ${testingId === ch.id ? 'animate-spin' : ''}`} /> Test
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteChannel(ch.id, ch.name)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 transition cursor-pointer"
                              title="Xóa tài khoản"
                            >
                              <Trash2 className="w-4 h-4" />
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

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Xác nhận xóa tài khoản"
        description={`Bạn có chắc chắn muốn xóa tài khoản "${deleteTarget?.name}" khỏi hệ thống? Thao tác này không thể hoàn tác.`}
        confirmText="Xóa tài khoản"
        cancelText="Hủy bỏ"
        variant="danger"
        onConfirm={confirmDeleteChannel}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* QR Login Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-100">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-lg ${
                    modalType === 'zalo' ? 'bg-emerald-500' : 'bg-sky-500'
                  } flex items-center justify-center text-white font-bold text-sm shadow-sm`}
                >
                  {modalType === 'zalo' ? 'Z' : 'T'}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Kết nối tài khoản {modalType === 'zalo' ? 'Zalo' : 'Telegram'}
                  </h3>
                  <p className="text-xs text-slate-500">Quét mã QR thật bằng ứng dụng trên điện thoại</p>
                </div>
              </div>
              <button
                onClick={handleCloseModal}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 flex flex-col items-center text-center space-y-4">
              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {qrStatus === 'initializing' && (
                  <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-600 text-xs font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang khởi tạo mã...
                  </span>
                )}
                {qrStatus === 'waiting_scan' && (
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Đang chờ quét mã QR
                  </span>
                )}
                {qrStatus === 'scanned' && (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã quét! Vui lòng bấm Xác nhận trên máy
                  </span>
                )}
                {qrStatus === 'connecting' && (
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang hoàn tất kết nối...
                  </span>
                )}
                {qrStatus === 'connected' && (
                  <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Kết nối thành công!
                  </span>
                )}
                {(qrStatus === 'expired' || qrStatus === 'declined' || qrStatus === 'failed') && (
                  <span className="px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> {qrStatus === 'expired' ? 'Mã QR đã hết hạn' : 'Kết nối thất bại'}
                  </span>
                )}
              </div>

              {/* QR Image Container */}
              <div className="relative w-64 h-64 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center p-3 bg-slate-50/50">
                {isInitializing || (qrStatus === 'initializing' && !qrCode) ? (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                    <span className="text-xs font-medium">Đang tạo mã QR...</span>
                  </div>
                ) : qrCode ? (
                  <div className="relative w-full h-full flex items-center justify-center">
                    <img
                      src={qrCode}
                      alt="QR Login"
                      className={`w-full h-full object-contain rounded-xl transition-all duration-300 ${
                        qrStatus === 'expired' || qrStatus === 'failed' ? 'opacity-20 blur-xs' : 'opacity-100'
                      }`}
                    />
                    {qrStatus === 'scanned' && (
                      <div className="absolute inset-0 bg-white/80 backdrop-blur-2xs rounded-xl flex flex-col items-center justify-center p-4">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500 animate-bounce mb-2" />
                        <p className="font-bold text-slate-800 text-sm">Đã nhận diện QR!</p>
                        <p className="text-xs text-slate-500 mt-1">Vui lòng nhấn nút "Đăng nhập" hoặc "Cho phép" trên ứng dụng điện thoại của bạn.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <AlertCircle className="w-8 h-8 text-amber-500" />
                    <span className="text-xs font-medium">Không thể hiển thị mã QR</span>
                  </div>
                )}
              </div>

              {/* Instructions */}
              <div className="text-left bg-slate-50 rounded-xl p-3.5 border border-slate-100 text-xs text-slate-600 space-y-1.5 w-full">
                <p className="font-bold text-slate-800">Hướng dẫn đăng nhập:</p>
                {modalType === 'zalo' ? (
                  <ol className="list-decimal list-inside space-y-1 text-slate-600">
                    <li>Mở ứng dụng <b>Zalo</b> trên điện thoại.</li>
                    <li>Bấm vào biểu tượng <b>Quét mã QR</b> góc trên bên phải.</li>
                    <li>Quét mã QR trên màn hình này và chọn <b>Đăng nhập</b>.</li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1 text-slate-600">
                    <li>Mở ứng dụng <b>Telegram</b> trên điện thoại.</li>
                    <li>Vào <b>Settings</b> &rarr; <b>Devices</b> &rarr; <b>Link Desktop Device</b>.</li>
                    <li>Quét mã QR trên màn hình này để xác nhận thiết bị.</li>
                  </ol>
                )}
              </div>

              {/* Retry button if expired or failed */}
              {(qrStatus === 'expired' || qrStatus === 'failed' || qrStatus === 'declined') && (
                <button
                  onClick={() => handleOpenQrModal(modalType)}
                  className="w-full py-2.5 rounded-xl bg-primary-500 text-white text-sm font-semibold hover:bg-primary-600 transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <RefreshCw className="w-4 h-4" /> Tạo mã QR mới
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Danh bạ Zalo */}
      {activeZaloChannel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-100">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white font-bold text-sm shadow-sm">
                  Z
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base">
                    Danh bạ Zalo — {activeZaloChannel.name}
                  </h3>
                  <p className="text-xs text-slate-500">Danh sách bạn bè trên tài khoản Zalo đã kết nối</p>
                </div>
              </div>
              <button
                onClick={() => setActiveZaloChannel(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-200/60 text-slate-400 hover:text-slate-600 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/30">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm bạn bè theo tên, SĐT hoặc UID..."
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition bg-white"
                />
              </div>
            </div>

            {/* Friends List */}
            <div className="max-h-96 overflow-y-auto p-4 space-y-2">
              {loadingFriends ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                  <span className="text-xs font-medium">Đang tải danh bạ từ Zalo...</span>
                </div>
              ) : filteredFriends.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-1 stroke-[1.5]" />
                  <p className="text-sm font-medium text-slate-600">Không tìm thấy bạn bè nào</p>
                </div>
              ) : (
                filteredFriends.map((friend) => (
                  <div
                    key={friend.userId}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition"
                  >
                    <div className="flex items-center gap-3">
                      {friend.avatar ? (
                        <img
                          src={friend.avatar}
                          alt={friend.displayName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center text-sm shrink-0">
                          {friend.displayName ? friend.displayName.charAt(0).toUpperCase() : 'Z'}
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-sm text-slate-800">{friend.displayName}</p>
                        <p className="text-xs text-slate-400 font-mono">ID: {friend.userId}</p>
                      </div>
                    </div>
                    {friend.phone && (
                      <span className="text-xs text-slate-500 flex items-center gap-1 font-medium bg-slate-100 px-2.5 py-1 rounded-md">
                        <Phone className="w-3 h-3 text-slate-400" /> {friend.phone}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Tổng số: <b>{filteredFriends.length}</b> bạn bè</span>
              <button
                onClick={() => setActiveZaloChannel(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
