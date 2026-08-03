'use client';

import React, { useState, useRef, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  Search, CheckCheck, Pin, Image, FileText, Link2, X,
  Smile, Paperclip, Type, MoreHorizontal, SendHorizontal,
  Users, Info, Tag, ChevronDown, Check, Layers, Sparkles,
} from 'lucide-react';

const accounts = [
  { id: 'all', name: 'Tất cả tài khoản', type: 'all', count: 11, subCount: 3, avatar: null, color: 'bg-primary-500' },
  { id: 'zalo-1', name: 'Nguyen Thi Ha', type: 'zalo', phone: '+84346...', status: 'online', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'fb-1', name: 'Trang của Thiện', type: 'facebook', idNum: '#47', status: 'online', avatar: 'T', color: 'bg-blue-500' },
  { id: 'tele-1', name: 'Chí Thiện 🔥', type: 'telegram', phone: '849...', unread: 11, status: 'online', avatar: 'C', color: 'bg-amber-500' },
];

const tagsList = [
  { id: 'any', label: 'Có nhãn (mọi)', color: 'bg-slate-400', icon: Layers },
  { id: 'quoted', label: 'Đã báo giá', color: 'bg-amber-500' },
  { id: 'closed', label: 'Đã chốt', color: 'bg-emerald-500' },
  { id: 'contacted', label: 'Đã liên hệ', color: 'bg-cyan-500' },
  { id: 'new', label: 'Khách mới', color: 'bg-blue-500' },
  { id: 'lost', label: 'Mất', color: 'bg-red-500' },
  { id: 'vip', label: 'VIP', color: 'bg-purple-500' },
];

const conversations = [
  { id: 1, name: 'Chí Thiện', avatar: 'C', color: 'bg-amber-500', platform: 'telegram', accountId: 'tele-1', lastMsg: 'BÁO CÁO TỔNG KẾT SMTP...', time: '849...', unread: 0, pinned: true, tags: ['closed', 'vip'] },
  { id: 2, name: 'Cold Signals + VIP', avatar: 'CV', color: 'bg-violet-500', platform: 'telegram', accountId: 'tele-1', lastMsg: 'Kênh vĩ mô cực lực...', time: '2 ngày', unread: 0, tags: ['vip'] },
  { id: 3, name: 'Gold Analysis Cia...', avatar: 'GC', color: 'bg-emerald-500', platform: 'telegram', accountId: 'tele-1', lastMsg: '', time: '2 ngày', unread: 0, tags: ['quoted'] },
  { id: 4, name: 'Viformy - notice', avatar: 'V', color: 'bg-primary-500', platform: 'telegram', accountId: 'tele-1', lastMsg: 'BÁO CÁO TỔNG KẾT SMTP...', time: '2 ngày', unread: 0, tags: ['new'] },
  { id: 5, name: 'VIP EX + Private', avatar: 'VP', color: 'bg-red-500', platform: 'telegram', accountId: 'tele-1', lastMsg: 'VIP FOREX Ngày 27/7/2026 1...', time: '2 ngày', unread: 0, tags: ['vip'] },
  { id: 6, name: 'EX - VIP Hàng M...', avatar: 'EM', color: 'bg-emerald-500', platform: 'telegram', accountId: 'tele-1', lastMsg: 'VIP FOREX Ngày 27/7/2026 1...', time: '2 ngày', unread: 2, tags: ['closed'] },
  { id: 7, name: 'Hatena - DEV', avatar: 'HD', color: 'bg-orange-500', platform: 'zalo', accountId: 'zalo-1', lastMsg: 'CẢNH BÁO TIẾN ĐỘ IDEA...', time: '2 ngày', unread: 0, tags: ['contacted'] },
  { id: 8, name: 'Mind Maker C...', avatar: 'MC', color: 'bg-blue-500', platform: 'facebook', accountId: 'fb-1', lastMsg: 'XAUUSD - Nhìn 10 phút...', time: '2 ngày', unread: 0, tags: [] },
  { id: 9, name: 'Apakoh Beta ...', avatar: 'AN', color: 'bg-violet-500', platform: 'zalo', accountId: 'zalo-1', lastMsg: 'ĐƠN HÀNG MỚI #56492...', time: '3 ngày', unread: 2, tags: ['new'] },
  { id: 10, name: 'Apakoh Beta - Notice', avatar: 'AN', color: 'bg-emerald-500', platform: 'telegram', accountId: 'tele-1', lastMsg: '', time: '3 ngày', unread: 0, tags: [] },
];

