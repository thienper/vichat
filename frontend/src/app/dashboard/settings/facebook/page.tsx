'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { FacebookConfigService, MetaAppConfig, ConnectedPage, AutoReplyConfig } from '@/services/facebook-config.service';
import {
  Globe, Link2, FileText, Camera, MessageSquare, Check, X, Copy, Eye, EyeOff,
  Plus, RefreshCw, Trash2, Edit3, ShieldAlert, ChevronDown, ChevronUp, CheckCircle2,
  AlertTriangle, ExternalLink, HelpCircle, Zap, Bell, Image as ImageIcon, FastForward,
  Bookmark, Download, Info,
} from 'lucide-react';

const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

export default function FacebookConfigPage() {
  const [activeTab, setActiveTab] = useState<'webhook' | 'pages' | 'instagram' | 'autoreply'>('webhook');

  // Data States
  const [appConfig, setAppConfig] = useState<MetaAppConfig | null>(null);
  const [pages, setPages] = useState<ConnectedPage[]>([]);
  const [autoReply, setAutoReply] = useState<AutoReplyConfig | null>(null);
  const [loading, setLoading] = useState(true);

  // App Config Form States
  const [appId, setAppId] = useState('1689783155471895');
  const [appSecret, setAppSecret] = useState('••••••••••••••••••••••••••••••••');
  const [showSecret, setShowSecret] = useState(false);
  const [verifyToken, setVerifyToken] = useState('zenbox_verify_2026');

  // Modals & Interactive Action States for Pages Table (Images 1, 2, 3, 4, 5)
  const [isUpdateTokenModalOpen, setIsUpdateTokenModalOpen] = useState(false);
  const [modalPageId, setModalPageId] = useState('1251875854666747');
  const [modalPageToken, setModalPageToken] = useState('jw1JeD8KFpQZbN68q25L2Am33ekiefiJX6YUNSZCCLVSL8OyhFPtecJXvfR...');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showAppTestCard, setShowAppTestCard] = useState(false);
  const [showTestStatusCard, setShowTestStatusCard] = useState(false);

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
  const [publicReply, setPublicReply] = useState('bạn check ibbox nhé :)');
  const [privateReply, setPrivateReply] = useState('Dạ shop gửi thông tin sản phẩm...');

  // Broadcast States
  const [cookieChannelAllowed, setCookieChannelAllowed] = useState(true);
  const [throttleMin, setThrottleMin] = useState('5');
  const [throttleMax, setThrottleMax] = useState('15');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const app = await FacebookConfigService.getAppConfig();
        const pgs = await FacebookConfigService.getConnectedPages();
        const ar = await FacebookConfigService.getAutoReplyConfig();
        setAppConfig(app);
        setPages(pgs);
        setAutoReply(ar);
      } catch (err) {
        console.error('Failed to load facebook config', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Action Button Handlers (100% Matching User Screenshots)
  const handleOpenUpdateToken = (pageId: string) => {
    setModalPageId(pageId);
    setIsUpdateTokenModalOpen(true);
  };

  const handleTriggerSubscribeToast = () => {
    setToastMessage('✓ Đã đăng ký Page nhận tin. Nhấn thử vào Page ➔ kiểm tra Hộp thư.');
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleToggleTestCard = () => {
    setShowTestStatusCard((prev) => !prev);
  };

  const handleOpenFooterModal = () => {
    setIsFooterModalOpen(true);
  };

  const handleOpenWatermarkModal = () => {
    setIsWatermarkModalOpen(true);
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText('https://zenbox.vn/fb-hook/webhook');
    alert('Đã sao chép Callback URL vào bộ nhớ tạm!');
  };

  const handleTestConfig = () => {
    alert('Đang gửi test ping tới Webhook Meta...');
  };

  const handleSaveAppConfig = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Đã lưu cấu hình Meta App thành công!');
  };

  return (
    <>
      <Topbar title="Cấu hình Facebook" />

      {/* Floating Toast Message (Image 2) */}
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
          Kết nối Fanpage (chính chủ): khai báo App Meta + thêm Page, cấu hình webhook + auto-reply comment + broadcast.
        </p>

        {/* 4 Main Sub-Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 flex-wrap">
          <button
            onClick={() => setActiveTab('webhook')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'webhook'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Link2 className="w-4 h-4" /> Webhook & App
          </button>

          <button
            onClick={() => setActiveTab('pages')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'pages'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" /> Pages (chính chủ)
          </button>

          <button
            onClick={() => setActiveTab('instagram')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'instagram'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <InstagramIcon className="w-4 h-4" /> Instagram
          </button>

          <button
            onClick={() => setActiveTab('autoreply')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'autoreply'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Auto-reply & Broadcast
          </button>
        </div>

        {/* ================= TAB 1: WEBHOOK & APP (IMAGE 1) ================= */}
        {activeTab === 'webhook' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-primary-500" /> Cấu hình App Meta <span className="text-slate-400 font-normal">(RIÊNG từng tổ chức)</span>
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Đã cấu hình
                </span>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                "Đường ống" để Facebook đẩy tin nhắn/comment về hệ thống. Khai báo Callback URL dưới đây lên Meta (App ➔ Messenger/Webhooks). Mỗi tổ chức nhập Meta App RIÊNG của mình (App ID/Secret/Verify Token) — chưa nhập thì dùng app chung của nền tảng nếu có. Callback URL dùng chung 1 đường; hệ thống tự nhận dùng app theo Page.
              </p>

              {/* Callback URL Box */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 font-mono text-xs text-slate-700">
                <span className="truncate">https://zenbox.vn/fb-hook/webhook</span>
                <button
                  onClick={handleCopyWebhook}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold text-xs hover:bg-slate-100 cursor-pointer shrink-0 flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
              </div>

              {/* Test Button */}
              <button
                onClick={() => setShowAppTestCard(!showAppTestCard)}
                className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Zap className="w-4 h-4" /> Test cấu hình (App + webhook)
              </button>

              {/* App + Webhook Test Result Card (Matching User Screenshot 100%) */}
              {showAppTestCard && (
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-3.5 animate-in fade-in duration-150 text-xs font-medium text-slate-700 leading-relaxed">
                  <div className="flex items-center gap-2 font-bold text-emerald-700 text-sm">
                    <Check className="w-4.5 h-4.5 text-emerald-600 shrink-0 stroke-[3]" />
                    <span>App + webhook sẵn sàng</span>
                  </div>

                  <div className="space-y-2 pl-0.5 text-xs">
                    <div className="flex items-center gap-2 font-bold text-emerald-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                      <span>App ID + App Secret hợp lệ</span>
                    </div>

                    <div className="flex items-center gap-2 font-bold text-emerald-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                      <span>Đã đăng ký webhook object 'page' trên Meta</span>
                    </div>

                    <div className="flex items-center gap-2 font-bold text-emerald-700">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                      <span>Webhook page đang active</span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-2">
                    <div className="font-bold text-slate-800">
                      Subscribe fields (object page):
                    </div>

                    <div className="space-y-1.5 pl-1 text-xs">
                      <div className="flex items-center gap-2 font-bold text-emerald-700">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-mono text-[11px]">messages</span>
                        <span className="text-rose-600 font-bold">(bắt buộc)</span>
                      </div>

                      <div className="flex items-center gap-2 font-semibold text-rose-600">
                        <X className="w-4 h-4 text-rose-500 shrink-0 stroke-[2.5]" />
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-mono text-[11px]">messaging_postbacks</span>
                        <span className="text-slate-500 font-normal">(nên có)</span>
                        <span className="text-rose-600 font-bold">— còn thiếu</span>
                      </div>

                      <div className="flex items-center gap-2 font-bold text-emerald-700">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-mono text-[11px]">message_echoes</span>
                        <span className="text-slate-500 font-normal">(nên có)</span>
                      </div>

                      <div className="flex items-center gap-2 font-bold text-emerald-700">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0 stroke-[2.5]" />
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 font-mono text-[11px]">feed</span>
                        <span className="text-rose-600 font-bold">(bắt buộc)</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1.5 text-[11.5px] text-amber-800 font-medium">
                    <div className="flex items-start gap-1.5">
                      <span className="text-amber-700 font-bold">•</span>
                      <span>Webhook 'page' còn thiếu field: <strong>messaging_postbacks</strong> (feed = nhận comment, messages = nhận tin).</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="text-amber-700 font-bold">•</span>
                      <span>Callback URL đã khai trên Meta: <code className="text-amber-900 bg-amber-100/60 px-1 font-mono">https://zenbox.vn/fb-hook/webhook</code></span>
                    </div>
                  </div>
                </div>
              )}

              {/* Warning Accordion */}
              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs font-bold flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600" /> ▶ ⚠️ Lưu ý webhook (bấm để xem)
                </span>
              </div>

              {/* Inputs Form */}
              <form onSubmit={handleSaveAppConfig} className="space-y-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">App ID *</label>
                  <input
                    type="text"
                    required
                    value={appId}
                    onChange={(e) => setAppId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">App Secret *</label>
                  <div className="relative">
                    <input
                      type={showSecret ? 'text' : 'password'}
                      required
                      value={appSecret}
                      onChange={(e) => setAppSecret(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 outline-none pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecret(!showSecret)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Verify Token * <span className="font-normal text-slate-400">(tự sinh sẵn — khớp y hệt ổ trên Meta)</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={verifyToken}
                    onChange={(e) => setVerifyToken(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 outline-none bg-slate-50/50"
                  />
                  <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                    🔒 Đã có Verify Token (đang khai trên Meta) — không cho tự sinh lại để tránh lệch token. Muốn đổi: sửa trực tiếp ở rồi cập nhật lại trên Meta.
                  </span>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Lưu cấu hình chung
                </button>
              </form>

              {/* Detailed Guide Box */}
              <div className="border border-blue-100 bg-blue-50/30 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-blue-100 pb-3">
                  <h5 className="font-bold text-xs text-primary-700 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4" /> Hướng dẫn đăng ký Webhook trên Meta (để nhận tin nhắn + comment)
                  </h5>
                  <button className="px-3 py-1 rounded-lg bg-primary-500 text-white text-[11px] font-bold hover:bg-primary-600 cursor-pointer flex items-center gap-1">
                    📖 Xem hướng dẫn ĐẦY ĐỦ (có hình minh hoạ từng màn Facebook)
                  </button>
                </div>

                <ol className="list-decimal pl-5 space-y-2 text-xs text-slate-700 leading-relaxed font-medium">
                  <li>
                    <strong>CHƯA CÓ Facebook App?</strong> ➔ phải tạo trước. Vào <span className="text-primary-600 underline">developers.facebook.com/apps</span> ➔ bấm Create App ➔ chọn Business ➔ đặt tên ➔ tạo.
                  </li>
                  <li>
                    Vào developers.facebook.com/apps ➔ chọn App của bạn ➔ menu trái <strong>Webhooks</strong>.
                  </li>
                  <li>Ở ô Choose object ➔ chọn <strong>Page</strong> ➔ bấm Subscribe to this object.</li>
                  <li>Callback URL: dán <code className="text-blue-600 bg-blue-50 px-1 font-bold">https://zenbox.vn/fb-hook/webhook</code></li>
                  <li>Verify Token: dán <code className="text-blue-600 bg-blue-50 px-1 font-bold">zenbox_verify_2026</code></li>
                  <li>Bấm <strong>Verify and Save</strong> ➔ Meta gọi thử về URL; khớp token sẽ báo thành công.</li>
                  <li>Trong Subscription Fields, tick đủ: <code className="text-slate-800 font-bold bg-slate-100 px-1">messages</code>, <code className="text-slate-800 font-bold bg-slate-100 px-1">messaging_postbacks</code>, <code className="text-slate-800 font-bold bg-slate-100 px-1">message_echoes</code>, <code className="text-slate-800 font-bold bg-slate-100 px-1">feed</code>.</li>
                  <li>Quan trọng: vào Messenger ➔ Settings ➔ Webhooks ➔ Add/Edit Page Subscriptions ➔ chọn Fanpage của bạn để <strong>Page subscribe app</strong>.</li>
                  <li><strong>LẤY PAGE TOKEN & Nối trang vào Zenbox</strong> — đây là chỗ thực sự kết nối, thiếu là không chạy.</li>
                  <li>Quay lại đây bấm <strong>Test cấu hình (App + webhook)</strong> để kiểm tra.</li>
                </ol>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold leading-relaxed">
                  ⚠️ Webhook bắt buộc HTTPS public — URL đang dùng: https://zenbox.vn (CK nếu là zenbox.vn; localhost ➔ Meta không gọi về được, Test sẽ báo webhook chưa active).
                </div>
              </div>

              {/* Bottom Accordion */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-between cursor-pointer">
                <span>▶ 🚀 Lần đầu cài đặt? Làm đúng 5 bước theo thứ tự</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: PAGES (CHÍNH CHỦ) (IMAGE 2, 3, 4, 5) ================= */}
        {activeTab === 'pages' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileText className="w-4 h-4 text-primary-500" /> Pages (Fanpage chính chủ)
              </h4>

              {/* Progress Bar */}
              <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    Đang dùng <strong>1 Page Facebook</strong>, gói còn <strong>3/20 kênh</strong> (tạm dùng chung Zalo + Facebook)
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full w-[15%]"></div>
                </div>
              </div>

              {/* Table of Connected Pages (Larger Action Buttons with Lucide Icons!) */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">#</th>
                      <th className="py-2.5 px-4">TÊN PAGE</th>
                      <th className="py-2.5 px-4">PAGE ID</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {pages.map((p, idx) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4 text-slate-400 font-bold">{idx + 1}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-800 flex items-center gap-2">
                          <div className="w-6.5 h-6.5 rounded-full bg-blue-500 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                            T
                          </div>
                          <span>{p.pageName}</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-pink-600">{p.pageId}</td>
                        <td className="py-3.5 px-4 space-x-1.5">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> connected
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium">Token dài hạn</span>
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-primary-600 font-bold text-[10px] inline-flex items-center gap-1">
                            <Bell className="w-3 h-3" /> Đang nhận tin
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right pr-6 space-x-2 flex items-center justify-end flex-wrap gap-y-1.5">
                          {/* BUTTON 1: Cập nhật token (Larger + Lucide Icon) */}
                          <button
                            onClick={() => handleOpenUpdateToken(p.pageId)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer transition shadow-2xs flex items-center gap-1.5"
                          >
                            <RefreshCw className="w-4 h-4 text-slate-500" /> Cập nhật token
                          </button>

                          {/* BUTTON 2: Nhận tin (Larger + Lucide Icon) */}
                          <button
                            onClick={handleTriggerSubscribeToast}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer transition shadow-2xs flex items-center gap-1.5"
                          >
                            <Bell className="w-4 h-4 text-slate-500" /> Nhận tin
                          </button>

                          {/* BUTTON 3: Test (Larger + Lucide Icon) */}
                          <button
                            onClick={handleToggleTestCard}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer transition shadow-2xs flex items-center gap-1.5"
                          >
                            <Zap className="w-4 h-4 text-amber-500" /> Test
                          </button>

                          {/* BUTTON 4: Chân trang (Larger + Lucide Icon) */}
                          <button
                            onClick={handleOpenFooterModal}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer transition shadow-2xs flex items-center gap-1.5"
                          >
                            <FileText className="w-4 h-4 text-slate-500" /> Chân trang
                          </button>

                          {/* BUTTON 5: Watermark (Larger + Lucide Icon) */}
                          <button
                            onClick={handleOpenWatermarkModal}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer transition shadow-2xs flex items-center gap-1.5"
                          >
                            <ImageIcon className="w-4 h-4 text-slate-500" /> Watermark
                          </button>

                          {/* BUTTON 6: Xoá */}
                          <button className="px-3 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 font-bold text-xs hover:bg-red-100 cursor-pointer transition flex items-center gap-1">
                            <Trash2 className="w-4 h-4" /> Xoá
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Inline Status Card when clicking "Test" (Image 3) */}
              {showTestStatusCard && (
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-4 animate-in fade-in duration-150">
                  <h5 className="font-extrabold text-sm text-emerald-600 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Page SẴN SÀNG nhận tin & comment - Trang của Thiện
                  </h5>

                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2 text-xs font-bold text-emerald-900">
                    <div className="text-[11px] text-emerald-700 font-extrabold uppercase">
                      TRẠNG THÁI HOẠT ĐỘNG (CÁI QUYẾT ĐỊNH)
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" /> Page token còn sống
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" /> Webhook 'messages' (nhận tin nhắn)
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" /> Webhook 'feed' (nhận comment)
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-500 font-medium pl-1">
                    <div className="text-[11px] text-slate-400 font-bold">
                      Quyền token đã cấp (tham khảo — đủ quyền vẫn CHƯA chắc chạy, phải 3 mục trên xanh):
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                      <Check className="w-3.5 h-3.5" /> pages_messaging (bắt buộc)
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                      <Check className="w-3.5 h-3.5" /> pages_manage_metadata (bắt buộc)
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                      <Check className="w-3.5 h-3.5" /> pages_read_engagement (nền có)
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                      <Check className="w-3.5 h-3.5" /> pages_manage_engagement (nền có)
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                      <Check className="w-3.5 h-3.5" /> pages_show_list (nền có)
                    </div>
                  </div>
                </div>
              )}

              {/* Primary Facebook Login Banner */}
              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="space-y-1 max-w-[550px]">
                    <h5 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
                      🔑 Cách dễ nhất — Kết nối bằng Facebook
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">
                      Bấm nút ➔ đăng nhập Facebook ➔ chọn Fanpage cấp quyền ➔ xong. Hệ thống tự lấy token dài hạn + tự bật nhận tin cho mọi Page bạn chọn. Không cần App ID, không copy dán token.
                    </p>
                  </div>

                  <button className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition cursor-pointer shadow-md shadow-blue-600/20 flex items-center gap-2">
                    <Globe className="w-4 h-4" /> Kết nối bằng Facebook
                  </button>
                </div>

                {/* Yellow Warning Note inside */}
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold leading-relaxed">
                  ⚠️ Bấm nút mà Facebook báo "Hiện không dùng được tính năng này / đang cập nhật chi tiết ứng dụng"? Đó là do App Facebook chưa được Facebook duyệt (Live) — không phải lỗi Zenbox, bấm "Tải lại trang" cũng không hết. Cứ dùng ngay "Cách khác ➔ Thêm bằng User Token" bên dưới: dán 1 token là kết nối được, không phải qua Đăng nhập Facebook.
                </div>
              </div>

              {/* Secondary Manual Connection Buttons */}
              <div className="space-y-2 pt-2">
                <span className="text-xs text-slate-500 block font-semibold">
                  Cách khác (nâng cao — khi không dùng được nút trên):
                </span>
                <div className="flex items-center gap-3 flex-wrap">
                  <button className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 cursor-pointer shadow-sm flex items-center gap-1.5">
                    ✳️ Thêm bằng User Token (tự lấy hết Page)
                  </button>
                  <button className="px-4 py-2.5 rounded-xl bg-primary-500 text-white font-bold text-xs hover:bg-primary-600 cursor-pointer shadow-sm flex items-center gap-1.5">
                    + Thêm Page thủ công
                  </button>
                  <span className="text-xs text-slate-400 font-medium">
                    ⓘ Còn thêm được 17 kênh (đã dùng 3/20 theo gói).
                  </span>
                </div>
              </div>

              {/* Guide Toggle */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-between cursor-pointer">
                <span>? Hướng dẫn lấy Page ID + Page Access Token (long-lived)</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: INSTAGRAM (IMAGE 3) ================= */}
        {activeTab === 'instagram' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                <InstagramIcon className="w-4 h-4 text-primary-500" /> Instagram (Direct Message)
              </h4>

              <p className="text-xs text-slate-500 leading-relaxed font-medium">
                Nhận & trả lời tin nhắn Instagram (DM) + AI tự động — dùng chung Page Token của Fanpage đã liên kết tài khoản Instagram Professional. Webhook chung 1 URL với Facebook: <code className="text-blue-600 bg-blue-50 px-1 font-bold">https://zenbox.vn/fb-hook/webhook</code> (chỉ cần thêm object Instagram trên Meta).
              </p>

              {/* Connected IG Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">#</th>
                      <th className="py-2.5 px-4">TÀI KHOẢN IG</th>
                      <th className="py-2.5 px-4">IG ID</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa kết nối Instagram nào — bấm "+ Kết nối Instagram" để bắt đầu nhận DM.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Enable Quick from Linked Pages */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h5 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                  ⚡ Bật nhanh từ Page đã kết nối
                </h5>
                <p className="text-[11px] text-slate-500 font-medium">
                  Instagram dùng chung token của Page — chọn Page đã liên kết IG để bật, không cần dán lại token. (Token của Page cần có quyền <code className="text-slate-800 font-bold bg-slate-100 px-1">instagram_basic</code> + <code className="text-slate-800 font-bold bg-slate-100 px-1">instagram_manage_messages</code>.)
                </p>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-xs text-slate-800">Trang của Thiện</span>
                    <span className="font-mono text-xs text-slate-500">1251875854666747</span>
                    <span className="text-xs text-slate-400">Instagram</span>
                  </div>
                  <button className="px-4 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 cursor-pointer flex items-center gap-1">
                    📷 Bật Instagram
                  </button>
                </div>
              </div>

              {/* Manual IG Token Button */}
              <div className="flex items-center gap-3 pt-2">
                <span className="text-xs text-slate-500 font-medium">Page không nằm trong danh sách (vd token riêng cho IG)?</span>
                <button className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer">
                  + Dán token thủ công
                </button>
              </div>

              {/* Guide Toggle */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-between cursor-pointer">
                <span>? Hướng dẫn kết nối Instagram</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: AUTO-REPLY & BROADCAST (IMAGE 4) ================= */}
        {activeTab === 'autoreply' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            {/* SECTION 1: Auto-reply Comment */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-primary-500" /> Auto-reply Comment
                </h4>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={autoReplyEnabled}
                    onChange={(e) => setAutoReplyEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span>Bật auto-reply</span>
                </label>
              </div>

              <p className="text-xs text-slate-500 font-medium">
                Cấu hình RIÊNG cho từng tổ chức. Chọn 1 Trang bên dưới để đặt từ khoá / câu trả lời RIÊNG cho Trang đó (để trống = kế thừa cấu hình Mặc định).
              </p>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Áp dụng cho Trang</label>
                  <select
                    value={selectedPageForComment}
                    onChange={(e) => setSelectedPageForComment(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value="default">⭐ Mặc định (mọi Trang)</option>
                    <option value="1251875854666747">Trang của Thiện</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Keywords <span className="font-normal text-slate-400">(CSV, để trống = mọi comment)</span></label>
                    <button className="text-[11px] font-bold text-primary-600 hover:underline">📋 Mẫu ∨</button>
                  </div>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="inbox,ib"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Nội dung rep công khai dưới comment</label>
                    <button className="text-[11px] font-bold text-primary-600 hover:underline">📋 Mẫu ∨</button>
                  </div>
                  <input
                    type="text"
                    value={publicReply}
                    onChange={(e) => setPublicReply(e.target.value)}
                    placeholder="bạn check ibbox nhé :)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Nội dung gửi inbox <span className="font-normal text-slate-400">(private reply)</span></label>
                    <button className="text-[11px] font-bold text-primary-600 hover:underline">📋 Mẫu ∨</button>
                  </div>
                  <textarea
                    rows={3}
                    value={privateReply}
                    onChange={(e) => setPrivateReply(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                  />
                </div>

                <button className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20">
                  Lưu Comment
                </button>
              </div>

              {/* Overview Table */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h5 className="font-bold text-xs text-slate-800">
                  📊 Tổng quan theo Trang <span className="font-normal text-slate-500">— Trang nào đã đặt cấu hình RIÊNG (còn lại thừa Mặc định)</span>
                </h5>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[650px]">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                        <th className="py-2.5 px-4">TRANG</th>
                        <th className="py-2.5 px-4">CẤU HÌNH</th>
                        <th className="py-2.5 px-4">AUTO</th>
                        <th className="py-2.5 px-4">KEYWORDS</th>
                        <th className="py-2.5 px-4">REP CÔNG KHAI</th>
                        <th className="py-2.5 px-4">INBOX</th>
                        <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-medium">
                      <tr className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-800">⭐ Mặc định (mọi Trang)</td>
                        <td className="py-3 px-4 text-amber-600 font-bold">Mặc định</td>
                        <td className="py-3 px-4 text-emerald-600 font-bold">Bật</td>
                        <td className="py-3 px-4 font-mono">{keywords}</td>
                        <td className="py-3 px-4">{publicReply}</td>
                        <td className="py-3 px-4 text-slate-400">—</td>
                        <td className="py-3 px-4 text-right pr-6">
                          <button className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50">
                            ✏️ Sửa
                          </button>
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-bold text-slate-800">Trang của Thiện</td>
                        <td className="py-3 px-4 text-slate-400 font-medium">Kế thừa</td>
                        <td className="py-3 px-4 text-slate-400">theo mặc định</td>
                        <td className="py-3 px-4 text-slate-400">kế thừa</td>
                        <td className="py-3 px-4 text-slate-400">kế thừa</td>
                        <td className="py-3 px-4 text-slate-400">kế thừa</td>
                        <td className="py-3 px-4 text-right pr-6">
                          <button className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50">
                            ✏️ Sửa
                          </button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* SECTION 2: Broadcast */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Globe className="w-4 h-4 text-primary-500" /> Broadcast
              </h4>

              <p className="text-xs text-slate-500 font-medium">
                Cấu hình RIÊNG cho từng tổ chức.
              </p>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold leading-relaxed">
                Kênh cookie vượt luật 24h — RỦI RO khóa Page/nick. Chỉ bật khi chấp nhận. Cần chạy sidecar FzBridge.
              </div>

              <div className="space-y-4">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={cookieChannelAllowed}
                    onChange={(e) => setCookieChannelAllowed(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span>Cho phép kênh cookie</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Throttle min (giây/tin)</label>
                    <input
                      type="text"
                      value={throttleMin}
                      onChange={(e) => setThrottleMin(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Throttle max (giây/tin)</label>
                    <input
                      type="text"
                      value={throttleMax}
                      onChange={(e) => setThrottleMax(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none"
                    />
                  </div>
                </div>

                <button className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-md shadow-blue-500/20">
                  Lưu Broadcast
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <button className="text-xs font-bold text-primary-600 hover:underline flex items-center gap-1 cursor-pointer">
                  ➔ Quản lý chiến dịch Broadcast
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL 1: THÊM / CẬP NHẬT PAGE (IMAGE 1) ================= */}
      {isUpdateTokenModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[580px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary-500" /> Thêm / Cập nhật Page
              </h3>
              <button
                onClick={() => setIsUpdateTokenModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Page ID * <span className="font-normal text-slate-400">(ID số của Fanpage — lấy ở Graph API Explorer)</span>
                </label>
                <input
                  type="text"
                  required
                  value={modalPageId}
                  onChange={(e) => setModalPageId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold text-pink-600 outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Page Access Token (long-lived) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={modalPageToken}
                  onChange={(e) => setModalPageToken(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono font-medium outline-none"
                />
              </div>

              <span className="text-[11px] text-slate-400 block font-medium">
                ⓘ Tên trang sẽ tự lấy từ Facebook theo Page ID + token.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsUpdateTokenModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Huỷ
              </button>
              <button
                onClick={() => {
                  alert('Đã cập nhật Token thành công cho Page ID: ' + modalPageId);
                  setIsUpdateTokenModalOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20"
              >
                + Thêm / Cập nhật Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: CHÂN BÀI CỐ ĐỊNH (IMAGE 4) ================= */}
      {isFooterModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[580px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary-500" /> Chân bài cố định — Trang của Thiện
              </h3>
              <button
                onClick={() => setIsFooterModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              Nội dung này tự thêm vào <strong>cuối mọi bài đăng</strong> của Page (địa chỉ, hotline, website...). Để trống rồi Lưu = Page này dùng chân bài <strong>Mặc định</strong> (nếu có).
            </p>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Nội dung chân trang</label>
              <div className="flex items-center gap-2 flex-wrap pb-1">
                <button className="px-3 py-1 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1">
                  <Download className="w-3.5 h-3.5 text-slate-500" /> Mẫu chân bài
                </button>
                <button className="px-3 py-1 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1">
                  <Bookmark className="w-3.5 h-3.5 text-slate-500" /> Lưu ô hiện tại thành mẫu
                </button>
              </div>

              <textarea
                rows={6}
                value={footerContent}
                onChange={(e) => setFooterContent(e.target.value)}
                className="w-full p-3.5 rounded-2xl border-2 border-slate-900 text-xs leading-relaxed font-medium outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsFooterModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Huỷ
              </button>
              <button
                onClick={() => {
                  alert('Đã lưu chân bài cố định cho Fanpage!');
                  setIsFooterModalOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs hover:bg-slate-200 transition cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Lưu chân bài
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: WATERMARK MẶC ĐỊNH (IMAGE 5) ================= */}
      {isWatermarkModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[580px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-extrabold text-slate-800 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-primary-500" /> Watermark mặc định — Trang của Thiện
              </h3>
              <button
                onClick={() => setIsWatermarkModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              Khi đăng ảnh từ Page này, hệ thống tự chọn sẵn watermark bên dưới (vẫn đổi/bỏ được từng lần đăng). Quản lý kho watermark ở <span className="text-primary-600 font-bold underline cursor-pointer">Watermark</span>.
            </p>

            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 block">Chọn watermark</label>
              <select
                value={selectedWatermark}
                onChange={(e) => setSelectedWatermark(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-900 bg-white text-xs font-bold text-slate-800 outline-none cursor-pointer"
              >
                <option value="none">— Không dùng —</option>
                <option value="logo-center">Logo Shop (Giữa ảnh)</option>
                <option value="logo-corner">Logo Shop (Góc dưới phải)</option>
              </select>

              <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-400 font-medium">
                Chọn watermark để xem trước
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsWatermarkModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Huỷ
              </button>
              <button
                onClick={() => {
                  alert('Đã lưu cấu hình Watermark mặc định!');
                  setIsWatermarkModalOpen(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-bold text-xs hover:bg-slate-200 transition cursor-pointer flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Lưu watermark
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
