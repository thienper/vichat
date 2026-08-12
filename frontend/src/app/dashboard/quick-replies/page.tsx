'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  QuickReplyService, QuickReply, CategoryTemplates, IndustryTemplate,
} from '@/services/quick-reply.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import {
  Briefcase, ChevronDown, ChevronUp, Plus, Edit3, Trash2, Check,
  Globe, ShoppingBag, Shirt, Coffee, Home, Sparkles, Key, GraduationCap,
  Loader2, AlertCircle, X,
} from 'lucide-react';

// ─── Platform badge colors ─────────────────────────────────────────────────────
const platformColor: Record<string, string> = {
  zalo: 'bg-blue-500',
  facebook: 'bg-indigo-600',
  telegram: 'bg-sky-500',
  youtube: 'bg-red-500',
};

const platformLabel: Record<string, string> = {
  zalo: 'Z',
  facebook: 'F',
  telegram: 'TG',
  youtube: 'YT',
};

// ─── Icon map ─────────────────────────────────────────────────────────────────

const categoryIconMap: Record<string, React.ReactNode> = {
  common: <Globe className="w-4 h-4 text-blue-500" />,
  retail: <ShoppingBag className="w-4 h-4 text-amber-500" />,
  fashion: <Shirt className="w-4 h-4 text-pink-500" />,
  fnb: <Coffee className="w-4 h-4 text-emerald-500" />,
  realestate: <Home className="w-4 h-4 text-indigo-500" />,
  spa: <Sparkles className="w-4 h-4 text-violet-500" />,
  furniture: <Key className="w-4 h-4 text-orange-500" />,
  education: <GraduationCap className="w-4 h-4 text-cyan-500" />,
};

// ─── Toast component ──────────────────────────────────────────────────────────