const messages: { id: number; direction: 'inbound' | 'outbound'; time: string; content: string }[] = [
  { id: 1, direction: 'inbound', time: '11:35 29/07', content: 'BÁO CÁO TỔNG KẾT SMTP HÀNG NGÀY\n\nTrạng thái: HEALTHY / AN TOÀN\n• Email: viformy@gmail.com\n• Đã gửi: 1 | Còn lại: 499\n• Mức dùng: 0.2%\n\nChi tiết định dạng HTML đã được gửi về Gmail của bạn.' },
  { id: 2, direction: 'inbound', time: '11:35 30/07', content: 'BÁO CÁO TỔNG KẾT SMTP HÀNG NGÀY\n\nTrạng thái: HEALTHY / AN TOÀN\n• Email: viformy@gmail.com\n• Đã gửi: 1 | Còn lại: 499\n• Mức dùng: 0.2%\n\nChi tiết định dạng HTML đã được gửi về Gmail của bạn.' },
  { id: 3, direction: 'inbound', time: '11:35 31/07', content: 'BÁO CÁO TỔNG KẾT SMTP HÀNG NGÀY\n\nTrạng thái: HEALTHY / AN TOÀN\n• Email: viformy@gmail.com\n• Đã gửi: 0 | Còn lại: 500\n• Mức dùng: 0.0%\n\nChi tiết định dạng HTML đã được gửi về Gmail của bạn.' },
];

const quickReplyChips = ['/camon', '/chao', '/diachi'];

const platformLabel: Record<string, { bg: string; text: string; label: string }> = {
  zalo: { bg: 'bg-green-100', text: 'text-green-700', label: 'Zalo' },
  telegram: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Telegram' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook' },
};

