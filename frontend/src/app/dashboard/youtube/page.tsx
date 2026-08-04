'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { YouTubeService, YouTubeChannel, YouTubeVideo } from '@/services/youtube.service';
import {
  PlayCircle, Upload, Calendar, Settings, Sparkles, Trash2, Plus,
  AlertTriangle, Info, HelpCircle, Check, X, Shield, Lock, ExternalLink, Send,
} from 'lucide-react';

export default function YouTubePage() {
  const [activeTab, setActiveTab] = useState<'upload' | 'queue' | 'settings'>('upload');
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1
  const [selectedChannelId, setSelectedChannelId] = useState('none');
  const [aiPrompt, setAiPrompt] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [videoTags, setVideoTags] = useState('khoá cửa, két sắt, ...');
  const [privacyStatus, setPrivacyStatus] = useState('public');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [scheduleTime, setScheduleTime] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);

  // Accordion Guide State — Tab 3
  const [isGuideOpen, setIsGuideOpen] = useState(true);

  // Modal State
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('281128295747-3fmadLv8pg.apps.googleusercontent.com');
  const [clientSecretInput, setClientSecretInput] = useState('GOCSPX-xxxxxxxxxxxxx');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const chans = await YouTubeService.getChannels();
        const vids = await YouTubeService.getVideos();
        setChannels(chans);
        setVideos(vids);
      } catch (err) {
        console.error('Failed to load YouTube data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Generate AI Content
  const handleGenerateAi = () => {
    if (!aiPrompt.trim()) return;
    setGeneratingAi(true);
    setTimeout(() => {
      setVideoTitle(`[Review] ${aiPrompt.slice(0, 60)} - Hàng Chính Hãng Premium`);
      setVideoDescription(
        `📌 ${aiPrompt}\n\n📍 Địa chỉ: 123 Nguyễn Trãi, Q1, TP.HCM\n☎ Hotline: 0900 123 456\n🌐 Website: shop-cua-ban.com\n\n#khoacua #ketsat #review`,
      );
      setGeneratingAi(false);
    }, 800);
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      await YouTubeService.connectChannel({
        clientId: clientIdInput,
        clientSecret: clientSecretInput,
      });

      const mockChannel: YouTubeChannel = {
        id: 'chan-' + Date.now(),
        name: 'Trang của Thiện - Official Channel',
        channelId: 'UC1251875854666747',
        clientId: clientIdInput,
        clientSecret: '••••••••••••',
        status: 'connected',
      };
      setChannels([mockChannel, ...channels]);
      setIsConnectModalOpen(false);
      alert('Đã kết nối thành công kênh YouTube!');
    } catch (err) {
      console.error(err);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <>
      <Topbar title="Đăng YouTube" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Upload className="w-4 h-4" /> Đăng video
          </button>

          <button
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'queue'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-4 h-4" /> Lịch & Video gần đây
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Settings className="w-4 h-4" /> Cấu hình kết nối
          </button>
        </div>

        {/* ================= TAB 1: ĐĂNG VIDEO (IMAGE 1) ================= */}
        {activeTab === 'upload' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
              <h3 className="font-bold text-base text-slate-800">Tải video lên YouTube</h3>

              {/* Yellow Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  Chưa kết nối kênh nào. Vào tab{' '}
                  <strong
                    onClick={() => setActiveTab('settings')}
                    className="underline text-amber-900 cursor-pointer font-bold"
                  >
                    Cấu hình kết nối
                  </strong>{' '}
                  ➔ bấm <strong>Kết nối kênh YouTube</strong>.
                </span>
              </div>

              {/* YouTube Channel Selector */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Kênh YouTube</label>
                <select
                  value={selectedChannelId}
                  onChange={(e) => setSelectedChannelId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-600 outline-none"
                >
                  <option value="none">— Chưa có kênh (cấu hình kết nối trước) —</option>
                  {channels.map((chan) => (
                    <option key={chan.id} value={chan.id}>
                      {chan.name} ({chan.channelId})
                    </option>
                  ))}
                </select>
              </div>

              {/* AI Generator Box */}
              <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/40 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-700">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>Dùng AI viết nội dung</span>
                  <span className="text-slate-500 font-normal">
                    (nhập gợi ý ➔ AI tự viết Tiêu đề + Mô tả; để trống nếu muốn tự viết)
                  </span>
                </div>

                <textarea
                  rows={2}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ví dụ: Bàn giao két sắt Việt Tiệp cho khách ở Q7, khóa vân tay điện tử, bảo hành 36 tháng..."
                  className="w-full p-3 rounded-xl border border-purple-200 bg-white text-xs outline-none focus:border-purple-400 font-medium"
                />

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleGenerateAi}
                    disabled={generatingAi}
                    className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-700 transition cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>{generatingAi ? 'Đang viết...' : 'Tạo nội dung bằng AI'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setAiPrompt('');
                      setVideoTitle('');
                      setVideoDescription('');
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    🧹 Xóa nội dung
                  </button>
                </div>
              </div>

              {/* Title & Description Inputs */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="Tiêu đề video (tối đa 100 ký tự)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-primary-500"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                    <span>Mô tả</span>
                    <span className="text-slate-400 font-normal">({videoDescription.length}/5000 ký tự)</span>
                  </div>
                  <textarea
                    rows={4}
                    maxLength={5000}
                    value={videoDescription}
                    onChange={(e) => setVideoDescription(e.target.value)}
                    placeholder="Mô tả video..."
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500 font-medium"
                  />
                </div>

                {/* Tags & Privacy Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Tags <span className="font-normal text-slate-500">(cách nhau dấu phẩy, tổng tối đa 500 ký tự)</span>
                    </label>
                    <input
                      type="text"
                      value={videoTags}
                      onChange={(e) => setVideoTags(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Chế độ hiển thị</label>
                    <select
                      value={privacyStatus}
                      onChange={(e) => setPrivacyStatus(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="public">Công khai (Public)</option>
                      <option value="private">Riêng tư (Private)</option>
                      <option value="unlisted">Không công khai (Unlisted)</option>
                    </select>
                  </div>
                </div>

                {/* Video File Upload */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    File video <span className="text-red-500">*</span>{' '}
                    <span className="font-normal text-slate-500">(mp4/mov/m4v/webm, tối đa 200MB)</span>
                  </label>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setVideoFile(e.target.files[0]);
                      }
                    }}
                    className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 text-xs font-medium"
                  />
                </div>

                {/* Schedule & Submit Red Button */}
                <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      Đặt lịch <span className="text-slate-400 font-normal">(trống = đăng ngay)</span>
                    </span>
                    <input
                      type="text"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      placeholder="mm/dd/yyyy --:-- --"
                      className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none bg-white w-44"
                    />
                  </div>

                  <button
                    onClick={() => alert('Đã gửi video đăng lên YouTube thành công!')}
                    className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-red-600/20 flex items-center gap-2 ml-auto"
                  >
                    <Send className="w-4 h-4" /> Đăng / Đặt lịch
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed pt-1 font-medium">
                  ⓘ Nếu ứng dụng Google <strong>chưa được xác minh (verify)</strong>, YouTube sẽ ép mọi video về chế độ <strong>Riêng tư</strong> bất kể lựa chọn ở trên. Mỗi lần upload tốn ~1.600 quota (mặc định 10.000/ngày ≈ 6 video/ngày).
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: LỊCH & VIDEO GẦN ĐÂY (IMAGE 2) ================= */}
        {activeTab === 'queue' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: Video đã lên lịch (0) */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">🗓️ Video đã lên lịch (0)</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">GIỜ ĐĂNG</th>
                      <th className="py-2.5 px-4">TIÊU ĐỀ</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={3} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có video đặt lịch.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Section 2: Video gần đây */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-3">
              <h4 className="font-bold text-sm text-slate-800">Video gần đây</h4>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4">KÊNH</th>
                      <th className="py-2.5 px-4">TIÊU ĐỀ</th>
                      <th className="py-2.5 px-4 text-right pr-6">LÚC</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-slate-400 font-medium">
                        Chưa có video nào.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: CẤU HÌNH KẾT NỐI (IMAGE 3) ================= */}
        {activeTab === 'settings' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Section 1: 🔴 Kênh YouTube */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <PlayCircle className="w-4 h-4 text-red-600" /> Kênh YouTube
              </h4>

              {/* Blue Count Box */}
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-100 text-primary-700 text-xs font-bold flex items-center gap-2">
                <Info className="w-4 h-4 text-primary-500 shrink-0" />
                <span>Số kênh đang dùng: {channels.length}</span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN KÊNH</th>
                      <th className="py-2.5 px-4">CHANNEL ID</th>
                      <th className="py-2.5 px-4">CLIENT ID</th>
                      <th className="py-2.5 px-4">CLIENT SECRET</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {channels.length > 0 ? (
                      channels.map((chan) => (
                        <tr key={chan.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-800">{chan.name}</td>
                          <td className="py-3 px-4 font-mono text-red-600">{chan.channelId}</td>
                          <td className="py-3 px-4 font-mono text-slate-500 truncate max-w-[120px]">
                            {chan.clientId}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500">{chan.clientSecret}</td>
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
                        <td colSpan={6} className="py-10 text-center text-xs text-slate-400 font-medium">
                          Chưa kết nối kênh nào — bấm nút bên dưới để thêm.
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
                  <Plus className="w-4 h-4" /> + Kết nối kênh YouTube (đăng nhập Google)
                </button>
                <span className="text-[11px] text-slate-400 block font-medium">
                  ⓘ Bấm ➔ nhập Google Client ID & Secret ➔ đăng nhập Google (chủ kênh) ➔ tự hiện trong bảng trên.
                </span>
              </div>
            </div>

            {/* Section 2: ⚙️ Cấu hình kết nối YouTube */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800">⚙️ Cấu hình kết nối YouTube</h4>

              {/* Yellow Alert Banner */}
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium leading-relaxed">
                Dùng chung Google Client với Google Business — chỉ khác scope. Redirect URI khai trong Google:{' '}
                <code className="text-pink-600 font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-amber-200">
                  https://viechat.vn/youtube/callback
                </code>
              </div>

              {/* Accordion Guide Box */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
                <button
                  onClick={() => setIsGuideOpen(!isGuideOpen)}
                  className="w-full px-4 py-3 text-left text-xs font-bold text-slate-700 flex items-center gap-2 hover:bg-slate-100/70 transition cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-blue-600" />
                  <span>? HDSD: bật YouTube API + lấy Client ID/Secret (giao diện Google 2025 mới)</span>
                </button>

                {isGuideOpen && (
                  <div className="p-4 border-t border-slate-200 text-xs text-slate-600 space-y-4 leading-relaxed bg-white font-medium">
                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-800 text-[11px]">
                      ⚠️ <strong>Lưu ý:</strong> Google đã gộp "OAuth consent screen" cũ thành <strong>Google Auth Platform</strong> — các mục nằm ở menu trái: <strong>Branding · Audience · Data access · Clients</strong>.
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-800">Bước 1 — Project & bật API</h5>
                      <p>1. Mở Google Cloud Console ➔ chọn Project (dùng chung với Google Business được).</p>
                      <p>2. APIs & Services ➔ Library ➔ tìm & Enable: <strong>YouTube Data API v3</strong>.</p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-800">Bước 2 — Màn hình xin quyền (Google Auth Platform)</h5>
                      <p>1. <strong>Branding</strong>: điền App name + email hỗ trợ + email liên hệ ➔ Save.</p>
                      <p>2. <strong>Audience</strong>: User type External; mục Test users ➔ + Add users ➔ nhập email Google sở hữu kênh YouTube.</p>
                      <p>
                        3. <strong>Data access</strong> ➔ Add or remove scopes ➔ ô "Manually add scopes" dán{' '}
                        <code className="text-pink-600 font-mono">https://www.googleapis.com/auth/youtube.upload</code> (và{' '}
                        <code className="text-pink-600 font-mono">https://www.googleapis.com/auth/youtube.readonly</code>) ➔ Add to table ➔ Update ➔ Save.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <h5 className="font-bold text-slate-800">Bước 3 — OAuth Client ID</h5>
                      <p>
                        1. <strong>Clients</strong> ➔ Create client ➔ Application type Web application ➔ Authorized redirect URIs ➔ Add URI:{' '}
                        <code className="text-primary-600 font-mono">https://viechat.vn/youtube/callback</code> (nếu dùng chung project với Google Business thì khai CẢ 2 redirect URI: <code className="text-slate-700 font-mono">/GoogleBusiness/Callback</code> và <code className="text-slate-700 font-mono">/Youtube/Callback</code>)
                      </p>
                      <p>2. Create ➔ copy Client ID + Secret ➔ dán ở dưới ➔ Lưu ➔ rồi bấm Kết nối kênh YouTube.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL: KẾT NỐI KÊNH YOUTUBE ================= */}
      {isConnectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[560px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-red-600" /> Kết nối kênh YouTube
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
                Sau khi bấm <strong>Xác nhận kết nối</strong>, hệ thống sẽ mở cửa sổ ủy quyền OAuth2 Google YouTube API để chọn kênh của bạn.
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
