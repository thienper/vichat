'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AutomationService, CampaignItem, FollowUpRule, BirthdayConfig } from '@/services/automation.service';
import {
  Megaphone, Clock, Gift, Plus, ShieldAlert, Check, X, ArrowRight,
  Send, Sparkles, Image as ImageIcon, Calendar, Filter, Users, RefreshCw, ChevronRight,
} from 'lucide-react';

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

const birthdayTemplatesList = [
  {
    id: 'bday-1',
    category: 'Thân thiện',
    text: 'Chúc mừng sinh nhật {ten}! 🎉 Shop kính chúc anh/chị một tuổi mới thật nhiều sức khoẻ, niềm vui và may mắn. Cảm ơn anh/chị đã luôn tin tưởng và ủng hộ shop ạ!',
  },
  {
    id: 'bday-2',
    category: 'Trang trọng',
    text: 'Kính chúc mừng sinh nhật {ten}. Nhân ngày đặc biệt này, chúng tôi xin gửi lời chúc sức khoẻ dồi dào, gia đình hạnh phúc và mọi điều tốt đẹp nhất. Trân trọng cảm ơn quý khách đã tin tưởng đồng hành cùng shop.',
  },
  {
    id: 'bday-3',
    category: 'Kèm ưu đãi',
    text: 'Chúc mừng sinh nhật {ten}! 🎂 Mừng ngày đặc biệt của anh/chị, shop gửi tặng ƯU ĐÃI RIÊNG cho đơn hàng tiếp theo. Anh/chị nhắn lại tin này để nhận mã giảm giá nhé. Chúc anh/chị một ngày thật vui vẻ ạ!',
  },
  {
    id: 'bday-4',
    category: 'Ngắn gọn',
    text: 'Chúc mừng sinh nhật {ten}! 🎉 Chúc anh/chị một ngày thật vui, một tuổi mới bình an và nhiều may mắn. Cảm ơn anh/chị đã ủng hộ shop ạ!',
  },
  {
    id: 'bday-5',
    category: 'Ấm áp',
    text: 'Happy Birthday {ten}! 🥳 Một năm mới lại đến với anh/chị — chúc anh/chị luôn giữ được nụ cười, sức khoẻ và thật nhiều điều may mắn. Cảm ơn anh/chị đã là khách hàng thân thiết của shop!',
  },
  {
    id: 'bday-6',
    category: 'Khách VIP',
    text: 'Kính gửi {ten}, nhân ngày sinh nhật, shop xin gửi lời tri ân sâu sắc tới một khách hàng thân thiết. Chúc anh/chị dồi dào sức khoẻ, vạn sự như ý và luôn thành công. Rất hân hạnh được tiếp tục phục vụ anh/chị!',
  },
  {
    id: 'bday-7',
    category: 'Vui vẻ',
    text: 'Chúc mừng sinh nhật {ten} nhaa! 🎈 🎉 Chúc anh/chị tuổi mới xinh đẹp hơn, giàu hơn, vui hơn và gặp toàn điều tốt lành. Đừng quên tự thưởng cho mình một ngày thật đặc biệt nhé!',
  },
  {
    id: 'bday-8',
    category: 'Tri ân + nhắc mua',
    text: 'Chúc mừng sinh nhật {ten}! 🎁 Cảm ơn anh/chị đã tin tưởng shop suốt thời gian qua. Nếu cần tư vấn thêm sản phẩm, anh/chị cứ nhắn shop bất cứ lúc nào nhé. Chúc anh/chị một tuổi mới an khang, thịnh vượng!',
  },
];

