'use client';

import React, { useState, useEffect, useLayoutEffect, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Eye,
  Share2,
  Check,
  ChevronRight,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BlogService, PublicBlogDetail } from '@/services/blog.service';
import toast from 'react-hot-toast';

export default function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = use(params);
  const slug = resolvedParams.slug;

  const [article, setArticle] = useState<PublicBlogDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Luôn đưa trang về đầu khi vào bài mới. Nếu không, vị trí cuộn của trang
  // danh sách (đang ở dưới) được giữ lại và người dùng thấy footer trước nội dung.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [slug]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    BlogService.getArticleBySlug(slug)
      .then((data) => {
        if (!mounted) return;
        setArticle(data);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        const error = err as Error;
        setError(error.message || 'Không tìm thấy bài viết');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success('Đã sao chép liên kết bài viết');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '15/09/2026';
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

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-foreground font-sans transition-colors duration-200 flex flex-col justify-between">
      {/* Universal Header */}
      <LandingHeader isLandingPage={false} />

      <div className="flex-1 pt-28 sm:pt-32 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {/* Back to Blog */}
          <div className="mb-6">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-primary transition group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span>Quay lại tất cả bài viết</span>
            </Link>
          </div>

          {loading ? (
            <div className="animate-pulse space-y-8 min-h-[900px]" aria-busy="true" aria-label="Đang tải bài viết">
              <div className="space-y-4">
                <div className="h-6 w-28 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="h-9 sm:h-11 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-9 sm:h-11 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-4 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="pt-2 pb-6 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800" />
                    <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="h-4 w-56 rounded bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
              <div className="w-full h-72 sm:h-96 md:h-[420px] rounded-3xl bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-3">
                {[100, 95, 100, 80, 100, 90, 60].map((w, i) => (
                  <div key={i} className="h-4 rounded bg-slate-100 dark:bg-slate-800/70" style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          ) : error || !article ? (
            <div className="py-20 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
              <BookOpen className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Không tìm thấy bài viết</h2>
              <p className="text-xs text-slate-400 mt-1">Bài viết có thể đã bị gỡ hoặc đường dẫn không chính xác.</p>
              <Button asChild className="mt-6 rounded-full">
                <Link href="/blog">Về trang danh sách bài viết</Link>
              </Button>
            </div>
          ) : (
            <article className="space-y-8">
              {/* Article Header */}
              <div className="space-y-4 text-left">
                <Badge
                  variant="outline"
                  className="px-3 py-1 rounded-full bg-primary/10 text-primary border-primary/20 text-xs font-semibold"
                >
                  {article.categoryLabel || article.category}
                </Badge>

                <h1 className="text-2xl sm:text-4xl md:text-[42px] font-black text-slate-900 dark:text-white tracking-tight leading-[1.2]">
                  {article.title}
                </h1>

                {article.summary && (
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    {article.summary}
                  </p>
                )}

                {/* Author & Meta Row */}
                <div className="pt-2 pb-6 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        article.authorAvatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'
                      }
                      alt={article.authorName}
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shadow-xs"
                    />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                        {article.authorName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(article.publishedAt || article.createdAt)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {article.readTime || '5 phút đọc'}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5" />
                      {article.views} lượt xem
                    </span>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      title="Sao chép liên kết chia sẻ"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer ml-2"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Share2 className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Đã chép link' : 'Chia sẻ'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Featured Image */}
              {article.thumbnail && (
                <div className="w-full h-72 sm:h-96 md:h-[420px] rounded-3xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800 shadow-lg">
                  <img
                    src={article.thumbnail}
                    alt={article.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Main Content Area */}
              <div
                className="prose prose-slate dark:prose-invert lg:prose-lg max-w-none text-slate-800 dark:text-slate-200 leading-relaxed space-y-4 pt-4"
                dangerouslySetInnerHTML={{ __html: article.content }}
              />

              {/* Tags */}
              {article.tags && article.tags.length > 0 && (
                <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800 flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-slate-400 font-semibold">Chủ đề:</span>
                  {article.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Related Articles Section */}
              {article.related && article.related.length > 0 && (
                <div className="pt-12 border-t border-slate-200/80 dark:border-slate-800 space-y-6">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    Bài viết cùng chủ đề
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {article.related.map((rel) => (
                      <Link
                        key={rel.id}
                        href={`/blog/${rel.slug}`}
                        className="group p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary/40 hover:shadow-md transition space-y-2.5 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          {rel.thumbnail && (
                            <div className="h-32 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                              <img
                                src={rel.thumbnail}
                                alt={rel.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          )}
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-primary transition-colors">
                            {rel.title}
                          </h4>
                        </div>
                        <span className="text-[11px] font-semibold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          Đọc tiếp <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom CTA Banner */}
              <div className="mt-16 p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-primary-600 via-indigo-600 to-purple-600 text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-2 text-center md:text-left">
                  <h3 className="text-xl sm:text-2xl font-bold">
                    Trải nghiệm ViChat Pro 30 ngày hoàn toàn miễn phí
                  </h3>
                  <p className="text-xs sm:text-sm text-white/80 max-w-lg leading-relaxed">
                    Tăng 300% hiệu suất chốt đơn với Trợ lý AI và đồng bộ đa kênh Zalo, Facebook, TikTok Shop.
                  </p>
                </div>

                <Button
                  asChild
                  size="lg"
                  className="rounded-full bg-white text-primary hover:bg-white/90 font-bold px-6 h-12 shadow-lg shrink-0"
                >
                  <Link href="/login?mode=register" className="flex items-center gap-2">
                    <span>Đăng ký dùng thử</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </article>
          )}
        </div>
      </div>

      {/* Universal Footer */}
      <LandingFooter isLandingPage={false} />
    </div>
  );
}
