'use client';

import React, { useState, useEffect, useRef } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  QuickReplyService, QuickReply, CategoryTemplates, IndustryTemplate,
} from '@/services/quick-reply.service';
import {
  Briefcase, ChevronDown, ChevronUp, Plus, Edit3, Trash2, Check,
  Globe, ShoppingBag, Shirt, Coffee, Home, Sparkles, Key, GraduationCap,
  Layers, Info, Zap, CornerDownLeft, PlusCircle,
} from 'lucide-react';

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

const channels = [
  { id: 'ch-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'ch-2', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
  { id: 'ch-3', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
];

export default function QuickRepliesPage() {
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLibraryExpanded, setIsLibraryExpanded] = useState(false);

  // Categories & Templates
  const categories = QuickReplyService.getIndustryCategories();
  const [selectedCatId, setSelectedCatId] = useState<string>('common');

  // Form States
  const [shortcut, setShortcut] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scope, setScope] = useState('Chung cả shop — mọi nhân viên dùng được');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const libraryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await QuickReplyService.getQuickReplies();
        setQuickReplies(data);
      } catch (err) {
        console.error('Failed to load quick replies', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Insert Variable helper into Content field
  const insertVariable = (varStr: string) => {
    setContent((prev) => prev + varStr);
  };

  // Handle Form Submit: Add or Edit Quick Reply
  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortcut.trim() || !title.trim() || !content.trim()) return;

    const formattedShortcut = shortcut.startsWith('/') ? shortcut.trim() : `/${shortcut.trim()}`;

    if (editingId) {
      setQuickReplies(
        quickReplies.map((item) =>
          item.id === editingId
            ? {
                ...item,
                shortcut: formattedShortcut,
                title: title.trim(),
                content: content.trim(),
              }
            : item,
        ),
      );
      setEditingId(null);
    } else {
      const newItem: QuickReply = {
        id: 'qr-' + Date.now(),
        shortcut: formattedShortcut,
        title: title.trim(),
        content: content.trim(),
        scope: 'Chung shop',
        accountScope: selectedChannels.length === 0 ? 'Mọi TK' : `${selectedChannels.length} TK`,
      };
      setQuickReplies([...quickReplies, newItem]);
    }

    // Reset Form
    setShortcut('');
    setTitle('');
    setContent('');
    setSelectedChannels([]);
  };

  // Edit item
  const handleEditItem = (item: QuickReply) => {
    setEditingId(item.id);
    setShortcut(item.shortcut);
    setTitle(item.title);
    setContent(item.content);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Delete item
  const handleDeleteItem = (id: string) => {
    setQuickReplies(quickReplies.filter((item) => item.id !== id));
  };

  // Add individual template from library
  const handleAddTemplate = (tpl: IndustryTemplate) => {
    const exists = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);
    if (exists) return;

    const newItem: QuickReply = {
      id: 'qr-tpl-' + Date.now() + Math.random(),
      shortcut: tpl.shortcut,
      title: tpl.title,
      content: tpl.content,
      scope: 'Chung shop',
      accountScope: 'Mọi TK',
    };
    setQuickReplies((prev) => [...prev, newItem]);
  };

  // Add ALL templates in selected category ("+ Thêm cả nhóm")
  const handleAddGroupTemplates = () => {
    const cat = categories.find((c) => c.id === selectedCatId);
    if (!cat) return;

    const newItems: QuickReply[] = [];
    cat.templates.forEach((tpl) => {
      const exists = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);
      if (!exists) {
        newItems.push({
          id: 'qr-group-' + Date.now() + Math.random(),
          shortcut: tpl.shortcut,
          title: tpl.title,
          content: tpl.content,
          scope: 'Chung shop',
          accountScope: 'Mọi TK',
        });
      }
    });

    setQuickReplies((prev) => [...prev, ...newItems]);
  };

  const selectedCategoryObj = categories.find((c) => c.id === selectedCatId) || categories[0];

  return (
    <>
      <Topbar title="Trả lời nhanh" />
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
                      className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5 active:scale-[0.99]"
                    >
                      <Plus className="w-4 h-4" />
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
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition cursor-pointer flex items-center gap-1 shadow-2xs"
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
            <h3 className="font-bold text-sm text-slate-800">
              {editingId ? 'Sửa trả lời nhanh' : 'Tạo trả lời nhanh'}
            </h3>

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
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none bg-white"
                >
                  <option value="Chung cả shop — mọi nhân viên dùng được">
                    Chung cả shop — mọi nhân viên dùng được
                  </option>
                  <option value="Cá nhân — chỉ tôi dùng">Cá nhân — chỉ tôi dùng</option>
                </select>
              </div>

              {/* Filter channels/accounts */}
              <div className="space-y-2 pt-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Hiện cho tài khoản <span className="text-slate-400 font-normal">(không tick = hiện ở mọi tài khoản)</span>
                </label>
                <div className="space-y-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                  {channels.map((ch) => {
                    const isChecked = selectedChannels.includes(ch.id);
                    return (
                      <label key={ch.id} className="flex items-center gap-2.5 cursor-pointer text-xs">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setSelectedChannels(selectedChannels.filter((id) => id !== ch.id));
                            } else {
                              setSelectedChannels([...selectedChannels, ch.id]);
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                        />
                        <div className={`w-5 h-5 rounded-full ${ch.color} flex items-center justify-center text-white text-[10px] font-bold shrink-0`}>
                          {ch.avatar}
                        </div>
                        <span className="font-semibold text-slate-700">{ch.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
                >
                  {editingId ? (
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
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">
                        Đang tải danh sách trả lời nhanh...
                      </td>
                    </tr>
                  ) : quickReplies.length > 0 ? (
                    quickReplies.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Shortcut */}
                        <td className="py-3.5 px-4 font-mono font-bold text-red-500">
                          {item.shortcut}
                        </td>

                        {/* Title */}
                        <td className="py-3.5 px-4 font-bold text-slate-800 max-w-[120px] truncate">
                          {item.title}
                        </td>

                        {/* Scope */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-primary-600 text-[10px] font-extrabold inline-block">
                              👥 {item.scope}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 text-[10px] font-extrabold inline-block">
                              🌐 {item.accountScope}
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
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <Trash2 className="w-3 h-3" /> Xoá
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
