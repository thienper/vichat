'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import {
  QuickReplyService, QuickReply, CategoryTemplates, IndustryTemplate,
} from '@/services/quick-reply.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import {
  Briefcase, ChevronDown, ChevronUp, Plus, Edit3, Trash2, Check,
  Globe, ShoppingBag, Shirt, Coffee, Home, Sparkles, Key, GraduationCap,
  Loader2, AlertCircle, X,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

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

export default function QuickRepliesPage() {
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isLibraryExpanded, setIsLibraryExpanded] = useState(false);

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
        toast.success('Đã cập nhật trả lời nhanh thành công!');
      } else {
        // === TẠO MỚI ===
        await QuickReplyService.createQuickReply({
          shortcut: shortcut.trim(),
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  return (
    <>
      <Topbar title="Trả lời nhanh" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {/* ================= TOP EXPANDABLE TEMPLATE LIBRARY BANNER ================= */}
        <Card ref={libraryRef} className="border-border bg-card shadow-xs overflow-hidden">
          {/* Header bar */}
          <div className="px-5 py-3.5 flex items-center justify-between border-b border-border bg-card">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-muted text-muted-foreground flex items-center justify-center font-bold">
                <Briefcase className="w-4 h-4" />
              </div>
              <span className="font-semibold text-xs text-foreground">
                Thư viện mẫu theo ngành nghề —{' '}
                <span className="text-muted-foreground font-normal">
                  chọn ngành, bấm + Thêm để đưa mẫu vào danh sách
                </span>
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsLibraryExpanded(!isLibraryExpanded)}
              className="text-xs font-semibold gap-1.5 h-8"
            >
              {isLibraryExpanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Thu gọn</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Mở thư viện</span>
                </>
              )}
            </Button>
          </div>

          {/* Expanded Library Body */}
          {isLibraryExpanded && (
            <CardContent className="p-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Category List */}
                <div className="lg:col-span-3 space-y-1 bg-muted/40 p-2 rounded-xl border border-border">
                  {categories.map((cat) => {
                    const isSelected = selectedCatId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCatId(cat.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition text-left cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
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
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {selectedCategoryObj.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        · {selectedCategoryObj.templates.length} mẫu gợi ý
                      </span>
                    </div>

                    <Button
                      size="sm"
                      onClick={handleAddGroupTemplates}
                      disabled={submitting}
                      className="text-xs font-semibold gap-1.5 h-8"
                    >
                      {submitting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Thêm cả nhóm</span>
                    </Button>
                  </div>

                  {/* Template Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                    {selectedCategoryObj.templates.map((tpl) => {
                      const isAdded = quickReplies.some((qr) => qr.shortcut === tpl.shortcut);

                      return (
                        <Card
                          key={tpl.id}
                          className="border-border bg-card p-4 flex flex-col justify-between space-y-3 hover:border-primary/40 transition"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="font-mono text-[10px] px-1.5 py-0 bg-muted/40">
                                {tpl.shortcut}
                              </Badge>
                              <span className="font-semibold text-xs text-foreground truncate">
                                {tpl.title}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed whitespace-pre-line">
                              {tpl.content}
                            </p>
                          </div>

                          <div className="pt-2">
                            {isAdded ? (
                              <Badge variant="outline" className="text-[11px] font-medium border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 gap-1">
                                <Check className="w-3 h-3 text-emerald-500" />
                                <span>Đã thêm</span>
                              </Badge>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleAddTemplate(tpl)}
                                disabled={submitting}
                                className="h-7 text-xs font-medium gap-1 text-primary"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Thêm</span>
                              </Button>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* ================= MAIN WORKSPACE (FORM + LIST) ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column — Form (5 cols) */}
          <Card className="lg:col-span-5 border-border bg-card shadow-xs">
            <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">
                {editingId ? 'Sửa trả lời nhanh' : 'Tạo trả lời nhanh'}
              </CardTitle>
              {editingId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetForm}
                  className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Huỷ sửa
                </Button>
              )}
            </CardHeader>

            <CardContent className="p-5">
              <form onSubmit={handleSubmitForm} className="space-y-4">
                {/* Shortcut */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Shortcut *</Label>
                  <Input
                    type="text"
                    required
                    value={shortcut}
                    onChange={(e) => setShortcut(e.target.value)}
                    placeholder="/chao"
                    className="text-xs font-mono"
                  />
                </div>

                {/* Title */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tiêu đề *</Label>
                  <Input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Chào khách"
                    className="text-xs"
                  />
                </div>

                {/* Content + Variable Insertion Pills */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <Label className="text-xs font-medium">Nội dung *</Label>
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground flex-wrap">
                      <span>Chèn biến:</span>
                      {['{ten}', '{phone}', '{nv}', '{ngay}', '{gio}'].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => insertVariable(v)}
                          className="px-1.5 py-0.5 rounded bg-muted hover:bg-primary hover:text-primary-foreground font-mono text-[10px] font-medium transition cursor-pointer border border-border"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Textarea
                    rows={5}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Em chào A/C {ten} ạ! Em có thể hỗ trợ gì cho mình ạ?"
                    className="text-xs resize-y"
                  />
                </div>

                {/* Scope Dropdown */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Phạm vi</Label>
                  <Select value={scope} onValueChange={(val) => setScope(val as 'shop' | 'personal')}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Chọn phạm vi" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="shop" className="text-xs">Chung cả shop — mọi nhân viên dùng được</SelectItem>
                      <SelectItem value="personal" className="text-xs">Cá nhân — chỉ tôi dùng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Channel Selection */}
                {channels.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <Label className="text-xs font-medium">
                      Hiện cho tài khoản{' '}
                      <span className="text-muted-foreground font-normal">(không tick = hiện ở mọi tài khoản)</span>
                    </Label>
                    <div className="space-y-2 p-3 rounded-lg border border-border bg-muted/20">
                      {channels.map((ch) => {
                        const isChecked = selectedChannels.includes(ch.id);
                        const color = platformColor[ch.platform] ?? 'bg-muted-foreground';
                        const label = platformLabel[ch.platform] ?? ch.platform[0]?.toUpperCase();
                        return (
                          <label key={ch.id} className="flex items-center gap-2.5 cursor-pointer text-xs">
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
                                  className="w-5 h-5 rounded-full object-cover"
                                />
                              ) : (
                                <div className={`w-5 h-5 rounded-full ${color} flex items-center justify-center text-white text-[8px] font-bold`}>
                                  {ch.name[0]?.toUpperCase()}
                                </div>
                              )}
                              <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${color} flex items-center justify-center text-white text-[6px] font-bold border border-background`}>
                                {label}
                              </span>
                            </div>
                            <span className="font-medium text-foreground truncate">{ch.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full text-xs font-semibold gap-2 h-9"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : editingId ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Cập nhật mẫu</span>
                      </>
                    ) : (
                      <span>Lưu mẫu trả lời</span>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Right Column — Quick Replies Data Table (7 cols) */}
          <Card className="lg:col-span-7 border-border bg-card overflow-hidden shadow-xs">
            {/* Header */}
            <CardHeader className="pb-3 px-5 py-4 flex flex-row items-center justify-between border-b border-border">
              <CardTitle className="text-sm font-semibold text-foreground">
                Danh sách ({quickReplies.length})
              </CardTitle>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsLibraryExpanded(true);
                  libraryRef.current?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="text-xs font-semibold gap-1.5 h-8"
              >
                <Briefcase className="w-3.5 h-3.5 text-primary" />
                <span>Thư viện mẫu theo ngành</span>
              </Button>
            </CardHeader>

            {/* Data Table */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/40">
                    <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3">Shortcut</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3">Tiêu đề</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3">Phạm vi</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3">Nội dung</TableHead>
                    <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3 text-right pr-6">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-12 text-center">
                        <div className="flex flex-col items-center gap-2 text-muted-foreground">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          <span className="text-xs">Đang tải danh sách...</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : quickReplies.length > 0 ? (
                    quickReplies.map((item) => (
                      <TableRow
                        key={item.id}
                        className={`hover:bg-muted/40 transition-colors ${
                          editingId === item.id ? 'bg-primary/5 border-l-2 border-primary' : ''
                        }`}
                      >
                        {/* Shortcut */}
                        <TableCell className="px-4 py-3.5 font-mono font-semibold text-xs text-primary">
                          {item.shortcut}
                          {item.isDefault && (
                            <Badge variant="outline" className="ml-1.5 text-[9px] px-1 py-0 border-amber-500/30 text-amber-600">
                              MẶC ĐỊNH
                            </Badge>
                          )}
                        </TableCell>

                        {/* Title */}
                        <TableCell className="px-4 py-3.5 font-medium text-xs text-foreground max-w-[120px] truncate">
                          {item.title}
                        </TableCell>

                        {/* Scope */}
                        <TableCell className="px-4 py-3.5">
                          <div className="flex flex-col gap-1">
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 font-normal">
                              👥 {item.scope === 'shop' ? 'Chung shop' : 'Cá nhân'}
                            </Badge>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
                              🌐 {item.channelIds?.length ? `${item.channelIds.length} kênh` : 'Mọi kênh'}
                            </Badge>
                          </div>
                        </TableCell>

                        {/* Content */}
                        <TableCell className="px-4 py-3.5 max-w-[200px]">
                          <p className="text-muted-foreground text-xs line-clamp-2 leading-relaxed">
                            {item.content}
                          </p>
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="px-4 py-3.5 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEditItem(item)}
                              className="h-7 text-xs font-medium gap-1"
                            >
                              <Edit3 className="w-3 h-3 text-muted-foreground" /> Sửa
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteItem(item.id)}
                              disabled={deletingId === item.id}
                              className="h-7 text-xs font-medium gap-1"
                            >
                              {deletingId === item.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Trash2 className="w-3 h-3" />
                              )}
                              {' '}Xoá
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="py-12 text-center text-xs text-muted-foreground">
                        Chưa có mẫu trả lời nhanh nào.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
