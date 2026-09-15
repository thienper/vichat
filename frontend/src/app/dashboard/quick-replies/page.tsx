'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import {
  QuickReplyService,
  QuickReply,
  IndustryTemplate,
} from '@/services/quick-reply.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import {
  Briefcase, ChevronDown, ChevronUp, Plus, Edit3, Trash2, Check,
  Globe, ShoppingBag, Shirt, Coffee, Home, Sparkles, Key, GraduationCap,
  Loader2, X, Copy, Search, MessageSquareQuote, Bot, Users, User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

// ─── Platform badge styling ───────────────────────────────────────────────────
const platformConfig: Record<string, { bg: string; text: string; label: string; badgeClass: string }> = {
  zalo: {
    bg: 'bg-blue-500',
    text: 'text-blue-500',
    label: 'Zalo',
    badgeClass: 'border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-500/10',
  },
  facebook: {
    bg: 'bg-indigo-600',
    text: 'text-indigo-600',
    label: 'Facebook',
    badgeClass: 'border-indigo-500/30 text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
  },
  telegram: {
    bg: 'bg-sky-500',
    text: 'text-sky-500',
    label: 'Telegram',
    badgeClass: 'border-sky-500/30 text-sky-600 dark:text-sky-400 bg-sky-500/10',
  },
  youtube: {
    bg: 'bg-red-500',
    text: 'text-red-500',
    label: 'YouTube',
    badgeClass: 'border-red-500/30 text-red-600 dark:text-red-400 bg-red-500/10',
  },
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

// ─── Variables list & descriptions ─────────────────────────────────────────────
const AVAILABLE_VARIABLES = [
  { tag: '{ten}', label: 'Tên khách hàng', sample: 'Nguyễn Văn A' },
  { tag: '{phone}', label: 'Số điện thoại', sample: '0987 654 321' },
  { tag: '{nv}', label: 'Tên tư vấn viên', sample: 'ViChat AI' },
  { tag: '{ngay}', label: 'Ngày hiện tại', sample: new Date().toLocaleDateString('vi-VN') },
  { tag: '{gio}', label: 'Giờ hiện tại', sample: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) },
];