export default function BroadcastAutomationPage() {
  const [activeTab, setActiveTab] = useState<'broadcast' | 'followup' | 'birthday'>('broadcast');

  // Data States
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [followUpRules, setFollowUpRules] = useState<FollowUpRule[]>([]);
  const [birthdayConfig, setBirthdayConfig] = useState<BirthdayConfig | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal State: Follow-up Rule Wizard (4 Steps)
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpStep, setFollowUpStep] = useState<1 | 2 | 3 | 4>(1);
  const [ruleName, setRuleName] = useState('');
  const [ruleAccount, setRuleAccount] = useState('all');
  const [ruleCondition, setRuleCondition] = useState('KH nhắn, mình chưa trả lời');

  // Modal State: Birthday Greeting Templates Gallery (Image 5)
  const [isBirthdayTemplatesModalOpen, setIsBirthdayTemplatesModalOpen] = useState(false);

  // Form States: Birthday Config
  const [birthdayEnabled, setBirthdayEnabled] = useState(true);
  const [birthdayTemplate, setBirthdayTemplate] = useState(
    'Chúc mừng sinh nhật {ten}! Shop kính chúc anh/chị một ngày thật vui vẻ, nhiều sức khoẻ và may mắn. Cảm ơn anh/chị đã luôn tin tưởng shop ạ.',
  );
  const [birthdaySendHour, setBirthdaySendHour] = useState('8:00');
  const [birthdayMinYear, setBirthdayMinYear] = useState('1991');
  const [birthdayMaxYear, setBirthdayMaxYear] = useState('2002');
  const [birthdaySelectedAccounts, setBirthdaySelectedAccounts] = useState<string[]>(['Nguyen Thi Ha']);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const camps = await AutomationService.getCampaigns();
        const rules = await AutomationService.getFollowUpRules();
        const bday = await AutomationService.getBirthdayConfig();
        setCampaigns(camps);
        setFollowUpRules(rules);
        setBirthdayConfig(bday);
      } catch (err) {
        console.error('Failed to load automation data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateNewCampaign = () => {
    alert('Đang mở Trình tạo chiến dịch gửi tin hàng loạt (4 bước)...');
  };

  const handleSaveFollowUpRule = () => {
    if (!ruleName.trim()) return;
    const newRule: FollowUpRule = {
      id: 'rule-' + Date.now(),
      name: ruleName,
      condition: ruleCondition,
      delayHours: 24,
      maxTimes: 1,
      accounts: ruleAccount === 'all' ? 'Mọi tài khoản' : ruleAccount,
      status: 'Đang chạy',
    };
    setFollowUpRules([...followUpRules, newRule]);
    setIsFollowUpModalOpen(false);
    setRuleName('');
    setFollowUpStep(1);
  };

  const handleInsertTag = (tag: string) => {
    setBirthdayTemplate((prev) => prev + ` ${tag}`);
  };

  const handleSelectBirthdayTemplate = (tplText: string) => {
    setBirthdayTemplate(tplText);
    setIsBirthdayTemplatesModalOpen(false);
  };

  const handleSaveBirthdayConfig = () => {
    alert('Đã lưu cấu hình chúc mừng sinh nhật tự động!');
  };

  return (
    <>
      <Topbar title="Gửi hàng loạt & Khuyến mại" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar (3 Main Sub-Tabs) */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setActiveTab('broadcast')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'broadcast'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Megaphone className="w-4 h-4" /> Gửi hàng loạt
          </button>

          <button
            onClick={() => setActiveTab('followup')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'followup'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4" /> Follow-up tự động
          </button>

          <button
            onClick={() => setActiveTab('birthday')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeTab === 'birthday'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Gift className="w-4 h-4" /> Sinh nhật KH
          </button>
        </div>

        {/* ================= TAB 1: GỬI HÀNG LOẠT ================= */}
        {activeTab === 'broadcast' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <p className="text-xs text-slate-500 font-medium">
              Re-Marketing — nhắc khách cũ, gửi khuyến mại đúng luật, có chống khoá tài khoản.
            </p>

            <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs font-bold flex items-center justify-between shadow-2xs">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Lưu ý chống khoá tài khoản & luật 24h Facebook</span>
              </div>
              <button
                onClick={() => alert('Mở tài liệu hướng dẫn chống khóa tài khoản & luật 24h Facebook')}
                className="text-xs font-bold text-amber-700 hover:underline cursor-pointer"
              >
                — bấm xem
              </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={handleCreateNewCampaign}
                className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Tạo chiến dịch mới
              </button>
              <span className="text-xs text-slate-500 font-medium">
                Tạo chiến dịch gửi tin hàng loạt cho khách theo 4 bước.
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-500" /> Chiến dịch gần đây
              </h4>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">ID</th>
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4">LOẠI</th>
                      <th className="py-2.5 px-4">NỀN TẢNG</th>
                      <th className="py-2.5 px-4">LỊCH</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4">TIẾN ĐỘ</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {campaigns.length > 0 ? (
                      campaigns.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono font-bold">{c.id}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{c.name}</td>
                          <td className="py-3 px-4">{c.type}</td>
                          <td className="py-3 px-4">{c.platform}</td>
                          <td className="py-3 px-4">{c.schedule}</td>
                          <td className="py-3 px-4">{c.status}</td>
                          <td className="py-3 px-4 font-mono">{c.progress}</td>
                          <td className="py-3 px-4 text-right pr-6">...</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có chiến dịch nào — tạo chiến dịch đầu tiên ở trên nhé.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: FOLLOW-UP TỰ ĐỘNG ================= */}
        {activeTab === 'followup' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <p className="text-xs text-slate-500 font-medium leading-relaxed">
              Tự nhắc khách im lặng quá ngưỡng theo kịch bản — tăng tỷ lệ chốt. Mỗi chu kỳ tối đa N lần; reset khi khách tương tác lại. Tôn trọng chống khoá (Anti-ban).
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => setIsFollowUpModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Thêm quy tắc
              </button>
              <span className="text-xs text-slate-500 font-medium">
                Tạo kịch bản nhắc khách im lặng — theo 4 bước.
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-500" /> Quy tắc ({followUpRules.length})
              </h4>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN / NỘI DUNG NHẮC</th>
                      <th className="py-2.5 px-4">ĐIỀU KIỆN</th>
                      <th className="py-2.5 px-4">SAU (H)</th>
                      <th className="py-2.5 px-4">TỐI ĐA</th>
                      <th className="py-2.5 px-4">TÀI KHOẢN</th>
                      <th className="py-2.5 px-4 text-right pr-6">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {followUpRules.length > 0 ? (
                      followUpRules.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-800">{r.name}</td>
                          <td className="py-3 px-4">{r.condition}</td>
                          <td className="py-3 px-4 font-bold">{r.delayHours}h</td>
                          <td className="py-3 px-4">{r.maxTimes} lần</td>
                          <td className="py-3 px-4">{r.accounts}</td>
                          <td className="py-3 px-4 text-right pr-6">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có quy tắc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: SINH NHẬT KH ================= */}
        {activeTab === 'birthday' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <p className="text-xs text-slate-500 font-medium">
              Hệ thống tự gửi lời chúc tới khách có ngày sinh trùng hôm nay (theo bộ lọc), mỗi khách 1 lần/năm.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Config Form (8 Cols) */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                    <Gift className="w-4 h-4 text-primary-500" /> Cấu hình
                  </h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                    Job đang chạy
                  </span>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={birthdayEnabled}
                    onChange={(e) => setBirthdayEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500"
                  />
                  <span>Bật chúc mừng sinh nhật tự động</span>
                </label>

                {/* Template Editor */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                    <label className="font-bold text-slate-700">Nội dung lời chúc</label>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-slate-400 font-semibold">Chèn biến:</span>
                      <button
                        onClick={() => handleInsertTag('{ten}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;ten&#125;
                      </button>
                      <button
                        onClick={() => handleInsertTag('{phone}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;phone&#125;
                      </button>
                      <button
                        onClick={() => handleInsertTag('{ngay}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;ngay&#125;
                      </button>
                      <button
                        onClick={() => handleInsertTag('{gio}')}
                        className="px-2 py-0.5 rounded-lg bg-blue-50 text-primary-600 text-[11px] font-bold border border-blue-200 hover:bg-blue-100 cursor-pointer"
                      >
                        &#123;gio&#125;
                      </button>
                      <button
                        onClick={() => setIsBirthdayTemplatesModalOpen(true)}
                        className="px-2.5 py-0.5 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1 shadow-2xs"
                      >
                        📋 Mẫu lời chúc có sẵn
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={4}
                    value={birthdayTemplate}
                    onChange={(e) => setBirthdayTemplate(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-slate-200 text-xs leading-relaxed font-medium outline-none focus:border-primary-500"
                  />
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Biến: &#123;ten&#125; = tên KH, &#123;phone&#125;, &#123;ngay&#125;, &#123;gio&#125;. Tránh emoji nếu shop yêu cầu giọng văn nghiêm túc.
                  </span>
                </div>

                {/* Live Preview Container (Green Container) */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-900 text-xs font-medium leading-relaxed">
                  <strong>Xem trước:</strong> {birthdayTemplate.replace('{ten}', 'Chị Lan').replace('{phone}', '0901234567').replace('{ngay}', '03/08/2026').replace('{gio}', '22:18')}
                </div>

                {/* Grid 3 inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Giờ gửi (0-23)</label>
                    <select
                      value={birthdaySendHour}
                      onChange={(e) => setBirthdaySendHour(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="8:00">8:00</option>
                      <option value="9:00">9:00</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block">Job quét mỗi 20 phút, chỉ gửi trong khung giờ này.</span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Lọc năm sinh từ</label>
                    <input
                      type="text"
                      value={birthdayMinYear}
                      onChange={(e) => setBirthdayMinYear(e.target.value)}
                      placeholder="vd 1991 (trống = không lọc)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Đến năm sinh</label>
                    <input
                      type="text"
                      value={birthdayMaxYear}
                      onChange={(e) => setBirthdayMaxYear(e.target.value)}
                      placeholder="vd 2002 (trống = không lọc)"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>
                </div>

                {/* Account Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Phạm vi tài khoản Zalo <span className="text-slate-400 font-normal">(không tick = áp dụng tất cả)</span>
                  </label>
                  <div className="space-y-1.5">
                    {accountsList.map((acc) => {
                      const isChecked = birthdaySelectedAccounts.includes(acc.name);
                      return (
                        <label key={acc.id} className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setBirthdaySelectedAccounts(birthdaySelectedAccounts.filter((a) => a !== acc.name));
                              } else {
                                setBirthdaySelectedAccounts([...birthdaySelectedAccounts, acc.name]);
                              }
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>👤 {acc.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Image Uploader */}
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Ảnh đính kèm <span className="text-slate-400 font-normal">(không bắt buộc — gửi kèm SAU lời chúc, Tối đa 5MB/ảnh)</span>
                  </label>
                  <button className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-500" /> Thêm ảnh
                  </button>
                </div>

                {/* Blue Status Banner */}
                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-primary-700 text-xs font-bold">
                  👥 Có 0 khách có ngày sinh thoả điều kiện (cả năm) — trong đó 0 khách sinh nhật hôm nay.
                </div>

                {/* Submit Row */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleSaveBirthdayConfig}
                      className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Lưu cấu hình
                    </button>
                    <button className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer">
                      ▶ Chạy ngay (gửi luôn hôm nay)
                    </button>
                  </div>

                  <button className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-xs font-bold hover:bg-slate-100 cursor-pointer">
                    🚀 Gửi thử / Chọn khách
                  </button>
                </div>

                <span className="text-[11px] text-slate-400 block italic">
                  🚀 Gửi thử nội dung đang soạn tới khách (có lọc theo tài khoản / nhãn / giai đoạn).
                </span>
              </div>

              {/* Right Column: Status & Rules (4 Cols) */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Clock className="w-4 h-4 text-primary-500" /> Hôm nay
                </h4>

                <p className="text-xs font-bold text-slate-700">
                  Có <span className="text-primary-600 font-extrabold">0</span> khách sinh nhật hôm nay (khớp bộ lọc, chưa gửi năm nay).
                </p>

                <div className="space-y-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed font-medium">
                  <div>• Cần ZaloBridge đang chạy để gửi tin.</div>
                  <div>• Mỗi KH chỉ nhận 1 lần/năm.</div>
                  <div>• Tôn trọng giới hạn chống khoá (Anti-ban).</div>
                  <div>• Chỉ gửi cho KH có hội thoại 1-1 trên Zalo.</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL 1: THÊM QUY TẮC FOLLOW-UP ================= */}
      {isFollowUpModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[760px] w-full p-6 space-y-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary-500" /> Thêm quy tắc follow-up
              </h3>
              <button
                onClick={() => setIsFollowUpModalOpen(false)}
                className="px-3 py-1 rounded-xl border border-slate-200 text-slate-500 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1"
              >
                ✕ Đóng
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <div
                onClick={() => setFollowUpStep(1)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 1
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❶ Thông tin
              </div>
              <div
                onClick={() => setFollowUpStep(2)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 2
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❷ Đối tượng
              </div>
              <div
                onClick={() => setFollowUpStep(3)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 3
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❸ Soạn tin
              </div>
              <div
                onClick={() => setFollowUpStep(4)}
                className={`p-2.5 rounded-xl text-center text-xs font-bold cursor-pointer transition flex items-center justify-center gap-1.5 ${
                  followUpStep === 4
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                ❹ Thời gian & tốc độ
              </div>
            </div>

            {followUpStep === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Tên quy tắc *</label>
                  <input
                    type="text"
                    required
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    placeholder="vd Nhắc báo giá sau 1 ngày"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-primary-500 text-xs font-medium outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tài khoản áp dụng <span className="text-slate-400 font-normal">(tick nhiều TK)</span>
                  </label>
                  <select
                    value={ruleAccount}
                    onChange={(e) => setRuleAccount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value="all">Mọi tài khoản</option>
                    {accountsList.map((acc) => (
                      <option key={acc.id} value={acc.name}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Điều kiện kích hoạt</label>
                  <select
                    value={ruleCondition}
                    onChange={(e) => setRuleCondition(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value="KH nhắn, mình chưa trả lời">KH nhắn, mình chưa trả lời</option>
                    <option value="Đã báo giá quá 24h">Đã báo giá quá 24h</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setIsFollowUpModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                💾 Lưu nháp
              </button>

              <button
                onClick={() => {
                  if (followUpStep < 4) {
                    setFollowUpStep((prev) => (prev + 1) as any);
                  } else {
                    handleSaveFollowUpRule();
                  }
                }}
                className="px-6 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
              >
                <span>{followUpStep === 4 ? 'Hoàn tất' : 'Tiếp'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: MẪU LỜI CHÚC SINH NHẬT (MATCH USER SCREENSHOT EXACTLY) ================= */}
      {isBirthdayTemplatesModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[760px] w-full max-h-[85vh] flex flex-col animate-in zoom-in-95 duration-150 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                🎂 Mẫu lời chúc sinh nhật
              </h3>
              <button
                onClick={() => setIsBirthdayTemplatesModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Grid of 8 Cards (2 cols) */}
            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
              {birthdayTemplatesList.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs hover:shadow-xs transition space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[11px] inline-block border border-purple-100">
                      {tpl.category}
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {tpl.text}
                    </p>
                  </div>

                  <button
                    onClick={() => handleSelectBirthdayTemplate(tpl.text)}
                    className="w-full py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition cursor-pointer shadow-xs"
                  >
                    Dùng mẫu này
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