export default function InboxPage() {
  const [selectedConv, setSelectedConv] = useState(4);
  const [activeTab, setActiveTab] = useState('all');
  const [messageInput, setMessageInput] = useState('');

  // Dropdown states
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('tele-1');

  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  const accountRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountDropdownOpen(false);
      }
      if (tagRef.current && !tagRef.current.contains(event.target as Node)) {
        setTagDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedAccount = accounts.find(a => a.id === selectedAccountId) || accounts[3];

  const tabs = [
    { id: 'all', label: 'Tất cả' },
    { id: 'unread', label: 'Chưa đọc' },
    { id: 'unreplied', label: 'Chưa trả lời' },
    { id: 'pinned', label: 'Ghim' },
    { id: 'group', label: 'Nhóm' },
    { id: 'other', label: 'Khác' },
  ];

  const toggleTag = (id: string) => {
    if (selectedTagIds.includes(id)) {
      setSelectedTagIds(selectedTagIds.filter(t => t !== id));
    } else {
      setSelectedTagIds([...selectedTagIds, id]);
    }
  };

  const selectedConvData = conversations.find(c => c.id === selectedConv);

  return (
    <>
      <Topbar title="Hộp thư" />
      <div className="flex flex-1 overflow-hidden">
        {/* Left — Conversation List */}
        <div className="w-[320px] border-r border-slate-200 flex flex-col bg-white shrink-0 select-none">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span className="font-bold text-sm text-slate-800">
              Hộp thư <span className="text-slate-400 font-medium">(43)</span>
            </span>
            <div className="flex gap-1">
              <button className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer">
                <CheckCheck className="w-4 h-4" />
              </button>
              <button className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer">
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-slate-100">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition ${activeTab === tab.id
                    ? 'bg-primary-500 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-slate-100'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tag Filter Button & Dropdown (Lọc theo nhãn) */}
          <div className="px-3 py-2 border-b border-slate-100 relative" ref={tagRef}>
            <button
              onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition ${selectedTagIds.length > 0
                  ? 'border-primary-400 bg-primary-50 text-primary-600'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
            >
              <Tag className="w-3.5 h-3.5 text-amber-500" />
              <span>
                {selectedTagIds.length > 0
                  ? `Nhãn (${selectedTagIds.length})`
                  : 'Nhãn...'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Tag Filter Popup Menu (Image 3) */}
            {tagDropdownOpen && (
              <div className="absolute left-3 top-11 w-[220px] bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="space-y-1 max-h-[220px] overflow-y-auto pr-1">
                  {tagsList.map(tag => {
                    const isChecked = selectedTagIds.includes(tag.id);
                    return (
                      <label
                        key={tag.id}
                        onClick={() => toggleTag(tag.id)}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer text-xs font-semibold text-slate-700 transition"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => { }}
                          className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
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
                    Bỏ lọc nhãn
                  </button>
                  <button
                    onClick={() => setTagDropdownOpen(false)}
                    className="px-3 py-1.5 bg-primary-500 text-white rounded-lg text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-sm"
                  >
                    Áp dụng
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Account Selector Bar & Dropdown (Lọc theo tài khoản - Image 2) */}
          <div className="p-3 border-b border-slate-100 relative" ref={accountRef}>
            <div
              onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
              className="flex items-center justify-between p-2.5 rounded-xl border border-primary-200 bg-primary-50/50 hover:bg-primary-50 cursor-pointer transition shadow-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {selectedAccount.avatar ? (
                  <div className={`w-7 h-7 rounded-full ${selectedAccount.color} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                    {selectedAccount.avatar}
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-xs text-slate-800 truncate">
                    {selectedAccount.name}
                  </span>
                  {selectedAccount.phone && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      {selectedAccount.phone}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {selectedAccount.status === 'online' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                )}
                {selectedAccount.unread && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {selectedAccount.unread}
                  </span>
                )}
                <ChevronDown className="w-4 h-4 text-primary-500" />
              </div>
            </div>

            {/* Account Selector Popup Dropdown (Image 2) */}
            {accountDropdownOpen && (
              <div className="absolute left-3 right-3 top-16 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="space-y-1">
                  {accounts.map(acc => {
                    const isSelected = selectedAccountId === acc.id;
                    return (
                      <div
                        key={acc.id}
                        onClick={() => {
                          setSelectedAccountId(acc.id);
                          setAccountDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition ${isSelected
                            ? 'bg-primary-50 text-primary-600 font-bold'
                            : 'hover:bg-slate-50 text-slate-700'
                          }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {acc.avatar ? (
                            <div className={`w-7 h-7 rounded-full ${acc.color} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                              {acc.avatar}
                            </div>
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                              <Layers className="w-4 h-4" />
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold truncate">{acc.name}</span>
                            {(acc.phone || acc.idNum) && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                {acc.phone || acc.idNum}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {acc.count !== undefined && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                              {acc.count}
                            </span>
                          )}
                          {acc.subCount !== undefined && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold flex items-center justify-center">
                              {acc.subCount}
                            </span>
                          )}
                          {acc.status === 'online' && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          )}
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
            {conversations.map(conv => (
              <div
                key={conv.id}
                onClick={() => setSelectedConv(conv.id)}
                className={`flex items-start gap-3 px-3 py-2.5 cursor-pointer transition border-l-3 ${selectedConv === conv.id
                    ? 'bg-primary-50 border-l-primary-500'
                    : 'border-l-transparent hover:bg-slate-50'
                  }`}
              >
                <div className={`w-9 h-9 rounded-full ${conv.color} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                  {conv.avatar}
                </div>
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1">
                    <span className="font-bold text-xs text-slate-800 truncate">{conv.name}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">{conv.lastMsg}</p>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    {(() => {
                      const p = platformLabel[conv.platform];
                      return p ? (
                        <span className={`${p.bg} ${p.text} text-[9px] font-semibold px-1.5 py-0.5 rounded`}>
                          {p.label}
                        </span>
                      ) : null;
                    })()}
                    {conv.tags.map(tagId => {
                      const tagObj = tagsList.find(t => t.id === tagId);
                      return tagObj ? (
                        <span key={tagId} className={`w-2 h-2 rounded-full ${tagObj.color}`} title={tagObj.label} />
                      ) : null;
                    })}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] text-slate-400">{conv.time}</span>
                  {conv.unread > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {conv.unread}
                    </span>
                  )}
                  {conv.pinned && <Pin className="w-3 h-3 text-slate-300" />}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center — Chat */}
        <div className="flex-1 flex flex-col bg-slate-50 min-w-0">
          <div className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-bold">V</div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-800">{selectedConvData?.name || 'Viformy - notice'}</span>
                  <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary-600 text-[10px] font-bold">Chí Thiện</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-bold flex items-center gap-0.5"><Users className="w-2.5 h-2.5" /> Nhóm</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><Search className="w-4 h-4" /></button>
              <button className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><Info className="w-4 h-4" /></button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map(msg => (
              <div key={msg.id} className={`max-w-[70%] ${msg.direction === 'outbound' ? 'self-end' : ''}`}>
                <div className="text-[10px] text-slate-400 mb-1 italic">Entry VIP - {msg.time}</div>
                <div className={`px-4 py-3 rounded-xl text-xs leading-relaxed whitespace-pre-line ${msg.direction === 'outbound' ? 'bg-primary-500 text-white font-medium' : 'bg-white text-slate-700 border border-slate-100 shadow-xs'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2 px-5 pt-2">
            {quickReplyChips.map((chip, i) => (
              <button key={i} className="px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-600 border border-primary-200 hover:bg-primary-500 hover:text-white transition cursor-pointer">
                {chip}
              </button>
            ))}
          </div>

          <div className="px-5 py-3 bg-white border-t border-slate-200">
            <div className="flex gap-1 mb-2">
              <button className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><Smile className="w-4 h-4" /></button>
              <button className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><Paperclip className="w-4 h-4" /></button>
              <button className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><Type className="w-4 h-4" /></button>
              <button className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><MoreHorizontal className="w-4 h-4" /></button>
            </div>
            <div className="flex gap-2 items-center">
              <input type="text" value={messageInput} onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Nhập tin nhắn... (Enter để gửi)"
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition" />
              <button className="w-10 h-10 rounded-full bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 transition cursor-pointer shadow-md">
                <SendHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right — Info */}
        <div className="w-[280px] border-l border-slate-200 bg-white shrink-0 overflow-y-auto">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <span className="font-bold text-xs text-slate-800">Thông tin hội thoại</span>
            <button className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <div className="flex flex-col items-center py-6">
            <div className="w-16 h-16 rounded-full bg-primary-500 flex items-center justify-center text-white text-xl font-bold">V</div>
            <h3 className="font-bold text-sm text-slate-800 mt-3">{selectedConvData?.name || 'Viformy - notice'}</h3>
          </div>
          <div className="flex justify-center gap-2 pb-3 border-b border-slate-200 px-4">
            {[Info, FileText, Users, Type, X].map((Icon, idx) => (
              <button key={idx} className={`w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer transition ${idx === 0 ? 'bg-primary-50 border border-primary-200 text-primary-500' : 'text-slate-400 hover:bg-slate-100'}`}>
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Phụ trách:</span>
              <span className="text-slate-500 font-semibold">— Chưa gán NV</span>
            </div>
          </div>
          {[
            { Icon: Image, label: 'Ảnh/Video', count: 0 },
            { Icon: FileText, label: 'File', count: 0 },
            { Icon: Link2, label: 'Link', count: 0 },
          ].map(({ Icon, label, count }, idx) => (
            <div key={idx} className="px-4 py-3 border-b border-slate-50">
              <div className="flex justify-between items-center text-xs">
                <span className="flex items-center gap-2 font-bold text-slate-600"><Icon className="w-4 h-4 text-slate-400" /> {label}</span>
                <span className="text-slate-400 font-mono">{count}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Chưa có</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