/** Render content with highlighted variable pills */
function renderHighlightedContent(text: string) {
  if (!text) return null;
  const parts = text.split(/(\{[a-zA-Z0-9_-]+\})/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('{') && part.endsWith('}')) {
          return (
            <span
              key={idx}
              className="inline-flex items-center px-1.5 py-0.2 mx-0.5 rounded text-[10px] font-mono font-semibold bg-primary/15 text-primary border border-primary/25"
            >
              {part}
            </span>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

export default function QuickRepliesPage(): React.ReactElement {
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isLibraryExpanded, setIsLibraryExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterScope, setFilterScope] = useState<'all' | 'shop' | 'personal'>('all');

  // Categories & Templates
  const categories = QuickReplyService.getIndustryCategories();
  const [selectedCatId, setSelectedCatId] = useState<string>('common');
  const [librarySearchQuery, setLibrarySearchQuery] = useState('');

  // Form States
  const [shortcut, setShortcut] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scope, setScope] = useState<'shop' | 'personal'>('shop');
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const libraryRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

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
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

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

  // Copy shortcut to clipboard
  const handleCopyShortcut = (item: QuickReply) => {
    navigator.clipboard.writeText(item.shortcut);
    setCopiedId(item.id);
    toast.success(`Đã sao chép phím tắt "${item.shortcut}"`);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    let formattedShortcut = shortcut.trim();
    if (!formattedShortcut.startsWith('/')) {
      formattedShortcut = '/' + formattedShortcut;
    }

    if (!formattedShortcut || !title.trim() || !content.trim()) {
      toast.error('Vui lòng điền đầy đủ các trường bắt buộc.');
      return;
    }

    setSubmitting(true);

    try {
      if (editingId) {
        // === CẬP NHẬT ===
        await QuickReplyService.updateQuickReply(editingId, {
          shortcut: formattedShortcut,
          title: title.trim(),
          content: content.trim(),
          scope,
          channelIds: selectedChannels,
        });
        toast.success('Đã cập nhật trả lời nhanh thành công!');
      } else {
        // === TẠO MỚI ===
        await QuickReplyService.createQuickReply({
          shortcut: formattedShortcut,
          title: title.trim(),
          content: content.trim(),
          scope,
          channelIds: selectedChannels,
        });
        toast.success('Đã thêm trả lời nhanh thành công!');
      }
      resetForm();
      await loadQuickReplies();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Có lỗi xảy ra. Vui lòng thử lại.';
      toast.error(msg);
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
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xoá mẫu trả lời nhanh này không?')) return;
    setDeletingId(id);
    try {
      await QuickReplyService.deleteQuickReply(id);
      setQuickReplies((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      toast.success('Đã xoá trả lời nhanh.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể xoá. Vui lòng thử lại.';
      toast.error(msg);
    } finally {
      setDeletingId(null);
    }
  };

  // Thêm một template từ thư viện ngành
  const handleAddTemplate = async (tpl: IndustryTemplate) => {
    const exists = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);
    if (exists) {
      toast.error(`Shortcut "${tpl.shortcut}" đã tồn tại trong danh sách.`);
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
      toast.success(`Đã thêm "${tpl.title}"!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể thêm mẫu. Vui lòng thử lại.';
      toast.error(msg);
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
      toast.error('Tất cả mẫu trong nhóm này đã được thêm rồi.');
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
        toast.success(`Đã thêm ${succeeded.length}/${newTemplates.length} mẫu từ nhóm "${cat.name}"!`);
      } else {
        toast.error('Không thể thêm mẫu nào. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategoryObj = categories.find((c) => c.id === selectedCatId) || categories[0];

  // Lọc template trong thư viện nếu có từ khóa
  const filteredCategoryTemplates = useMemo(() => {
    if (!librarySearchQuery.trim()) return selectedCategoryObj.templates;
    const query = librarySearchQuery.toLowerCase();
    return selectedCategoryObj.templates.filter(
      (t) =>
        t.title.toLowerCase().includes(query) ||
        t.shortcut.toLowerCase().includes(query) ||
        t.content.toLowerCase().includes(query),
    );
  }, [selectedCategoryObj, librarySearchQuery]);

  // Lọc danh sách trả lời nhanh
  const filteredQuickReplies = useMemo(() => {
    return quickReplies.filter((item) => {
      const matchesScope =
        filterScope === 'all' ? true : item.scope === filterScope;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        item.shortcut.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.content.toLowerCase().includes(query);
      return matchesScope && matchesQuery;
    });
  }, [quickReplies, filterScope, searchQuery]);

  // Render live preview message text with sample variable data
  const livePreviewText = useMemo(() => {
    if (!content) return 'Nội dung tin nhắn mẫu sẽ hiển thị trực quan tại đây...';
    let text = content;
    AVAILABLE_VARIABLES.forEach((v) => {
      text = text.replaceAll(v.tag, v.sample);
    });
    return text;
  }, [content]);

  return (
    <>
      <Topbar title="Trả lời nhanh" />

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* ================= 1. EXPANDABLE INDUSTRY TEMPLATE LIBRARY ================= */}
        <div
          ref={libraryRef}
          className={`rounded-2xl border border-border bg-card shadow-xs transition-all duration-300 overflow-hidden ${
            isLibraryExpanded ? 'ring-2 ring-primary/30 border-primary/40' : ''
          }`}
        >
          {/* Header Bar */}
          <div
            className={`px-3.5 sm:px-5 py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/20 ${
              isLibraryExpanded ? 'border-b border-border' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center font-bold shadow-xs shrink-0">
                <Briefcase className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-2">
                  Thư viện mẫu câu theo ngành nghề
                  <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary border border-primary/20">
                    Gợi ý sẵn
                  </Badge>
                </span>
                <span className="text-[11px] text-muted-foreground block">
                  Chọn ngành kinh doanh, bấm <strong className="text-foreground">+ Thêm</strong> hoặc <strong className="text-foreground">Thêm cả nhóm</strong> để đưa mẫu vào danh sách
                </span>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLibraryExpanded(!isLibraryExpanded)}
              className="text-xs font-semibold gap-1.5 h-8 rounded-lg border-border hover:bg-muted shrink-0 cursor-pointer w-full sm:w-auto justify-center"
            >
              {isLibraryExpanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 text-primary" />
                  <span>Thu gọn</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 text-primary" />
                  <span>Mở thư viện mẫu ({categories.reduce((acc, c) => acc + c.templates.length, 0)} mẫu)</span>
                </>
              )}
            </Button>
          </div>

          {/* Expanded Library Content */}
          {isLibraryExpanded && (
            <div className="p-3.5 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
                
                {/* Left Category Selection Pills */}
                <div className="lg:col-span-3 flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 bg-muted/40 p-2 rounded-xl border border-border scrollbar-none">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-2 py-1 hidden lg:block">
                    Danh mục ngành
                  </span>
                  {categories.map((cat) => {
                    const isSelected = selectedCatId === cat.id;
                    const addedCount = cat.templates.filter((tpl) =>
                      quickReplies.some((qr) => qr.shortcut === tpl.shortcut),
                    ).length;

                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCatId(cat.id)}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          {categoryIconMap[cat.id] || <Globe className="w-3.5 h-3.5" />}
                          <span className="truncate">{cat.name}</span>
                        </div>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                            isSelected
                              ? 'bg-primary-foreground/20 text-primary-foreground'
                              : 'bg-muted-foreground/10 text-muted-foreground'
                          }`}
                        >
                          {addedCount}/{cat.templates.length}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Right Template Cards Grid */}
                <div className="lg:col-span-9 space-y-3.5">
                  {/* Category Header Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-border">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
                        {categoryIconMap[selectedCategoryObj.id] || <Globe className="w-3.5 h-3.5 text-primary" />}
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-foreground">
                          {selectedCategoryObj.name}
                        </h3>
                        <span className="text-[11px] text-muted-foreground">
                          Có sẵn {selectedCategoryObj.templates.length} mẫu câu chuẩn ngành
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Search inside templates */}
                      <div className="relative w-40 sm:w-48">
                        <Search className="w-3 h-3 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <Input
                          type="text"
                          value={librarySearchQuery}
                          onChange={(e) => setLibrarySearchQuery(e.target.value)}
                          placeholder="Lọc mẫu..."
                          className="h-7 pl-7 text-xs rounded-lg bg-background"
                        />
                      </div>

                      <Button
                        size="sm"
                        onClick={handleAddGroupTemplates}
                        disabled={submitting}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold gap-1.5 h-7 rounded-lg shadow-xs cursor-pointer shrink-0"
                      >
                        {submitting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        <span>Thêm cả nhóm</span>
                      </Button>
                    </div>
                  </div>

                  {/* Template Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filteredCategoryTemplates.map((tpl) => {
                      const isAdded = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);

                      return (
                        <div
                          key={tpl.id}
                          className={`p-3.5 flex flex-col justify-between space-y-2.5 rounded-xl border transition-all duration-200 ${
                            isAdded
                              ? 'bg-muted/30 border-border opacity-90'
                              : 'bg-card border-border hover:border-primary/50 hover:shadow-xs shadow-2xs'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <Badge variant="outline" className="font-mono text-[10px] font-bold px-1.5 py-0 bg-primary/10 text-primary border-primary/25">
                                {tpl.shortcut}
                              </Badge>
                              <span className="font-bold text-xs text-foreground truncate flex-1 text-right">
                                {tpl.title}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground line-clamp-3 leading-relaxed whitespace-pre-line bg-muted/40 p-2 rounded-lg border border-border/50">
                              {renderHighlightedContent(tpl.content)}
                            </div>
                          </div>

                          <div className="pt-1.5 flex items-center justify-between border-t border-border/50">
                            <span className="text-[10px] text-muted-foreground">
                              {tpl.shortcut.length} ký tự
                            </span>
                            {isAdded ? (
                              <Badge variant="outline" className="text-[10px] font-semibold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 gap-1 py-0.5 px-1.5">
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span>Đã thêm</span>
                              </Badge>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAddTemplate(tpl)}
                                disabled={submitting}
                                className="h-6 text-xs font-semibold gap-1 text-primary border-primary/30 hover:bg-primary hover:text-primary-foreground rounded-md cursor-pointer transition-all"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Thêm</span>
                              </Button>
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

        {/* ================= 2. MAIN WORKSPACE: FORM (LEFT) + LIST (RIGHT) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          
          {/* ================= LEFT COLUMN: FORM & LIVE PREVIEW (5 COLS) ================= */}
          <div ref={formRef} className="lg:col-span-5">
            <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
              
              {/* Form Header (Flush and perfectly aligned) */}
              <div className="py-3.5 px-5 border-b border-border bg-muted/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                    {editingId ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    {editingId ? 'Chỉnh sửa trả lời nhanh' : 'Tạo trả lời nhanh'}
                  </h3>
                </div>

                {editingId && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetForm}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1 rounded-lg cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Huỷ sửa
                  </Button>
                )}
              </div>

              {/* Form Content */}
              <div className="p-4 sm:p-5">
                <form onSubmit={handleSubmitForm} className="space-y-3.5">
                  
                  {/* Shortcut */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                        Shortcut (Phím tắt) <span className="text-destructive">*</span>
                      </Label>
                      <span className="text-[10px] text-muted-foreground">Bắt đầu bằng dấu <code className="font-mono font-bold text-primary">/</code></span>
                    </div>
                    <Input
                      type="text"
                      required
                      value={shortcut}
                      onChange={(e) => setShortcut(e.target.value)}
                      placeholder="/chao, /gia, /diachi..."
                      className="h-9 text-xs font-mono font-bold rounded-xl bg-background border-border pl-3"
                    />
                  </div>

                  {/* Title */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                      Tiêu đề gợi nhớ <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Chào khách hàng mới, Báo giá combo..."
                      className="h-9 text-xs rounded-xl bg-background border-border"
                    />
                  </div>

                  {/* Content + Variable Insertion Chips */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                      <Label className="text-xs font-bold text-foreground flex items-center gap-1">
                        Nội dung tin nhắn <span className="text-destructive">*</span>
                      </Label>
                      <span className="text-[10px] text-muted-foreground">
                        {content.length} ký tự
                      </span>
                    </div>

                    {/* Variable Pills Toolbar */}
                    <div className="p-2 rounded-xl bg-muted/40 border border-border/70 space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-primary" /> Chèn biến tự động:
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {AVAILABLE_VARIABLES.map((v) => (
                          <button
                            key={v.tag}
                            type="button"
                            onClick={() => insertVariable(v.tag)}
                            title={`Chèn biến: ${v.label} (ví dụ: ${v.sample})`}
                            className="group px-2 py-0.5 rounded-lg bg-background hover:bg-primary/10 border border-border hover:border-primary/40 text-[10px] font-mono transition-all cursor-pointer shadow-2xs flex items-center gap-1 active:scale-95"
                          >
                            <span className="font-bold text-primary">{v.tag}</span>
                            <span className="text-[10px] text-muted-foreground group-hover:text-foreground font-sans transition-colors">({v.label})</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <Textarea
                      rows={4}
                      required
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="Em chào A/C {ten} ạ! Em có thể hỗ trợ gì cho mình ạ?"
                      className="text-xs rounded-xl bg-background border-border resize-y leading-relaxed"
                    />
                  </div>

                  {/* LIVE CHAT BUBBLE PREVIEW */}
                  <div className="p-3 rounded-xl bg-muted/30 border border-border/80 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-foreground flex items-center gap-1">
                        <Bot className="w-3.5 h-3.5 text-primary" /> Xem trước tin nhắn gửi khách
                      </span>
                      <Badge variant="secondary" className="text-[9px] px-1 py-0 font-mono">
                        Xem trước
                      </Badge>
                    </div>

                    <div className="flex items-start gap-2 pt-0.5">
                      <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-bold shrink-0 shadow-xs">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                      <div className="space-y-0.5 max-w-[90%]">
                        <div className="p-2.5 rounded-2xl rounded-tl-xs bg-primary text-primary-foreground text-xs leading-relaxed shadow-xs whitespace-pre-line">
                          {livePreviewText}
                        </div>
                        <span className="text-[9px] text-muted-foreground font-mono block text-right pr-1">
                          Đã gửi lúc {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Scope Selection */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-foreground">Phạm vi sử dụng</Label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setScope('shop')}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                          scope === 'shop'
                            ? 'bg-primary/10 border-primary text-foreground font-semibold shadow-2xs ring-1 ring-primary/40'
                            : 'bg-muted/30 border-border text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <Users className={`w-3.5 h-3.5 ${scope === 'shop' ? 'text-primary' : 'text-muted-foreground'}`} />
                        <div>
                          <span className="text-xs block font-semibold">Chung cả shop</span>
                          <span className="text-[10px] text-muted-foreground block font-normal">Mọi nhân viên</span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setScope('personal')}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                          scope === 'personal'
                            ? 'bg-primary/10 border-primary text-foreground font-semibold shadow-2xs ring-1 ring-primary/40'
                            : 'bg-muted/30 border-border text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <User className={`w-3.5 h-3.5 ${scope === 'personal' ? 'text-primary' : 'text-muted-foreground'}`} />
                        <div>
                          <span className="text-xs block font-semibold">Cá nhân</span>
                          <span className="text-[10px] text-muted-foreground block font-normal">Chỉ tài khoản tôi</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Channel Selection */}
                  {channels.length > 0 && (
                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold text-foreground">Áp dụng cho tài khoản</Label>
                        <span className="text-[10px] text-muted-foreground">(Không tick = Tất cả)</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2.5 rounded-xl border border-border bg-muted/20">
                        {channels.map((ch) => {
                          const isChecked = selectedChannels.includes(ch.id);
                          const cfg = platformConfig[ch.platform] || {
                            bg: 'bg-muted-foreground',
                            text: 'text-muted-foreground',
                            label: ch.platform,
                            badgeClass: 'border-border text-muted-foreground bg-muted',
                          };

                          return (
                            <label
                              key={ch.id}
                              className={`flex items-center gap-2 p-1.5 rounded-lg border transition-all cursor-pointer ${
                                isChecked
                                  ? 'bg-primary/10 border-primary/50 font-semibold'
                                  : 'bg-background/80 border-border/60 hover:bg-muted/60'
                              }`}
                            >
                              <Checkbox
                                checked={isChecked}
                                onCheckedChange={(checked) => {
                                  setSelectedChannels((prev) =>
                                    checked
                                      ? [...prev, ch.id]
                                      : prev.filter((id) => id !== ch.id),
                                  );
                                }}
                              />
                              <div className="relative shrink-0">
                                {ch.avatarUrl ? (
                                  <img
                                    src={ch.avatarUrl}
                                    alt={ch.name}
                                    className="w-4 h-4 rounded-full object-cover border border-border"
                                  />
                                ) : (
                                  <div className={`w-4 h-4 rounded-full ${cfg.bg} flex items-center justify-center text-white text-[7px] font-bold`}>
                                    {ch.name[0]?.toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <span className="text-xs text-foreground truncate flex-1">{ch.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <div className="pt-1">
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="w-full text-xs font-bold gap-1.5 h-10 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs cursor-pointer transition-all"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : editingId ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Lưu cập nhật mẫu câu</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tạo & Lưu mẫu trả lời</span>
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: QUICK REPLIES LIST (7 COLS) ================= */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden flex flex-col">
              
              {/* Header & Filter Controls (Aligned height with Left Card) */}
              <div className="py-3.5 px-5 border-b border-border bg-muted/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                    <MessageSquareQuote className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    Danh sách mẫu ({filteredQuickReplies.length}/{quickReplies.length})
                  </h3>
                </div>

                {/* Scope filter tabs */}
                <div className="p-0.5 rounded-lg bg-muted/70 flex items-center gap-1 border border-border/60">
                  <button
                    type="button"
                    onClick={() => setFilterScope('all')}
                    className={`px-2 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      filterScope === 'all'
                        ? 'bg-background text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Tất cả ({quickReplies.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterScope('shop')}
                    className={`px-2 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      filterScope === 'shop'
                        ? 'bg-background text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Chung shop
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterScope('personal')}
                    className={`px-2 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      filterScope === 'personal'
                        ? 'bg-background text-foreground shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    Cá nhân
                  </button>
                </div>
              </div>

              {/* Search Toolbar (Flush above table, zero gap) */}
              <div className="p-3 border-b border-border bg-card">
                <div className="relative w-full">
                  <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm kiếm theo phím tắt /shortcut, tiêu đề, hoặc nội dung..."
                    className="h-8.5 pl-8.5 text-xs rounded-lg bg-muted/30 border-border focus:bg-background"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-border bg-muted/30 hover:bg-muted/30">
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider px-4 py-2.5 text-foreground">Phím tắt (Shortcut)</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider px-4 py-2.5 text-foreground">Tiêu đề & Phạm vi</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider px-4 py-2.5 text-foreground">Nội dung xem trước</TableHead>
                      <TableHead className="text-[11px] font-bold uppercase tracking-wider px-4 py-2.5 text-right pr-5 text-foreground">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={4} className="py-14 text-center">
                          <div className="flex flex-col items-center gap-2 text-muted-foreground">
                            <Loader2 className="w-5 h-5 animate-spin text-primary" />
                            <span className="text-xs font-medium">Đang tải danh sách trả lời nhanh...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : filteredQuickReplies.length > 0 ? (
                      filteredQuickReplies.map((item) => (
                        <TableRow
                          key={item.id}
                          className={`hover:bg-muted/40 transition-colors border-b border-border/60 ${
                            editingId === item.id ? 'bg-primary/10 border-l-4 border-l-primary' : ''
                          }`}
                        >
                          {/* Shortcut & Copy Button */}
                          <TableCell className="px-4 py-3 align-top">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCopyShortcut(item)}
                                title="Bấm để sao chép shortcut"
                                className="group flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 hover:bg-primary border border-primary/25 hover:border-primary font-mono font-bold text-xs text-primary hover:text-primary-foreground transition-all cursor-pointer shadow-2xs"
                              >
                                <span>{item.shortcut}</span>
                                {copiedId === item.id ? (
                                  <Check className="w-3 h-3 text-emerald-500" />
                                ) : (
                                  <Copy className="w-3 h-3 text-primary group-hover:text-primary-foreground opacity-70 group-hover:opacity-100" />
                                )}
                              </button>
                              {item.isDefault && (
                                <Badge variant="outline" className="text-[9px] px-1 py-0 border-amber-500/30 text-amber-600 bg-amber-500/10 font-bold">
                                  MẪU CHUẨN
                                </Badge>
                              )}
                            </div>
                          </TableCell>

                          {/* Title & Scope Badges */}
                          <TableCell className="px-4 py-3 align-top">
                            <div className="space-y-1">
                              <span className="font-bold text-xs text-foreground block max-w-[150px] truncate">
                                {item.title}
                              </span>
                              <div className="flex items-center gap-1 flex-wrap">
                                <Badge
                                  variant="secondary"
                                  className={`text-[9px] px-1.5 py-0 font-medium ${
                                    item.scope === 'shop'
                                      ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                  }`}
                                >
                                  {item.scope === 'shop' ? '👥 Chung shop' : '👤 Cá nhân'}
                                </Badge>

                                {item.channelIds?.length ? (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 text-muted-foreground">
                                    {item.channelIds.length} kênh
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 bg-emerald-500/10">
                                    Mọi kênh
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </TableCell>

                          {/* Content with Variable Highlighting */}
                          <TableCell className="px-4 py-3 align-top max-w-[220px]">
                            <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed whitespace-pre-line">
                              {renderHighlightedContent(item.content)}
                            </p>
                          </TableCell>

                          {/* Action Buttons */}
                          <TableCell className="px-4 py-3 align-top text-right pr-5">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEditItem(item)}
                                className="h-7 px-2 text-xs font-semibold gap-1 rounded-md border-border hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span className="hidden sm:inline">Sửa</span>
                              </Button>

                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteItem(item.id)}
                                disabled={deletingId === item.id}
                                className="h-7 px-2 text-xs font-semibold gap-1 rounded-md border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground hover:border-destructive transition-all cursor-pointer"
                              >
                                {deletingId === item.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3 h-3" />
                                )}
                                <span className="hidden sm:inline">Xoá</span>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="py-14 text-center">
                          <div className="flex flex-col items-center gap-2.5 text-muted-foreground max-w-sm mx-auto">
                            <div className="w-10 h-10 rounded-xl bg-muted/60 flex items-center justify-center text-muted-foreground">
                              <MessageSquareQuote className="w-5 h-5" />
                            </div>
                            <span className="font-bold text-xs text-foreground">
                              {searchQuery || filterScope !== 'all'
                                ? 'Không tìm thấy mẫu câu phù hợp'
                                : 'Chưa có mẫu trả lời nhanh nào'}
                            </span>
                            <p className="text-[11px] text-muted-foreground text-center">
                              {searchQuery || filterScope !== 'all'
                                ? 'Thử xóa bộ lọc hoặc từ khóa tìm kiếm để xem lại toàn bộ danh sách.'
                                : 'Hãy tạo mẫu câu mới hoặc chọn mẫu từ Thư viện ngành nghề có sẵn.'}
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
