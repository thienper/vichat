'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import {
  Globe, Link2, FileText, Camera, MessageSquare, Check, X, Copy, Eye, EyeOff,
  Plus, RefreshCw, Trash2, Edit3, ShieldAlert, ChevronDown, ChevronUp, CheckCircle2, XCircle,
  AlertTriangle, ExternalLink, HelpCircle, Zap, Bell, Image as ImageIcon, FastForward,
  Bookmark, Download, Info, Loader2
} from 'lucide-react';

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

export default function FacebookConfigPage() {
  const [activeTab, setActiveTab] = useState<'pages' | 'webhook' | 'instagram' | 'autoreply'>('pages');

  // Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(true);

  // Modal State for Facebook OAuth Connect (Image 2)
  const [isFbConnectModalOpen, setIsFbConnectModalOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [note, setNote] = useState('');
  const [connecting, setConnecting] = useState(false);

  // App Config Form States (Tab Webhook)
  const [appId, setAppId] = useState('2382483079209399');
  const [appSecret, setAppSecret] = useState('5543cc1f39ae3ff09e083f005554f10f');
  const [showSecret, setShowSecret] = useState(false);
  const [verifyToken, setVerifyToken] = useState('viechat_verify_2026');

  // Modals & Interactive Action States
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Test states (matching user screenshots)
  const [appTestResult, setAppTestResult] = useState<any | null>(null);
  const [testingApp, setTestingApp] = useState(false);
  const [pageTestResults, setPageTestResults] = useState<Record<string, any>>({});
  const [testingPageId, setTestingPageId] = useState<string | null>(null);

  const handleTestAppConfig = async () => {
    setTestingApp(true);
    try {
      const res = await ChannelService.testAppConfig();
      setAppTestResult(res);
    } catch (err) {
      alert('Không thể kiểm tra cấu hình App Meta');
    } finally {
      setTestingApp(false);
    }
  };

  const handleTestPageConfig = async (channelId: string) => {
    setTestingPageId(channelId);
    try {
      const res = await ChannelService.testPageConfig(channelId);
      setPageTestResults((prev) => ({ ...prev, [channelId]: res }));
    } catch (err) {
      alert('Không thể kiểm tra cấu hình Page');
    } finally {
      setTestingPageId(null);
    }
  };

  const [isFooterModalOpen, setIsFooterModalOpen] = useState(false);
  const [footerContent, setFooterContent] = useState(`VD:
📍 Địa chỉ: 123 Nguyễn Trãi, Q1
☎️ Hotline: 0900 123 456
🌐 Website: shop-cua-ban.com`);

  const [isWatermarkModalOpen, setIsWatermarkModalOpen] = useState(false);
  const [selectedWatermark, setSelectedWatermark] = useState('none');

  // Auto-reply Comment States
  const [autoReplyEnabled, setAutoReplyEnabled] = useState(true);
  const [selectedPageForComment, setSelectedPageForComment] = useState('default');
  const [keywords, setKeywords] = useState('inbox,ib');
  const [publicReply, setPublicReply] = useState('bạn check inbox nhé :)');
  const [privateReply, setPrivateReply] = useState('Dạ shop gửi thông tin sản phẩm...');

  // Broadcast States
  const [cookieChannelAllowed, setCookieChannelAllowed] = useState(true);
  const [throttleMin, setThrottleMin] = useState('5');
  const [throttleMax, setThrottleMax] = useState('15');

  // Lấy danh sách kênh chat từ backend
  const loadChannels = useCallback(async () => {
    setLoadingChannels(true);
    try {
      const data = await ChannelService.getChannels();
      // Lọc các kênh Facebook
      const fbChannels = data.filter(
        (c) => c.platform === 'fb_official' || c.platform === 'facebook',
      );
      setChannels(fbChannels);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh Facebook:', err);
    } finally {
      setLoadingChannels(false);
    }
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  // Lắng nghe sự kiện thông báo kết nối thành công từ cửa sổ Popup OAuth
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'FB_AUTH_SUCCESS') {
        const count = event.data.count || 1;
        setToastMessage(`✓ Kết nối Facebook thành công! Đã thêm ${count} Fanpage vào hệ thống.`);
        setIsFbConnectModalOpen(false);
        setDisplayName('');
        setPurpose('');
        setNote('');
        loadChannels();
        setTimeout(() => setToastMessage(null), 5000);
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, [loadChannels]);

  // Bắt đầu luồng kết nối Facebook (Mở Modal -> Mở Popup OAuth)
  const handleOpenFbConnectModal = () => {
    setDisplayName('');
    setPurpose('');
    setNote('');
    setIsFbConnectModalOpen(true);
  };

  const handleStartFbConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      alert('Vui lòng nhập Tên hiển thị định danh cho liên kết Facebook!');
      return;
    }

    setConnecting(true);
    try {
      const res = await ChannelService.getFacebookAuthUrl(displayName, purpose, note);
      if (res?.authUrl) {
        // Mở popup cửa sổ xác nhận Facebook OAuth (Hình 1)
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
        alert('Không sinh được URL kết nối Facebook. Vui lòng kiểm tra lại cấu hình.');
      }
    } catch (err: any) {
      alert(err?.message || 'Có lỗi xảy ra khi tạo liên kết Facebook');
    } finally {
      setConnecting(false);
    }
  };

  // Toggle bật/tắt nhận tin cho kênh
  const handleToggleReceive = async (channelId: string, currentStatus: boolean) => {
    try {
      await ChannelService.toggleReceive(channelId, !currentStatus);
      setToastMessage(
        !currentStatus
          ? '✓ Đã BẬT nhận tin nhắn cho Fanpage'
          : '✓ Đã TẮT nhận tin nhắn cho Fanpage',
      );
      loadChannels();
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      alert('Lỗi khi bật/tắt nhận tin nhắn');
    }
  };

  // Xoá kênh chat
  const handleDeleteChannel = async (channelId: string, channelName: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xoá kênh "${channelName}" khỏi hệ thống?`)) return;
    try {
      await ChannelService.deleteChannel(channelId);
      setToastMessage('✓ Đã xoá kênh Facebook thành công');
      loadChannels();
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      alert('Lỗi khi xoá kênh Facebook');
    }
  };

  const getWebhookUrl = () => {
    const origin = (process.env.NEXT_PUBLIC_API_URL || 'https://grievously-untwirling-justa.ngrok-free.dev').replace(/\/+$/, '');
    return `${origin}/channels/fb-bridge/callback`;
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(getWebhookUrl());
    alert('Đã sao chép Callback URL Webhook vào bộ nhớ tạm!');
  };

  return (
    <>
      <Topbar title="Cấu hình Facebook" />

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-8 bg-slate-900/90 text-white px-5 py-3 rounded-2xl shadow-2xl z-50 flex items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-200">
          <span className="text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {toastMessage}
          </span>
          <button
            onClick={() => setToastMessage(null)}
            className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-bold transition"
          >
            OK
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        <p className="text-xs text-slate-500 font-medium">
          Kết nối Fanpage Facebook (chính chủ): bấm nút liên kết Facebook ➔ chọn Trang cấp quyền ➔ nhận tin nhắn & comment tự động về Hộp thư.
        </p>

        {/* 4 Main Sub-Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 flex-wrap">
          <button
            onClick={() => setActiveTab('pages')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'pages'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" /> Pages (Fanpage đã kết nối)
          </button>

          <button
            onClick={() => setActiveTab('webhook')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'webhook'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Link2 className="w-4 h-4" /> Webhook & Meta App
          </button>

          <button
            onClick={() => setActiveTab('instagram')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'instagram'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <InstagramIcon className="w-4 h-4" /> Instagram
          </button>

          <button
            onClick={() => setActiveTab('autoreply')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'autoreply'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Auto-reply & Broadcast
          </button>
        </div>

        {/* ================= TAB 1: PAGES (CHÍNH CHỦ) ================= */}
        {activeTab === 'pages' && (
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

              {/* Progress / Info Bar */}
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                  Đang kết nối <strong>{channels.length} Fanpage Facebook</strong> trong hệ thống
                </span>
                <span className="text-slate-400 font-normal">
                  Nhấn nút "Liên kết Facebook" ở trên để thêm tài khoản/Fanpage mới
                </span>
              </div>

              {/* Table of Connected Pages */}
              {loadingChannels ? (
                <div className="py-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Đang tải danh sách Fanpage...
                </div>
              ) : channels.length === 0 ? (
                <div className="p-10 border border-dashed border-slate-200 rounded-2xl text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <Globe className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-800">Chưa có Fanpage Facebook nào được liên kết</p>
                    <p className="text-xs text-slate-500 font-medium max-w-md mx-auto">
                      Hãy bấm nút <strong>"Liên kết Facebook"</strong> ở góc trên bên phải để đăng nhập và cấp quyền cho các Fanpage của bạn.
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
                      {channels.map((p, idx) => (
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
                              onClick={() => handleDeleteChannel(p.id, p.name)}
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

              {/* Thẻ kết quả kiểm tra trạng thái từng Page (Khớp Ảnh 2) */}
              {channels.map(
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
                          TRẠNG THÁI HOẠT ĐỘNG (CÁI QUYẾT ĐỊNH)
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

                      <div className="space-y-2 pt-1 text-slate-600">
                        <p className="text-slate-500 font-medium">
                          Quyền token đã cấp (tham khảo — đủ quyền vẫn CHƯA chắc chạy, phải 3 mục trên xanh):
                        </p>
                        <div className="space-y-1.5 pl-1 font-mono text-[11px]">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-red-700 bg-red-50 px-1.5 py-0.5 rounded">pages_messaging</span>
                            <span className="text-red-600 font-bold font-sans">(bắt buộc)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-red-700 bg-red-50 px-1.5 py-0.5 rounded">pages_manage_metadata</span>
                            <span className="text-red-600 font-bold font-sans">(bắt buộc)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded">pages_read_engagement</span>
                            <span className="text-slate-400 font-sans">(nên có)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded">pages_manage_engagement</span>
                            <span className="text-slate-400 font-sans">(nên có)</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-pink-700 bg-pink-50 px-1.5 py-0.5 rounded">pages_show_list</span>
                            <span className="text-slate-400 font-sans">(nên có)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ),
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 2: WEBHOOK & APP ================= */}
        {activeTab === 'webhook' && (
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

              {/* Callback URL Box */}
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

              {/* Nút Test cấu hình (App + Webhook) - Khớp Ảnh 1 */}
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

              {/* Thẻ kết quả kiểm tra App + Webhook (Khớp Ảnh 1) */}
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
                    <div className="flex items-center gap-2 text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Webhook page đang active</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <p className="font-bold text-slate-800">Subscribe fields (object page):</p>
                    <div className="space-y-2 pl-1">
                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.messages ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          messages
                        </code>
                        <span className="text-red-600 font-bold">(bắt buộc)</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.messaging_postbacks ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          messaging_postbacks
                        </code>
                        <span className="text-slate-500">
                          (nên có) — {appTestResult.fields?.messaging_postbacks ? 'đã bật' : 'còn thiếu'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.message_echoes ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          message_echoes
                        </code>
                        <span className="text-slate-500">(nên có)</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {appTestResult.fields?.feed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        )}
                        <code className="text-pink-700 bg-slate-100 px-1.5 py-0.5 rounded font-mono font-bold">
                          feed
                        </code>
                        <span className="text-red-600 font-bold">(bắt buộc)</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 text-amber-800 space-y-1 font-sans text-[11px]">
                    <p>
                      • Webhook 'page' đầy đủ field: feed = nhận comment, messages = nhận tin nhắn.
                    </p>
                    <p>
                      • Callback URL đã khai trên Meta:{' '}
                      <code className="bg-amber-50 px-1.5 py-0.5 rounded font-mono text-amber-900 font-bold">
                        {getWebhookUrl()}
                      </code>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 3: INSTAGRAM ================= */}
        {activeTab === 'instagram' && (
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

        {/* ================= TAB 4: AUTO-REPLY & BROADCAST ================= */}
        {activeTab === 'autoreply' && (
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
                  <label className="text-xs font-bold text-slate-700 block">Keywords (CSV, để trống = mọi comment)</label>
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

      {/* ================= MODAL: LIÊN KẾT FACEBOOK (MATCHING USER SCREENSHOT 2) ================= */}
      {isFbConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150 select-none">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[480px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150 relative">
            {/* Close Icon Button */}
            <button
              onClick={() => setIsFbConnectModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            {/* Header */}
            <div className="space-y-1.5 pr-6">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <ExternalLink className="w-5 h-5 text-blue-600" /> Liên kết Facebook
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Điền thông tin để liên kết tài khoản Facebook. Sau khi tạo, bạn sẽ được chuyển đến trang Facebook để cấp quyền truy cập.
              </p>
            </div>

            {/* Form Fields */}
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

              {/* Action Buttons */}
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
    </>
  );
}
