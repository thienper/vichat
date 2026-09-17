'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Loader2,
  Check,
  X,
  FileText,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { AdminBlogService } from '@/services/admin-blog.service';
import { AdminApiService } from '@/services/admin-api.service';
import BlogRichTextEditor from '@/components/editor/BlogRichTextEditor';
import toast from 'react-hot-toast';

const CATEGORY_PRESETS = [
  { value: 'tin-tuc', label: 'Tin tức', color: 'sky' },
  { value: 'tinh-nang-moi', label: 'Tính năng mới', color: 'emerald' },
  { value: 'ai', label: 'Công nghệ AI', color: 'indigo' },
  { value: 'anti-ban', label: 'Anti-ban Zalo', color: 'emerald' },
  { value: 'omnichannel', label: 'Bán hàng Đa kênh', color: 'primary' },
  { value: 'growth', label: 'Chiến lược ROI', color: 'amber' },
  { value: 'huong-dan', label: 'Hướng dẫn Sử dụng', color: 'purple' },
];

export default function CreateBlogPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('tin-tuc');
  const [categoryLabel, setCategoryLabel] = useState('Tin tức');
  const [categoryColor, setCategoryColor] = useState('sky');
  const [authorName, setAuthorName] = useState('');
  const [authorAvatar, setAuthorAvatar] = useState('');
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email: string;
    displayName: string;
    role: string;
    avatarUrl?: string;
  } | null>(null);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED'>('DRAFT');

  const [thumbnail, setThumbnail] = useState('');
  const [thumbnailKey, setThumbnailKey] = useState('');
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);

  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Automatically bind logged-in admin user as author
  useEffect(() => {
    const user = AdminApiService.getCurrentUser();
    if (user) {
      setCurrentUser(user);
      const name = user.displayName || user.email.split('@')[0] || 'ViChat Admin';
      setAuthorName(name);
      if (user.avatarUrl) setAuthorAvatar(user.avatarUrl);
    } else {
      setAuthorName('ViChat Team');
    }
  }, []);

  // Auto-generate slug preview
  const handleTitleChange = (val: string) => {
    setTitle(val);
    const generated = val
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
    setSlug(generated);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = CATEGORY_PRESETS.find((c) => c.value === e.target.value);
    if (selected) {
      setCategory(selected.value);
      setCategoryLabel(selected.label);
      setCategoryColor(selected.color);
    } else {
      setCategory(e.target.value);
      setCategoryLabel(e.target.value);
      setCategoryColor('primary');
    }
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingThumbnail(true);
      const res = await AdminBlogService.uploadThumbnail(file);
      setThumbnail(res.url);
      setThumbnailKey(res.key);
      toast.success('Đã tải ảnh đại diện lên thành công');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Tải ảnh đại diện thất bại');
    } finally {
      setIsUploadingThumbnail(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Vui lòng nhập tiêu đề bài viết');
      return;
    }

    if (!content.trim()) {
      toast.error('Vui lòng nhập nội dung chi tiết bài viết');
      return;
    }

    try {
      setSubmitting(true);
      const blog = await AdminBlogService.create({
        title: title.trim(),
        slug: slug.trim() || undefined,
        category,
        categoryLabel,
        categoryColor,
        authorName: authorName.trim() || undefined,
        authorAvatar: authorAvatar.trim() || undefined,
        status,
        thumbnail: thumbnail.trim() || undefined,
        thumbnailKey: thumbnailKey.trim() || undefined,
        summary: summary.trim() || undefined,
        content,
      });

      toast.success('Đã tạo bài viết thành công!');
      router.push('/admin/blogs');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Tạo bài viết thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-20 max-w-5xl mx-auto">
      {/* Hidden thumbnail input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleThumbnailUpload}
        className="hidden"
      />

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md py-3 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/blogs"
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Tạo Bài Viết Mới
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Điền đầy đủ thông tin và biên tập nội dung bài viết trước khi xuất bản
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/blogs"
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
          >
            Hủy bỏ
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-600/20 transition cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>{status === 'PUBLISHED' ? 'ĐĂNG BÀI VIẾT' : 'LƯU BẢN NHÁP'}</span>
          </button>
        </div>
      </div>

      {/* Main Form Fields */}
      <div className="space-y-5 bg-white dark:bg-slate-900 p-5 sm:p-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        {/* 1. Tiêu đề bài viết */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
            Tiêu đề bài viết <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="Nhập tiêu đề bài viết thu hút độc giả..."
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 outline-none transition"
          />
          {slug && (
            <div className="text-[11px] text-slate-400 font-mono">
              Đường dẫn dự kiến: <span className="text-blue-500">/blog/{slug}</span>
            </div>
          )}
        </div>

        {/* 2. Row: Danh mục, Tác giả, Trạng thái xuất bản */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {/* Danh mục */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Danh mục bài viết
            </label>
            <select
              value={category}
              onChange={handleCategoryChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 transition cursor-pointer"
            >
              {CATEGORY_PRESETS.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tác giả (Tự động lấy từ tài khoản đang đăng nhập) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Tác giả bài viết
              </label>
              {currentUser && authorName !== (currentUser.displayName || currentUser.email) && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthorName(currentUser.displayName || currentUser.email.split('@')[0]);
                    setAuthorAvatar(currentUser.avatarUrl || '');
                  }}
                  className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline font-medium"
                >
                  Dùng lại tài khoản tôi
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="VD: ViChat Admin..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-900 dark:text-white outline-none focus:border-blue-500 transition"
              />
              <div className="absolute left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 flex items-center justify-center text-[10px] font-bold overflow-hidden">
                {authorAvatar ? (
                  <img src={authorAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  authorName ? authorName.charAt(0).toUpperCase() : <UserCheck className="w-3 h-3" />
                )}
              </div>
            </div>
            <p className="text-[10px] text-slate-400 truncate">
              {currentUser ? 'Đã liên kết tài khoản đang đăng nhập' : 'Tác giả bài viết'}
            </p>
          </div>

          {/* Trạng thái xuất bản */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Trạng thái xuất bản
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'DRAFT' | 'PUBLISHED')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500 transition cursor-pointer font-medium"
            >
              <option value="DRAFT">Bản nháp (Lưu trữ nội bộ)</option>
              <option value="PUBLISHED">Đã xuất bản (Công khai)</option>
            </select>
          </div>
        </div>

        {/* 3. Ảnh đại diện bài viết (Thumbnail) */}
        <div className="space-y-2 pt-2">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
            Ảnh đại diện bài viết (Thumbnail)
          </label>
          <div className="flex flex-col sm:flex-row items-start gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800">
            {/* Image Preview Box */}
            <div className="w-40 h-24 rounded-lg bg-slate-200 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 relative group">
              {thumbnail ? (
                <>
                  <img src={thumbnail} alt="Thumbnail preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnail('');
                      setThumbnailKey('');
                    }}
                    title="Xóa ảnh"
                    className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/80 text-white hover:bg-rose-600 transition opacity-0 group-hover:opacity-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <div className="text-center text-slate-400 p-2">
                  <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-60" />
                  <span className="text-[11px]">Chưa có ảnh</span>
                </div>
              )}
            </div>

            {/* Upload & URL Input Controls */}
            <div className="flex-1 space-y-2.5 w-full">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingThumbnail}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 border border-blue-200 dark:border-blue-800 text-xs font-semibold transition cursor-pointer"
                >
                  {isUploadingThumbnail ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Tải ảnh đại diện từ máy tính</span>
                </button>
                {thumbnail && (
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Đã có ảnh
                  </span>
                )}
              </div>

              <input
                type="url"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
                placeholder="Hoặc dán trực tiếp liên kết URL ảnh..."
                className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>
        </div>

        {/* 4. Tóm tắt ngắn (Summary) */}
        <div className="space-y-1.5 pt-1">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
            Tóm tắt ngắn (Summary)
          </label>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Mô tả tóm tắt ngắn gọn về bài viết để hiển thị trên thẻ bài viết tin tức..."
            className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:border-blue-500 outline-none transition"
          />
        </div>

        {/* 5. Nội dung chi tiết (Rich Text Editor & HTML) */}
        <div className="space-y-1.5 pt-1">
          <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
            Nội dung chi tiết bài viết (Rich Text Editor &amp; HTML) <span className="text-rose-500">*</span>
          </label>
          <BlogRichTextEditor
            value={content}
            onChange={setContent}
            placeholder="Bắt đầu soạn thảo bài viết của bạn tại đây..."
            minHeight={450}
          />
        </div>
      </div>
    </form>
  );
}
