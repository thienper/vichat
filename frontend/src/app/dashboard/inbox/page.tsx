'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  Search, CheckCheck, Pin, Image as ImageIcon, FileText, Link2, X,
  Smile, Paperclip, Type, MoreHorizontal, SendHorizontal,
  Users, Info, Tag, ChevronDown, Check, Layers, Sparkles, Loader2,
} from 'lucide-react';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import {
  FrontendInboxService,
  ConversationItem,
  MessageItem,
} from '@/services/inbox.service';

const tagsList = [
  { id: 'any', label: 'Có nhãn (mọi)', color: 'bg-slate-400', icon: Layers },
  { id: 'quoted', label: 'Đã báo giá', color: 'bg-amber-500' },
  { id: 'closed', label: 'Đã chốt', color: 'bg-emerald-500' },
  { id: 'contacted', label: 'Đã liên hệ', color: 'bg-cyan-500' },
  { id: 'new', label: 'Khách mới', color: 'bg-blue-500' },
  { id: 'lost', label: 'Mất', color: 'bg-red-500' },
  { id: 'vip', label: 'VIP', color: 'bg-purple-500' },
];

const quickReplyChips = ['/camon', '/chao', '/diachi'];

const platformLabel: Record<string, { bg: string; text: string; label: string; color: string }> = {
  zalo: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Zalo', color: 'bg-emerald-500' },
  telegram: { bg: 'bg-sky-100', text: 'text-sky-700', label: 'Telegram', color: 'bg-sky-500' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook', color: 'bg-indigo-500' },
};

export default function InboxPage() {
  // Accounts / Channels State
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);

  // Conversations State
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);

  // Messages State
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Tags Filter State
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  // Refs
  const accountRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Tải danh sách kênh chat đã kết nối
  const loadChannels = useCallback(async () => {
    try {
      const data = await ChannelService.getChannels();
      setChannels(data);
    } catch (err) {
      console.error('Lỗi khi tải danh sách kênh:', err);
    }
  }, []);

  // Tải danh sách cuộc hội thoại
  const loadConversations = useCallback(async () => {
    setLoadingConvs(true);
    try {
      const data = await FrontendInboxService.getConversations(
        selectedAccountId,
        activeTab,
        searchQuery,
      );
      setConversations(data);

      if (data.length > 0 && !selectedConvId) {
        setSelectedConvId(data[0].id);
      }
    } catch (err) {
      console.error('Lỗi khi tải cuộc hội thoại:', err);
    } finally {
      setLoadingConvs(false);
    }
  }, [selectedAccountId, activeTab, searchQuery, selectedConvId]);

  // Tải lịch sử tin nhắn khi chọn hội thoại
  const loadMessages = useCallback(async (convId: string) => {
    setLoadingMessages(true);
    try {
      const data = await FrontendInboxService.getMessages(convId);
      setMessages(data);
    } catch (err) {
      console.error('Lỗi khi tải tin nhắn:', err);
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (selectedConvId) {
      loadMessages(selectedConvId);
    } else {
      setMessages([]);
    }
  }, [selectedConvId, loadMessages]);

  // Auto scroll xuống tin nhắn mới nhất
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Polling tự động làm mới tin nhắn mỗi 3 giây
  useEffect(() => {
    const interval = setInterval(() => {
      if (selectedConvId) {
        FrontendInboxService.getMessages(selectedConvId).then((data) => {
          if (data.length !== messages.length) {
            setMessages(data);
          }
        });
      }
      loadConversations();
    }, 3000);
    return () => clearInterval(interval);
  }, [selectedConvId, messages.length, loadConversations]);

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

  // Xử lý gửi tin nhắn
  const handleSendMessage = async (mediaUrl?: string) => {
    if (!selectedConvId) return;
    const content = messageInput.trim();
    if (!content && !mediaUrl) return;

    setSending(true);
    try {
      const newMsg = await FrontendInboxService.sendMessage(selectedConvId, content, mediaUrl);
      setMessages((prev) => [...prev, newMsg]);
      setMessageInput('');
      loadConversations();
    } catch (err: any) {
      alert(err?.message || 'Không thể gửi tin nhắn');
    } finally {
      setSending(false);
    }
  };

  // Xử lý upload file/ảnh lên Cloudflare R2
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedConvId) return;

    setUploadingFile(true);
    try {
      const res = await FrontendInboxService.uploadMedia(file);
      await handleSendMessage(res.mediaUrl);
    } catch (err: any) {
      alert(err?.message || 'Không thể tải file lên Cloudflare R2');
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const selectedAccount = selectedAccountId === 'all'
    ? { id: 'all', name: 'Tất cả tài khoản', platform: 'all', count: channels.length, avatar: null }
    : channels.find((c) => c.id === selectedAccountId) || { id: 'all', name: 'Tất cả tài khoản', platform: 'all', count: channels.length, avatar: null };

  const selectedConvData = conversations.find((c) => c.id === selectedConvId);
  const mediaMessages = messages.filter((m) => !!m.mediaUrl);

  const tabs = [
    { id: 'all', label: 'Tất cả' },
    { id: 'unread', label: 'Chưa đọc' },
    { id: 'unreplied', label: 'Chưa trả lời' },
    { id: 'pinned', label: 'Ghim' },
  ];

  return (
    <>
      <Topbar title="Hộp thư" />
      <div className="flex flex-1 overflow-hidden">
        {/* Hidden File Input for R2 Upload */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
        />

        {/* Left — Conversation List */}
        <div className="w-[320px] border-r border-slate-200 flex flex-col bg-white shrink-0 select-none">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span className="font-bold text-sm text-slate-800">
              Hộp thư <span className="text-slate-400 font-medium">({conversations.length})</span>
            </span>
            <div className="flex gap-1">
              <button
                onClick={loadConversations}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
                title="Làm mới"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="px-3 py-2 border-b border-slate-100">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm hội thoại..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-100 transition"
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-slate-100">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer transition ${
                  activeTab === tab.id
                    ? 'bg-primary-500 text-white shadow-xs'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Account Selector Bar & Dropdown */}
          <div className="p-3 border-b border-slate-100 relative" ref={accountRef}>
            <div
              onClick={() => setAccountDropdownOpen(!accountDropdownOpen)}
              className="flex items-center justify-between p-2.5 rounded-xl border border-primary-200 bg-primary-50/50 hover:bg-primary-50 cursor-pointer transition shadow-2xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {(selectedAccount as any).avatarUrl ? (
                  <img
                    src={(selectedAccount as any).avatarUrl}
                    alt={selectedAccount.name}
                    className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {selectedAccount.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-xs text-slate-800 truncate">
                    {selectedAccount.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {selectedAccountId === 'all' ? `Kênh: ${channels.length}` : (selectedAccount as any).platform}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ChevronDown className="w-4 h-4 text-primary-500" />
              </div>
            </div>

            {/* Account Selector Popup Dropdown */}
            {accountDropdownOpen && (
              <div className="absolute left-3 right-3 top-16 bg-white rounded-xl shadow-xl border border-slate-200 p-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  <div
                    onClick={() => {
                      setSelectedAccountId('all');
                      setAccountDropdownOpen(false);
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition ${
                      selectedAccountId === 'all'
                        ? 'bg-primary-50 text-primary-600 font-bold'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0">
                        <Layers className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-bold truncate">Tất cả tài khoản</span>
                    </div>
                    {selectedAccountId === 'all' && (
                      <Check className="w-4 h-4 text-primary-500" strokeWidth={2.5} />
                    )}
                  </div>

                  {channels.map((acc) => {
                    const isSelected = selectedAccountId === acc.id;
                    const pf = platformLabel[acc.platform] || {
                      bg: 'bg-slate-100',
                      text: 'text-slate-700',
                      label: acc.platform,
                      color: 'bg-slate-500',
                    };

                    return (
                      <div
                        key={acc.id}
                        onClick={() => {
                          setSelectedAccountId(acc.id);
                          setAccountDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between p-2.5 rounded-lg cursor-pointer transition ${
                          isSelected
                            ? 'bg-primary-50 text-primary-600 font-bold'
                            : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {acc.avatarUrl ? (
                            <img
                              src={acc.avatarUrl}
                              alt={acc.name}
                              className="w-7 h-7 rounded-full object-cover shrink-0 border border-slate-200"
                            />
                          ) : (
                            <div
                              className={`w-7 h-7 rounded-full ${pf.color} flex items-center justify-center text-white text-xs font-bold shrink-0`}
                            >
                              {acc.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold truncate">{acc.name}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{acc.uid}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`${pf.bg} ${pf.text} text-[9px] font-bold px-1.5 py-0.5 rounded`}>
                            {pf.label}
                          </span>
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
            {loadingConvs ? (
              <div className="flex items-center justify-center py-10 text-slate-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                <span className="text-xs">Đang tải hội thoại...</span>
              </div>
            ) : conversations.length === 0 ? (
              <div className="text-center py-12 text-slate-400 px-4">
                <p className="text-xs font-semibold text-slate-600">Chưa có hội thoại nào</p>
                <p className="text-[11px] text-slate-400 mt-1">Khi khách nhắn tin đến Zalo/Telegram, cuộc hội thoại sẽ tự động xuất hiện ở đây.</p>
              </div>
            ) : (
              conversations.map((conv) => {
                const pf = platformLabel[conv.platform] || {
                  bg: 'bg-slate-100',
                  text: 'text-slate-700',
                  label: conv.platform,
                  color: 'bg-slate-500',
                };
                const title = conv.customer?.name || conv.title || 'Khách hàng';
                const avatarUrl = conv.customer?.avatarUrl;
                const avatarLetter = title.charAt(0).toUpperCase();

                return (
                  <div
                    key={conv.id}
                    onClick={() => setSelectedConvId(conv.id)}
                    className={`flex items-start gap-3 px-3 py-2.5 cursor-pointer transition border-l-3 ${
                      selectedConvId === conv.id
                        ? 'bg-primary-50 border-l-primary-500'
                        : 'border-l-transparent hover:bg-slate-50'
                    }`}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={title}
                        className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 shadow-2xs"
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-full ${pf.color} flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-2xs`}
                      >
                        {avatarLetter}
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-xs text-slate-800 truncate">{title}</span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{conv.lastMessageText || 'Chưa có tin nhắn'}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`${pf.bg} ${pf.text} text-[9px] font-semibold px-1.5 py-0.5 rounded`}>
                          {pf.label}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="text-[10px] text-slate-400">
                        {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Center — Chat Screen */}
        <div className="flex-1 flex flex-col bg-slate-50 min-w-0">
          {/* Chat Header */}
          <div className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-slate-200">
            {selectedConvData ? (
              <div className="flex items-center gap-3">
                {selectedConvData.customer?.avatarUrl ? (
                  <img
                    src={selectedConvData.customer.avatarUrl}
                    alt={selectedConvData.title || ''}
                    className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-bold">
                    {(selectedConvData.customer?.name || selectedConvData.title || 'K').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-800">
                      {selectedConvData.customer?.name || selectedConvData.title || 'Khách hàng'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary-600 text-[10px] font-bold">
                      {selectedConvData.platform}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm font-semibold text-slate-500">Chọn cuộc hội thoại để bắt đầu chat</div>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {loadingMessages ? (
              <div className="flex items-center justify-center py-12 text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                <span className="text-xs">Đang tải lịch sử tin nhắn...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Sparkles className="w-10 h-10 text-slate-300 stroke-[1.5] mb-2" />
                <p className="text-sm font-medium text-slate-600">Chưa có tin nhắn nào</p>
                <p className="text-xs text-slate-400">Gửi tin nhắn đầu tiên cho khách hàng bên dưới.</p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`max-w-[70%] ${msg.direction === 'outbound' ? 'self-end ml-auto' : 'self-start mr-auto'}`}
                >
                  <div className="text-[10px] text-slate-400 mb-1 italic">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>

                  {msg.mediaUrl ? (
                    <div className="space-y-1.5">
                      <img
                        src={msg.mediaUrl}
                        alt="Media Attachment"
                        className="max-w-xs max-h-60 rounded-xl object-cover border border-slate-200 shadow-xs cursor-pointer"
                        onClick={() => window.open(msg.mediaUrl!, '_blank')}
                      />
                      {msg.content && (
                        <div
                          className={`px-4 py-3 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                            msg.direction === 'outbound'
                              ? 'bg-primary-500 text-white font-medium shadow-sm'
                              : 'bg-white text-slate-700 border border-slate-200 shadow-2xs'
                          }`}
                        >
                          {msg.content}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      className={`px-4 py-3 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                        msg.direction === 'outbound'
                          ? 'bg-primary-500 text-white font-medium shadow-sm'
                          : 'bg-white text-slate-700 border border-slate-200 shadow-2xs'
                      }`}
                    >
                      {msg.content}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Reply Chips */}
          <div className="flex gap-2 px-5 pt-2">
            {quickReplyChips.map((chip, i) => (
              <button
                key={i}
                onClick={() => setMessageInput(chip)}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary-600 border border-primary-200 hover:bg-primary-500 hover:text-white transition cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Message Input Box */}
          <div className="px-5 py-3 bg-white border-t border-slate-200">
            <div className="flex gap-1 mb-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFile}
                className="w-7 h-7 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer transition"
                title="Đính kèm Ảnh/File (Upload lên Cloudflare R2)"
              >
                {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin text-primary-500" /> : <Paperclip className="w-4 h-4 text-slate-500" />}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingFile}
                className="w-7 h-7 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer transition"
                title="Gửi hình ảnh"
              >
                <ImageIcon className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                disabled={!selectedConvId || sending}
                placeholder={selectedConvId ? 'Nhập tin nhắn... (Enter để gửi)' : 'Chọn một cuộc hội thoại để chat'}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition disabled:opacity-50"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={!selectedConvId || sending || (!messageInput.trim() && !uploadingFile)}
                className="w-10 h-10 rounded-full bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 transition cursor-pointer shadow-md disabled:opacity-40"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <SendHorizontal className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Right — Customer Info Sidebar */}
        <div className="w-[280px] border-l border-slate-200 bg-white shrink-0 overflow-y-auto">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <span className="font-bold text-xs text-slate-800">Thông tin hội thoại</span>
          </div>
          {selectedConvData?.customer ? (
            <>
              <div className="flex flex-col items-center py-6 border-b border-slate-100">
                {selectedConvData.customer.avatarUrl ? (
                  <img
                    src={selectedConvData.customer.avatarUrl}
                    alt={selectedConvData.customer.name || ''}
                    className="w-16 h-16 rounded-full object-cover border border-slate-200 shadow-sm"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-primary-500 flex items-center justify-center text-white text-xl font-bold">
                    {(selectedConvData.customer.name || 'K').charAt(0).toUpperCase()}
                  </div>
                )}
                <h3 className="font-bold text-sm text-slate-800 mt-3">
                  {selectedConvData.customer.name || 'Khách hàng'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold mt-1">
                  Nền tảng: {selectedConvData.platform}
                </span>
                {selectedConvData.customer.phone && (
                  <span className="text-xs text-slate-500 font-mono mt-1">
                    SĐT: {selectedConvData.customer.phone}
                  </span>
                )}
              </div>

              <div className="px-4 py-3 border-b border-slate-100 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">UID Khách:</span>
                  <span className="text-slate-700 font-mono text-[11px] truncate max-w-[140px]">
                    {selectedConvData.customer.remoteId || '—'}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Giai đoạn CRM:</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 text-[10px] font-bold">
                    {selectedConvData.customer.pipelineStage || 'Mới'}
                  </span>
                </div>
              </div>

              {/* Attachments Section */}
              {[
                { Icon: ImageIcon, label: 'Ảnh/Video', count: mediaMessages.length },
                { Icon: FileText, label: 'File đính kèm', count: 0 },
                { Icon: Link2, label: 'Link', count: 0 },
              ].map(({ Icon, label, count }, idx) => (
                <div key={idx} className="px-4 py-3 border-b border-slate-50">
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center gap-2 font-bold text-slate-600">
                      <Icon className="w-4 h-4 text-slate-400" /> {label}
                    </span>
                    <span className="text-slate-400 font-mono">{count}</span>
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="text-center py-10 text-slate-400 px-4">
              <Info className="w-8 h-8 text-slate-300 mx-auto mb-1 stroke-[1.5]" />
              <p className="text-xs font-semibold text-slate-600">Chưa chọn khách hàng</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
