'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { FacebookService, FacebookPageConfig, FacebookPost } from '@/services/facebook.service';
import {
  Send, Calendar, Settings, Sparkles, Plus, Image as ImageIcon,
  Clock, Shield, Bot, Check, AlertTriangle, Layers, Globe, Package,
  Edit3, Trash2, Save, FileText, CheckCircle2, ChevronDown, RefreshCw,
} from 'lucide-react';

export default function FacebookPostPage() {
  const [activeTab, setActiveTab] = useState<'create' | 'queue' | 'settings'>('create');
  const [pages, setPages] = useState<FacebookPageConfig[]>([]);
  const [posts, setPosts] = useState<FacebookPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1 (Create Post)
  const [selectedPageId, setSelectedPageId] = useState('1251875854666747');
  const [sourceType, setSourceType] = useState<'product' | 'custom'>('product');
  const [catalogAccount, setCatalogAccount] = useState('none');
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [watermarkOption, setWatermarkOption] = useState('none');
  const [scheduleTime, setScheduleTime] = useState('');

  // Form States — Tab 3 (Settings)
  const [telegramMode, setTelegramMode] = useState<'off' | 'away'>('off');
  const [botToken, setBotToken] = useState('123456:ABC...');
  const [chatId, setChatId] = useState('vd 123456789 hoặc -100...');
  const [webhookSecret, setWebhookSecret] = useState('chuỗi bí mật');

  const [maxPostsPerDay, setMaxPostsPerDay] = useState(8);
  const [minInterval, setMinInterval] = useState(30);
  const [noRepeatDays, setNoRepeatDays] = useState(7);

  const [footerContent, setFooterContent] = useState(
    `VD:\n📍 Địa chỉ: 123 Nguyễn Trãi, Q1, TP.HCM\n☎ Hotline: 0900 123 456\n🌐 Website: shop-cua-ban.com`,
  );
  const [useDefaultFooter, setUseDefaultFooter] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const pList = await FacebookService.getPages();
        const postsList = await FacebookService.getPosts();
        setPages(pList);
        setPosts(postsList);
      } catch (err) {
        console.error('Failed to load Facebook data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handlePublishAll = () => {
    alert('Đã gửi toàn bộ bài đăng lên Trang Facebook thành công!');
  };

  const handleSaveSettings = () => {
    alert('Đã lưu cấu hình Đăng Facebook & Telegram từ xa thành công!');
  };

  return (
    <>
      <Topbar title="Đăng Facebook" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'create'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Edit3 className="w-4 h-4" /> Đăng bài
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-4 h-4" /> Hàng đợi & Lịch
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" /> Cấu hình
          </button>
        </div>

        {/* ================= TAB 1: ĐĂNG BÀI (IMAGE 1) ================= */}
        {activeTab === 'create' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Create Card Workspace */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h3 className="font-bold text-base text-slate-800">Soạn bài Facebook</h3>

              {/* Target Page Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Trang Facebook đích <span className="text-slate-400 font-normal">(tick nhiều Trang = đăng lên tất cả)</span>
                </label>

                <div className="flex items-center gap-2">
                  <select
                    value={selectedPageId}
                    onChange={(e) => setSelectedPageId(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
                  >
                    <option value="1251875854666747">
                      Trang của Thiện — 1251875854666747
                    </option>
                  </select>

                  <button className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer">
                    <Settings className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-extrabold shadow-2xs">
                    f
                  </div>
                  <span className="text-xs font-bold text-slate-700">
                    Trang của Thiện — 1251875854666747
                  </span>
                </div>
              </div>

              {/* Source Toggle Pills */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => setSourceType('product')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    sourceType === 'product'
                      ? 'bg-blue-50 text-primary-600 border-primary-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" /> Từ sản phẩm
                </button>

                <button
                  onClick={() => setSourceType('custom')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    sourceType === 'custom'
                      ? 'bg-blue-50 text-primary-600 border-primary-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" /> Tự soạn (Ảnh + nội dung)
                </button>
              </div>

              {/* Catalog Source Dropdown & Pick Product Button */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Nguồn catalog (TK Zalo)</label>
                <div className="flex items-center gap-3">
                  <select
                    value={catalogAccount}
                    onChange={(e) => setCatalogAccount(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                  >
                    <option value="none">— Chưa có TK có sản phẩm —</option>
                    <option value="acc-1">Chí Thiện 🔥 (3 sản phẩm)</option>
                    <option value="acc-2">Nguyen Thi Ha (1 sản phẩm)</option>
                  </select>

                  <button
                    onClick={() => (window.location.href = '/dashboard/products')}
                    className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
                  >
                    <Package className="w-4 h-4" /> Chọn sản phẩm
                  </button>
                </div>
              </div>

              {/* Drop Container Placeholder */}
              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center bg-slate-50/50 space-y-2">
                <Package className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-400 font-medium">
                  Chưa chọn sản phẩm. Bấm <strong>"Chọn sản phẩm"</strong> để thêm — mỗi SP thành 1 bài đăng riêng.
                </p>
              </div>

              {/* Controls Row & Publish Actions */}
              <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
                <button className="px-4 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer shadow-xs flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300" /> AI viết caption tất cả
                </button>

                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      Đặt lịch bài đầu <span className="text-slate-400 font-normal">(trống = đăng ngay)</span>
                    </span>
                    <input
                      type="text"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      placeholder="mm/dd/yyyy --:-- --"
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium outline-none bg-white w-40"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      Cách nhau (phút)
                    </span>
                    <input
                      type="number"
                      value={intervalMinutes}
                      onChange={(e) => setIntervalMinutes(Number(e.target.value))}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold outline-none bg-white w-20 text-center"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                      💧 Watermark
                    </span>
                    <select
                      value={watermarkOption}
                      onChange={(e) => setWatermarkOption(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="none">— Không dùng —</option>
                      <option value="logo">Logo VieChat</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  <button className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-600 text-xs font-bold hover:bg-slate-200 transition cursor-pointer">
                    📥 Gửi duyệt tất cả
                  </button>

                  <button
                    onClick={handlePublishAll}
                    className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" /> Đăng tất cả
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Posts Table (Bài gần đây) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="px-5 py-4 border-b border-slate-100 font-bold text-sm text-slate-800">
                Bài gần đây
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-5">ID</th>
                      <th className="py-3 px-5">SP</th>
                      <th className="py-3 px-5">TRANG ĐÍCH</th>
                      <th className="py-3 px-5">ẢNH</th>
                      <th className="py-3 px-5">TRẠNG THÁI</th>
                      <th className="py-3 px-5">LÚC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {posts.length > 0 ? (
                      posts.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-5 font-mono text-slate-500">{p.id}</td>
                          <td className="py-3.5 px-5 font-bold text-blue-600">{p.productCode}</td>
                          <td className="py-3.5 px-5 font-semibold text-slate-700">{p.targetPageName}</td>
                          <td className="py-3.5 px-5">
                            {p.imageUrl ? (
                              <img src={p.imageUrl} alt="" className="w-8 h-8 rounded-lg object-cover" />
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              ✔ Đã đăng
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-slate-400 font-mono text-[11px]">{p.createdAt}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400 font-medium">
                          Chưa có bài nào.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: HÀNG ĐỢI & LỊCH (IMAGE 2) ================= */}
        {activeTab === 'queue' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Hàng đợi duyệt (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs space-y-3 p-5">
              <div>
                <h4 className="font-bold text-sm text-slate-800">☕ Hàng đợi duyệt (0)</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bài bấm "Gửi duyệt" + bài từ nhóm Telegram nằm ở đây. Web là chính; bật "Telegram từ xa" khi đi vắng để duyệt từ điện thoại.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4 w-10">
                        <input type="checkbox" className="rounded" />
                      </th>
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">NGUỒN</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Không có bài chờ duyệt.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Lịch đăng định kỳ */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800">📅 Lịch đăng định kỳ</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mỗi ngày tới khung giờ, hệ thống tự lấy SP chưa đăng gần đây ➔ AI caption ➔ (duyệt hoặc) đăng. Chọn "Cần duyệt" để bài vào hàng đợi (web/Telegram) thay vì đăng thẳng.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4">GIỜ</th>
                      <th className="py-2.5 px-4">SP/LẦN</th>
                      <th className="py-2.5 px-4">CẦN DUYỆT</th>
                      <th className="py-2.5 px-4">CHẠY GẦN NHẤT</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có lịch nào.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Alert Warning Box */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>Chưa có nguồn catalog (tài khoản có sản phẩm).</span>
              </div>
            </div>

            {/* Section 3: Bài đã lên lịch (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">🗓️ Bài đã lên lịch (0)</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">GIỜ ĐĂNG</th>
                      <th className="py-2.5 px-4">SP</th>
                      <th className="py-2.5 px-4">TRANG ĐÍCH</th>
                      <th className="py-2.5 px-4">ẢNH</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có bài lên lịch.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: CẤU HÌNH (IMAGE 3) ================= */}
        {activeTab === 'settings' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Telegram — điều khiển từ xa */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h4 className="font-bold text-sm text-slate-800">✈️ Telegram — điều khiển từ xa</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    BẬT — bài chờ duyệt được đẩy qua Telegram để bạn duyệt từ điện thoại. TẮT — chỉ duyệt trên web.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Chế độ Telegram từ xa:</span>
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      onClick={() => setTelegramMode('off')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        telegramMode === 'off' ? 'bg-slate-400 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      TẮT
                    </button>
                    <button
                      onClick={() => setTelegramMode('away')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                        telegramMode === 'away' ? 'bg-primary-500 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Bật khi đi vắng
                    </button>
                  </div>
                </div>
              </div>

              {/* Bot inputs */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Bot token <span className="text-slate-400 font-normal">(chưa có)</span>
                  </label>
                  <input
                    type="text"
                    value={botToken}
                    onChange={(e) => setBotToken(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Chat ID nhận duyệt</label>
                  <input
                    type="text"
                    value={chatId}
                    onChange={(e) => setChatId(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Webhook secret (tự đặt 1 chuỗi)</label>
                  <input
                    type="text"
                    value={webhookSecret}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={handleSaveSettings}
                    className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs"
                  >
                    Lưu Telegram
                  </button>

                  <span className="text-xs text-slate-400 font-medium">
                    🔗 <strong>Đăng ký webhook:</strong> URL: <code className="text-pink-600">https://viechat.vn/tg-hook/update</code> (cần HTTPS public)
                  </span>
                </div>
              </div>

              {/* Registered Telegram Groups Table */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h5 className="font-bold text-xs text-slate-800">Nhóm Telegram đã đăng ký</h5>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                        <th className="py-2.5 px-4">CHAT ID</th>
                        <th className="py-2.5 px-4">TÊN</th>
                        <th className="py-2.5 px-4">VAI TRÒ</th>
                        <th className="py-2.5 px-4">PAGE MẶC ĐỊNH</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-slate-400 font-medium">
                          Chưa có nhóm nào.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input type="text" placeholder="Chat ID nhóm" className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium flex-1" />
                  <input type="text" placeholder="Tên" className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium flex-1" />
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                    <option value="duyet">duyệt + ingest</option>
                  </select>
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                    <option value="default">—</option>
                  </select>
                  <button className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                    + Thêm nhóm
                  </button>
                </div>
              </div>
            </div>

            {/* Section 2: Chống spam */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">🛡️ Chống spam</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Tối đa bài/ngày/Page</label>
                  <input
                    type="number"
                    value={maxPostsPerDay}
                    onChange={(e) => setMaxPostsPerDay(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Cách nhau tối thiểu (phút)</label>
                  <input
                    type="number"
                    value={minInterval}
                    onChange={(e) => setMinInterval(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Không đăng lại SP trong (ngày)</label>
                  <input
                    type="number"
                    value={noRepeatDays}
                    onChange={(e) => setNoRepeatDays(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                  />
                </div>
              </div>

              <button
                onClick={handleSaveSettings}
                className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs"
              >
                Lưu
              </button>
            </div>

            {/* Section 3: Chân bài cố định — theo từng Trang Facebook */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800">✍️ Chân bài cố định — theo từng Trang Facebook</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tự thêm vào cuối mỗi bài đăng (địa chỉ, website, hotline...). Tick nhiều Trang để áp CÙNG nội dung chân bài cho các Trang đó; tick Mặc định = áp cho mọi Trang chưa đặt riêng.
                </p>
              </div>

              {/* Checkboxes */}
              <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={useDefaultFooter}
                    onChange={(e) => setUseDefaultFooter(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span>Mặc định (mọi Trang chưa đặt riêng)</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-600">
                  <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-primary-500" />
                  <span>Trang của Thiện</span>
                  <span className="px-2 py-0.2 bg-slate-200 text-slate-600 text-[10px] rounded font-mono">dùng mặc định</span>
                </label>
              </div>

              {/* Footer Textarea */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Nội dung chân trang</label>
                <textarea
                  rows={4}
                  value={footerContent}
                  onChange={(e) => setFooterContent(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/50 focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
                  📋 Mẫu chân bài
                </button>
                <button className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
                  💾 Lưu ô hiện tại thành mẫu
                </button>
                <button
                  onClick={handleSaveSettings}
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs ml-auto"
                >
                  Lưu chân bài
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
