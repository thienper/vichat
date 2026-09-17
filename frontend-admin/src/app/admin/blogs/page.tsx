'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Newspaper,
  Plus,
  Search,
  RotateCw,
  Eye,
  Edit3,
  Trash2,
  ExternalLink,
  CheckCircle2,
  FileText,
  Clock,
  Filter,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import {
  AdminBlogService,
  AdminBlogItem,
  AdminBlogStats,
} from '@/services/admin-blog.service';
import toast from 'react-hot-toast';

const CLIENT_PUBLIC_URL = process.env.NEXT_PUBLIC_CLIENT_URL || 'http://localhost:3000';

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<AdminBlogItem[]>([]);
  const [stats, setStats] = useState<AdminBlogStats | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(10);

  // Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Delete modal state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingTitle, setDeletingTitle] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchBlogs = useCallback(async () => {
    try {
      setLoading(true);
      const [res, statsRes] = await Promise.all([
        AdminBlogService.list({
          page,
          limit,
          search: searchTerm,
          status: statusFilter,
          category: categoryFilter,
        }),
        AdminBlogService.getStats().catch(() => null),
      ]);

      setBlogs(res.items || []);
      setTotal(res.total || 0);
      if (statsRes) setStats(statsRes);
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Không thể tải danh sách bài viết');
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchTerm, statusFilter, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBlogs();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchBlogs]);

  // Quick toggle status
  const handleToggleStatus = async (blog: AdminBlogItem) => {
    const nextStatus = blog.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await AdminBlogService.updateStatus(blog.id, nextStatus);
      toast.success(
        nextStatus === 'PUBLISHED'
          ? `Đã xuất bản bài viết "${blog.title}"`
          : `Đã chuyển về bản nháp`,
      );
      setBlogs((prev) =>
        prev.map((b) => (b.id === blog.id ? { ...b, status: nextStatus } : b)),
      );
      if (stats) {
        setStats({
          ...stats,
          published:
            nextStatus === 'PUBLISHED' ? stats.published + 1 : stats.published - 1,
          drafts: nextStatus === 'DRAFT' ? stats.drafts + 1 : stats.drafts - 1,
        });
      }
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Không thể cập nhật trạng thái');
    }
  };

  // Confirm delete
  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    try {
      setIsDeleting(true);
      await AdminBlogService.delete(deletingId);
      toast.success('Đã xóa bài viết thành công');
      setDeletingId(null);
      fetchBlogs();
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Xóa bài viết thất bại');
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-500/20">
            <Newspaper className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              Quản lý Blog &amp; Tin Tức
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Đăng bài viết, quản lý bài đăng ở trang giới thiệu và cổng tin tức
            </p>
          </div>
        </div>

        <Link
          href="/admin/blogs/create"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-md shadow-blue-600/20 transition-all hover:-translate-y-0.5 active:scale-[0.98] shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Viết Bài Mới</span>
        </Link>
      </div>

      {/* KPI Stats Ribbon */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Tổng bài viết</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stats.total}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Đã xuất bản</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{stats.published}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Bản nháp</p>
            <p className="text-2xl font-bold text-slate-600 dark:text-slate-300 mt-1">{stats.drafts}</p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Lượt đọc tích lũy</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{stats.totalViews}</p>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-3 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm kiếm bài viết..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-800 outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="PUBLISHED">Đã xuất bản</option>
            <option value="DRAFT">Bản nháp</option>
          </select>

          {/* Refresh button */}
          <button
            type="button"
            onClick={fetchBlogs}
            disabled={loading}
            title="Tải lại danh sách"
            className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 cursor-pointer transition"
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/40 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                <th className="py-3.5 px-4">Bài viết</th>
                <th className="py-3.5 px-3">Danh mục</th>
                <th className="py-3.5 px-3">Tác giả</th>
                <th className="py-3.5 px-3 text-center">Lượt xem</th>
                <th className="py-3.5 px-3 text-center">Trạng thái</th>
                <th className="py-3.5 px-3">Ngày đăng</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading && blogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <Loader2 className="w-7 h-7 mx-auto animate-spin text-blue-500 mb-2" />
                    <span>Đang tải danh sách bài viết...</span>
                  </td>
                </tr>
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <Newspaper className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">Không tìm thấy bài viết nào</p>
                    <p className="text-xs text-slate-400 mt-1">Hãy bấm "Viết Bài Mới" để tạo bài đăng đầu tiên</p>
                  </td>
                </tr>
              ) : (
                blogs.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors group"
                  >
                    {/* BÀI VIẾT: Thumbnail + Title + Slug */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-10 sm:w-16 sm:h-11 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/60 dark:border-slate-700/60">
                          {b.thumbnail ? (
                            <img
                              src={b.thumbnail}
                              alt={b.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <FileText className="w-5 h-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/admin/blogs/${b.id}/edit`}
                            className="font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition line-clamp-1"
                          >
                            {b.title}
                          </Link>
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono line-clamp-1 mt-0.5">
                            /{b.slug}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* DANH MỤC */}
                    <td className="py-3 px-3">
                      <span className="inline-block px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
                        {b.categoryLabel || b.category}
                      </span>
                    </td>

                    {/* TÁC GIẢ */}
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-medium">
                      {b.authorName}
                    </td>

                    {/* LƯỢT XEM */}
                    <td className="py-3 px-3 text-center">
                      <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-medium">
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                        <span>{b.views}</span>
                      </div>
                    </td>

                    {/* TRẠNG THÁI */}
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(b)}
                        title="Bấm để đổi trạng thái"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                          b.status === 'PUBLISHED'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/60'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            b.status === 'PUBLISHED' ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        <span>{b.status === 'PUBLISHED' ? 'Đã xuất bản' : 'Bản nháp'}</span>
                      </button>
                    </td>

                    {/* NGÀY ĐĂNG */}
                    <td className="py-3 px-3 text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(b.publishedAt || b.createdAt)}
                    </td>

                    {/* THAO TÁC */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Public Link */}
                        <a
                          href={`${CLIENT_PUBLIC_URL}/blog/${b.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Xem trang công khai"
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-blue-600 transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>

                        {/* Edit Link */}
                        <Link
                          href={`/admin/blogs/${b.id}/edit`}
                          title="Chỉnh sửa bài viết"
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setDeletingId(b.id);
                            setDeletingTitle(b.title);
                          }}
                          title="Xóa bài viết"
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 dark:divide-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Hiển thị trang {page} / {totalPages} (Tổng {total} bài viết)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Xác nhận xóa bài viết</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Thao tác này không thể hoàn tác.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              Bạn có chắc chắn muốn xóa bài viết: <span className="font-semibold text-slate-900 dark:text-white">"{deletingTitle}"</span>?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingId(null)}
                disabled={isDeleting}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition flex items-center gap-1.5"
              >
                {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Xóa bài viết</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