function Toast({
  message,
  type,
  onClose,
}: {
  message: string;
  type: 'error' | 'success';
  onClose: () => void;
}) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-lg text-sm font-semibold animate-in fade-in slide-in-from-bottom-3 duration-200 ${
        type === 'error'
          ? 'bg-red-600 text-white'
          : 'bg-emerald-600 text-white'
      }`}
    >
      {type === 'error' ? (
        <AlertCircle className="w-4 h-4 shrink-0" />
      ) : (
        <Check className="w-4 h-4 shrink-0" />
      )}
      <span>{message}</span>
      <button onClick={onClose} className="ml-1 hover:opacity-80 cursor-pointer">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function QuickRepliesPage() {
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isLibraryExpanded, setIsLibraryExpanded] = useState(false);

  // Toast state
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' } | null>(null);

  // Categories & Templates
  const categories = QuickReplyService.getIndustryCategories();
  const [selectedCatId, setSelectedCatId] = useState<string>('common');

  // Form States
  const [shortcut, setShortcut] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scope, setScope] = useState<'shop' | 'personal'>('shop');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const libraryRef = useRef<HTMLDivElement>(null);

  // ── Helpers ──────────────────────────────────────────────────────────────────

  const showToast = useCallback((message: string, type: 'error' | 'success') => {
    setToast({ message, type });
  }, []);

  const loadQuickReplies = useCallback(async () => {
    setLoading(true);
    try {
      const [data, ch] = await Promise.all([
        QuickReplyService.getQuickReplies(),
        ChannelService.getChannels(),
      ]);
      setQuickReplies(data);
      setChannels(ch);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể tải danh sách trả lời nhanh.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadQuickReplies();
  }, [loadQuickReplies]);

  // Reset form về trạng thái tạo mới
  const resetForm = () => {
    setShortcut('');
    setTitle('');
    setContent('');
    setScope('shop');
    setSelectedChannels([]);
    setEditingId(null);
  };

  // Insert variable vào textarea content
  const insertVariable = (varStr: string) => {
    setContent((prev) => prev + varStr);
  };

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortcut.trim() || !title.trim() || !content.trim()) return;
    setSubmitting(true);

    try {
      if (editingId) {
        // === CẬP NHẬT ===
        await QuickReplyService.updateQuickReply(editingId, {
          shortcut: shortcut.trim(),
          title: title.trim(),
          content: content.trim(),
          scope,
          channelIds: selectedChannels,
        });
        showToast('Đã cập nhật trả lời nhanh thành công!', 'success');
      } else {
        // === TẠO MỚI ===
        await QuickReplyService.createQuickReply({
          shortcut: shortcut.trim(),
          title: title.trim(),
          content: content.trim(),
          scope,
          channelIds: selectedChannels,
        });
        showToast('Đã thêm trả lời nhanh thành công!', 'success');
      }
      resetForm();
      await loadQuickReplies();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Có lỗi xảy ra. Vui lòng thử lại.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditItem = (item: QuickReply) => {
    setEditingId(item.id);
    setShortcut(item.shortcut);
    setTitle(item.title);
    setContent(item.content);
    setScope(item.scope === 'personal' ? 'personal' : 'shop');
    setSelectedChannels(item.channelIds ?? []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xoá mẫu trả lời nhanh này không?')) return;
    setDeletingId(id);
    try {
      await QuickReplyService.deleteQuickReply(id);
      setQuickReplies((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      showToast('Đã xoá trả lời nhanh.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể xoá. Vui lòng thử lại.';
      showToast(msg, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  // Thêm một template từ thư viện ngành
  const handleAddTemplate = async (tpl: IndustryTemplate) => {
    const exists = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);
    if (exists) {
      showToast(`Shortcut "${tpl.shortcut}" đã tồn tại trong danh sách.`, 'error');
      return;
    }
    setSubmitting(true);
    try {
      const created = await QuickReplyService.createQuickReply({
        shortcut: tpl.shortcut,
        title: tpl.title,
        content: tpl.content,
        scope: 'shop',
        channelIds: [],
      });
      setQuickReplies((prev) => [...prev, created]);
      showToast(`Đã thêm "${tpl.title}"!`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể thêm mẫu. Vui lòng thử lại.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Thêm toàn bộ nhóm template từ thư viện ngành
  const handleAddGroupTemplates = async () => {
    const cat = categories.find((c) => c.id === selectedCatId);
    if (!cat) return;

    const newTemplates = cat.templates.filter(
      (tpl) => !quickReplies.some((qr) => qr.shortcut === tpl.shortcut),
    );

    if (newTemplates.length === 0) {
      showToast('Tất cả mẫu trong nhóm này đã được thêm rồi.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const results = await Promise.allSettled(
        newTemplates.map((tpl) =>
          QuickReplyService.createQuickReply({
            shortcut: tpl.shortcut,
            title: tpl.title,
            content: tpl.content,
            scope: 'shop',
            channelIds: [],
          }),
        ),
      );

      const succeeded = results
        .filter((r): r is PromiseFulfilledResult<QuickReply> => r.status === 'fulfilled')
        .map((r) => r.value);

      if (succeeded.length > 0) {
        setQuickReplies((prev) => [...prev, ...succeeded]);
        showToast(`Đã thêm ${succeeded.length}/${newTemplates.length} mẫu từ nhóm "${cat.name}"!`, 'success');
      } else {
        showToast('Không thể thêm mẫu nào. Vui lòng thử lại.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategoryObj = categories.find((c) => c.id === selectedCatId) || categories[0];

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <>
      <Topbar title="Trả lời nhanh" />

      {/* Toast notification */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-slate-50/50">
        {/* ================= TOP EXPANDABLE TEMPLATE LIBRARY BANNER ================= */}
        <div
          ref={libraryRef}
          className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition-all duration-200"
        >
          {/* Header bar */}
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 bg-white">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-primary-500 flex items-center justify-center font-bold">
                <Briefcase className="w-4 h-4" />
              </div>
              <span className="font-bold text-xs text-slate-800">
                Thư viện mẫu theo ngành nghề —{' '}
                <span className="text-slate-500 font-normal">
                  chọn ngành, bấm + Thêm để đưa mẫu vào danh sách
                </span>
              </span>
            </div>

            <button
              onClick={() => setIsLibraryExpanded(!isLibraryExpanded)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5"
            >
              {isLibraryExpanded ? (
                <>
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                  <span>Thu gọn</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                  <span>Mở thư viện</span>
                </>
              )}
            </button>
          </div>

          {/* Expanded Library Body */}
          {isLibraryExpanded && (
            <div className="p-5 animate-in fade-in zoom-in-99 duration-150">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Category List */}
                <div className="lg:col-span-3 space-y-1 bg-slate-50/60 p-2 rounded-2xl border border-slate-100">
                  {categories.map((cat) => {
                    const isSelected = selectedCatId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCatId(cat.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50/90 text-primary-600 border border-primary-200 shadow-2xs'
                            : 'text-slate-600 hover:bg-white hover:text-slate-900'
                        }`}
                      >
                        {categoryIconMap[cat.id] || <Globe className="w-4 h-4" />}
                        <span className="flex-1 truncate">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Right Category Templates Grid */}
                <div className="lg:col-span-9 space-y-4">
                  {/* Category Header & Add Group Button */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        {selectedCategoryObj.name}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        · {selectedCategoryObj.templates.length} mẫu gợi ý
                      </span>
                    </div>

                    <button
                      onClick={handleAddGroupTemplates}
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                      <span>Thêm cả nhóm</span>
                    </button>
                  </div>

                  {/* Template Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {selectedCategoryObj.templates.map((tpl) => {
                      const isAdded = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);

                      return (
                        <div
                          key={tpl.id}
                          className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between space-y-3 hover:border-primary-300 hover:shadow-xs transition"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-primary-600 font-mono font-bold text-[11px]">
                                {tpl.shortcut}
                              </span>
                              <span className="font-bold text-xs text-slate-800 truncate">
                                {tpl.title}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed whitespace-pre-line">
                              {tpl.content}
                            </p>
                          </div>

                          <div className="pt-2">
                            {isAdded ? (
                              <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Đã thêm</span>
                              </span>
                            ) : (
                              <button
                                onClick={() => handleAddTemplate(tpl)}
                                disabled={submitting}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition cursor-pointer flex items-center gap-1 shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Thêm</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ================= MAIN WORKSPACE (FORM + LIST) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column — Form (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-800">
                {editingId ? 'Sửa trả lời nhanh' : 'Tạo trả lời nhanh'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-400 hover:text-slate-600 font-medium cursor-pointer flex items-center gap-1 transition"
                >
                  <X className="w-3.5 h-3.5" />
                  Huỷ sửa
                </button>
              )}
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Shortcut */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Shortcut</label>
                <input
                  type="text"
                  required
                  value={shortcut}
                  onChange={(e) => setShortcut(e.target.value)}
                  placeholder="/chao"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50 focus:bg-white"
                />
              </div>

              {/* Title */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Tiêu đề</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Chào khách"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50 focus:bg-white"
                />
              </div>

              {/* Content + Variable Insertion Pills */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <label className="text-xs font-bold text-slate-700 block">Nội dung</label>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500 flex-wrap">
                    <span className="font-medium">Chèn biến:</span>
                    {['{ten}', '{phone}', '{nv}', '{ngay}', '{gio}'].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => insertVariable(v)}
                        className="px-2 py-0.5 rounded-full bg-blue-50 text-primary-600 font-mono text-[10px] font-bold hover:bg-primary-500 hover:text-white transition cursor-pointer border border-primary-100"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Em chào A/C {ten} ạ 😃 Em có thể hỗ trợ gì cho mình ạ?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50 focus:bg-white resize-y"
                />
              </div>

              {/* Scope Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Phạm vi</label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as 'shop' | 'personal')}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none bg-white"
                >
                  <option value="shop">Chung cả shop — mọi nhân viên dùng được</option>
                  <option value="personal">Cá nhân — chỉ tôi dùng</option>
                </select>
              </div>

              {/* Channel Selection */}
              {channels.length > 0 && (
                <div className="space-y-2 pt-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Hiện cho tài khoản{' '}
                    <span className="text-slate-400 font-normal">(không tick = hiện ở mọi tài khoản)</span>
                  </label>
                  <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                    {channels.map((ch) => {
                      const isChecked = selectedChannels.includes(ch.id);
                      const color = platformColor[ch.platform] ?? 'bg-slate-400';
                      const label = platformLabel[ch.platform] ?? ch.platform[0]?.toUpperCase();
                      return (
                        <label key={ch.id} className="flex items-center gap-2.5 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              setSelectedChannels((prev) =>
                                isChecked
                                  ? prev.filter((id) => id !== ch.id)
                                  : [...prev, ch.id],
                              );
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                          />
                          {/* Avatar hoặc platform badge */}
                          <div className="relative shrink-0">
                            {ch.avatarUrl ? (
                              <img
                                src={ch.avatarUrl}
                                alt={ch.name}
                                className="w-6 h-6 rounded-full object-cover"
                              />
                            ) : (
                              <div className={`w-6 h-6 rounded-full ${color} flex items-center justify-center text-white text-[9px] font-bold`}>
                                {ch.name[0]?.toUpperCase()}
                              </div>
                            )}
                            <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ${color} flex items-center justify-center text-white text-[7px] font-bold border border-white`}>
                              {label}
                            </span>
                          </div>
                          <span className="font-semibold text-slate-700 truncate">{ch.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : editingId ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Cập nhật mẫu</span>
                    </>
                  ) : (
                    <span>Thêm</span>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column — Quick Replies Data Table (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            {/* Header */}
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
              <span className="font-bold text-sm text-slate-800">
                Danh sách ({quickReplies.length})
              </span>

              <button
                onClick={() => {
                  setIsLibraryExpanded(true);
                  libraryRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Briefcase className="w-3.5 h-3.5 text-primary-500" />
                <span>Thư viện mẫu theo ngành</span>
              </button>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[580px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Shortcut</th>
                    <th className="py-3 px-4">Tiêu đề</th>
                    <th className="py-3 px-4">Phạm vi</th>
                    <th className="py-3 px-4">Nội dung</th>
                    <th className="py-3 px-4 text-right pr-6">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center">
                        <div className="flex flex-col items-center gap-2 text-slate-400">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span className="text-xs font-medium">Đang tải danh sách...</span>
                        </div>
                      </td>
                    </tr>
                  ) : quickReplies.length > 0 ? (
                    quickReplies.map((item) => (
                      <tr
                        key={item.id}
                        className={`hover:bg-slate-50/70 transition-colors ${
                          editingId === item.id ? 'bg-blue-50/40 border-l-2 border-primary-400' : ''
                        }`}
                      >
                        {/* Shortcut */}
                        <td className="py-3.5 px-4 font-mono font-bold text-red-500">
                          {item.shortcut}
                          {item.isDefault && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] bg-amber-50 text-amber-600 font-extrabold border border-amber-200">
                              MẶC ĐỊNH
                            </span>
                          )}
                        </td>

                        {/* Title */}
                        <td className="py-3.5 px-4 font-bold text-slate-800 max-w-[120px] truncate">
                          {item.title}
                        </td>

                        {/* Scope */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-primary-600 text-[10px] font-extrabold inline-block">
                              👥 {item.scope === 'shop' ? 'Chung shop' : 'Cá nhân'}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 text-[10px] font-extrabold inline-block">
                              🌐 {item.channelIds?.length ? `${item.channelIds.length} kênh` : 'Mọi kênh'}
                            </span>
                          </div>
                        </td>

                        {/* Content */}
                        <td className="py-3.5 px-4 max-w-[200px]">
                          <p className="text-slate-600 text-xs line-clamp-2 leading-relaxed">
                            {item.content}
                          </p>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleEditItem(item)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <Edit3 className="w-3 h-3 text-slate-400" /> Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteItem(item.id)}
                              disabled={deletingId === item.id}
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition cursor-pointer flex items-center gap-1 shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              {deletingId === item.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Trash2 className="w-3 h-3" />
                              )}
                              {' '}Xoá
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">
                        Chưa có mẫu trả lời nhanh nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
