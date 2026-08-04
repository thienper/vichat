'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { GoogleBusinessService, GoogleLocation, GooglePost } from '@/services/google-business.service';
import {
  Globe, Edit3, Calendar, MapPin, Package, Sparkles, Send, Plus,
  AlertTriangle, Info, HelpCircle, Check, X, Shield, Lock, ExternalLink,
} from 'lucide-react';

export default function GoogleBusinessPage() {
  const [activeTab, setActiveTab] = useState<'create' | 'queue' | 'locations'>('create');
  const [locations, setLocations] = useState<GoogleLocation[]>([]);
  const [posts, setPosts] = useState<GooglePost[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1
  const [selectedLocation, setSelectedLocation] = useState('none');
  const [sourceType, setSourceType] = useState<'product' | 'custom'>('product');
  const [catalogAccount, setCatalogAccount] = useState('none');
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [watermarkOption, setWatermarkOption] = useState('none');
  const [scheduleTime, setScheduleTime] = useState('');

  // Accordion States — Tab 3
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isSavedClientIdOpen, setIsSavedClientIdOpen] = useState(true);

  // Connect Modal State
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('281128295747-3fmadLv8pg.apps.googleusercontent.com');
  const [clientSecretInput, setClientSecretInput] = useState('GOCSPX-xxxxxxxxxxxxx');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const locs = await GoogleBusinessService.getLocations();
        const pList = await GoogleBusinessService.getPosts();
        setLocations(locs);
        setPosts(pList);
      } catch (err) {
        console.error('Failed to load Google Business data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      await GoogleBusinessService.connectLocation({
        clientId: clientIdInput,
        clientSecret: clientSecretInput,
      });

      const mockLocation: GoogleLocation = {
        id: 'loc-' + Date.now(),
        name: 'Trang của Thiện - Google Business Store',
        locationId: 'LOC-125187585',
        clientId: clientIdInput,
        clientSecret: '••••••••••••',
        status: 'connected',
      };
      setLocations([mockLocation, ...locations]);
      setIsConnectModalOpen(false);
      alert('Đã kết nối thành công địa điểm Google Business!');
    } catch (err) {
      console.error(err);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <>
      <Topbar title="Google Business" />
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
            onClick={() => setActiveTab('locations')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'locations'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MapPin className="w-4 h-4" /> Địa điểm & Kết nối
          </button>
        </div>

        {/* ================= TAB 1: ĐĂNG BÀI (IMAGE 1) ================= */}
        {activeTab === 'create' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h3 className="font-bold text-base text-slate-800">Đăng bài lên Google Business</h3>

              {/* Notice Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Chưa kết nối Location nào. Vào tab{' '}
                  <strong
                    onClick={() => setActiveTab('locations')}
                    className="underline text-amber-900 cursor-pointer font-bold"
                  >
                    Cấu hình kết nối
                  </strong>{' '}
                  ➔ bấm <strong>Kết nối Google Business</strong>.
                </span>
              </div>

              {/* Location Selection Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Location (Google Business)
                </label>
                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                >
                  <option value="none">— Chưa có Location (cấu hình kết nối trước) —</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.locationId})
                    </option>
                  ))}
                </select>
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
                  <Edit3 className="w-3.5 h-3.5" /> Tự soạn (ảnh + nội dung)
                </button>
              </div>

              {/* Catalog Dropdown & Pick Product Button */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Nguồn catalog (TK Zalo)</label>
                <div className="flex items-center gap-3">
                  <select
                    value={catalogAccount}
                    onChange={(e) => setCatalogAccount(e.target.value)}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                  >
                    <option value="none">— Chọn nguồn SP —</option>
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

              {/* Controls Row & Actions */}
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

                  <button className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2">
                    <Send className="w-4 h-4" /> Đăng tất cả
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: HÀNG ĐỢI & LỊCH (IMAGE 2) ================= */}
        {activeTab === 'queue' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Hàng đợi duyệt (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <div>
                <h4 className="font-bold text-sm text-slate-800">☕ Hàng đợi duyệt (0)</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bài từ lịch định kỳ có bật "Duyệt trước" nằm ở đây — bấm Đăng để đưa lên Google Business, hoặc Bỏ.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">SP</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                      <th className="py-2.5 px-4 text-right pr-6">LÚC</th>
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
                  Mỗi ngày tới khung giờ, hệ thống tự lấy SP chưa đăng gần đây ➔ (Mẫu hoặc AI caption) ➔ đăng lên Location Google. Chọn "Cần duyệt" để bài vào <strong>Hàng đợi duyệt</strong> (ngay đầu tab này) thay vì đăng thẳng.
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4 text-right">GIỜ</th>
                      <th className="py-2.5 px-4 text-right">SP/LẦN</th>
                      <th className="py-2.5 px-4 text-right">CẦN DUYỆT</th>
                      <th className="py-2.5 px-4 text-right">CHẠY GẦN NHẤT</th>
                      <th className="py-2.5 px-4 text-right pr-6">TRẠNG THÁI</th>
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

              {/* Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Chưa kết nối Location nào — vào{' '}
                  <strong
                    onClick={() => setActiveTab('locations')}
                    className="underline text-amber-900 cursor-pointer font-bold"
                  >
                    Cấu hình kết nối
                  </strong>{' '}
                  trước khi tạo lịch.
                </span>
              </div>

              <button className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Tạo lịch
              </button>
            </div>

            {/* Section 3: Bài đã lên lịch (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">🗓️ Bài đã lên lịch (0)</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">GIỜ ĐĂNG</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có bài đặt lịch.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 4: Bài gần đây */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">Bài gần đây</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4">NỘI DUNG</th>
                      <th className="py-2.5 px-4 text-right pr-6">LÚC</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có bài nào.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: ĐỊA ĐIỂM & KẾT NỐI (IMAGE 3) ================= */}
        {activeTab === 'locations' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: 📍 Địa điểm Google Business */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">📍 Địa điểm Google Business</h4>

              {/* Blue Count Banner */}
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100 text-primary-700 text-xs font-bold flex items-center gap-2">
                <Info className="w-4 h-4 text-primary-500 shrink-0" />
                <span>Số địa điểm đang dùng: {locations.length}</span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">#</th>
                      <th className="py-2.5 px-4">TÊN ĐỊA ĐIỂM</th>
                      <th className="py-2.5 px-4">LOCATION ID</th>
                      <th className="py-2.5 px-4">CLIENT ID</th>
                      <th className="py-2.5 px-4">CLIENT SECRET</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {locations.length > 0 ? (
                      locations.map((loc, idx) => (
                        <tr key={loc.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono">{idx + 1}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{loc.name}</td>
                          <td className="py-3 px-4 font-mono text-blue-600">{loc.locationId}</td>
                          <td className="py-3 px-4 font-mono text-slate-500 truncate max-w-[120px]">
                            {loc.clientId}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500">{loc.clientSecret}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              ● Đã kết nối
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right pr-6">
                            <button className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-[11px]">
                              Ngắt
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-xs text-slate-400 font-medium">
                          Chưa kết nối địa điểm nào — bấm nút bên dưới để thêm.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Connect Button Green */}
              <div className="space-y-1 pt-1">
                <button
                  onClick={() => setIsConnectModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> G+ Kết nối Google Business (đăng nhập Google)
                </button>
                <span className="text-[11px] text-slate-400 block font-medium">
                  ⓘ Bấm ➔ nhập Google Client ID & Secret ➔ đăng nhập Google (chủ địa điểm) ➔ chọn địa điểm ➔ tự hiện trong bảng trên.
                </span>
              </div>
            </div>

            {/* Section 2: ⚙️ Cấu hình kết nối Google Business */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">⚙️ Cấu hình kết nối Google Business</h4>

              {/* Yellow Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium leading-relaxed">
                <strong>Điều kiện:</strong> cần Google Cloud project + <strong>bật Business Profile API</strong> + <strong>xin quyền (Google duyệt)</strong> — khác Facebook (FB chỉ dán Page token). Redirect URI khai trong Google:{' '}
                <code className="text-pink-600 font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200">
                  https://viechat.vn/googlebusiness/callback
                </code>
              </div>

              {/* Accordion Guide 1 */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
                <button
                  onClick={() => setIsGuideOpen(!isGuideOpen)}
                  className="w-full px-4 py-3 text-left text-xs font-bold text-slate-700 flex items-center gap-2 hover:bg-slate-100/70 transition cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-blue-600" />
                  <span>? HDSD: lấy Google Client ID / Secret + cấp quyền (giao diện Google 2025 mới)</span>
                </button>

                {isGuideOpen && (
                  <div className="p-4 border-t border-slate-200 text-xs text-slate-600 space-y-2 leading-relaxed bg-white font-medium">
                    <p>1. Truy cập Google Cloud Console ➔ Tạo dự án mới.</p>
                    <p>2. Bật Google Business Profile API & OAuth 2.0 Client ID.</p>
                    <p>
                      3. Điền Callback Redirect URI:{' '}
                      <code className="text-primary-600 font-mono">
                        https://viechat.vn/googlebusiness/callback
                      </code>
                    </p>
                  </div>
                )}
              </div>

              {/* Accordion Box 2 (Saved Client ID info) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-blue-50/40">
                <button
                  onClick={() => setIsSavedClientIdOpen(!isSavedClientIdOpen)}
                  className="w-full px-4 py-3 text-left text-xs font-bold text-slate-700 flex items-center gap-2 hover:bg-blue-50/80 transition cursor-pointer"
                >
                  <Info className="w-4 h-4 text-primary-500" />
                  <span>
                    ℹ️ Đã lưu Client ID (<code className="text-blue-600 font-mono">281128295747... +3fmadLv8pg...</code>). Sửa Client ID/Secret hoặc đăng nhập Google ở nút "+ Kết nối Google Business" khối Địa điểm phía trên.
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: KẾT NỐI GOOGLE BUSINESS ================= */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[560px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Globe className="w-5 h-5 text-emerald-600" /> Kết nối Google Business
              </h3>
              <button
                onClick={() => setIsConnectModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConnectSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Google Client ID *</label>
                <input
                  type="text"
                  required
                  value={clientIdInput}
                  onChange={(e) => setClientIdInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Google Client Secret *</label>
                <input
                  type="text"
                  required
                  value={clientSecretInput}
                  onChange={(e) => setClientSecretInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-mono text-xs outline-none focus:border-primary-500"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 leading-snug">
                Sau khi bấm <strong>Xác nhận kết nối</strong>, hệ thống sẽ mở cửa sổ ủy quyền OAuth2 Google để xác nhận địa điểm kinh doanh của bạn.
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConnectModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={connecting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition cursor-pointer shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Xác nhận kết nối</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
