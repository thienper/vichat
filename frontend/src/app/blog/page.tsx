'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Search,
  Clock,
  Calendar,
  ChevronRight,
  ArrowRight,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import LandingHeader from '@/components/landing/LandingHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import { BlogService, PublicBlogItem } from '@/services/blog.service';

const INITIAL_FALLBACK_POSTS: PublicBlogItem[] = [
  {
    id: 'anti-ban-zalo-marketing-2026',
    title: 'Bí kíp bảo vệ tài khoản Zalo cá nhân không bị khóa khi gửi tin nhắn hàng loạt 2026',
    slug: 'bi-kip-bao-ve-tai-khoan-zalo-khong-bi-khoa-2026',
    summary:
      'Tìm hiểu thuật toán phân bổ tần suất sinh học, giới hạn dồn tin và cách ViChat bảo vệ tài khoản Zalo an toàn 100% khi tư vấn khách hàng quy mô lớn.',
    category: 'anti-ban',
    categoryLabel: 'Anti-ban Zalo',
    categoryColor: 'emerald',
    thumbnail: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80',
    readTime: '6 phút đọc',
    views: 342,
    isFeatured: true,
    tags: ['Zalo', 'Anti-ban'],
    publishedAt: '2026-09-15T08:00:00Z',
    createdAt: '2026-09-15T08:00:00Z',
    authorName: 'Nghiêm Chí Thiện',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
  },
  {
    id: 'ai-copilot-sales-closing',
    title: 'Cách huấn luyện Trợ lý AI Co-pilot tự động chốt đơn và tra cứu bảng giá chỉ trong 0.5s',
    slug: 'ai-copilot-sales-closing',
    summary:
      'Hướng dẫn từng bước cấu hình Prompt Persona, nạp catalog sản phẩm để AI tư vấn thông minh, tự động gửi ảnh thực tế và chốt đơn ngay trên đoạn chat.',
    category: 'ai',
    categoryLabel: 'Công nghệ AI',
    categoryColor: 'indigo',
    thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80',
    readTime: '8 phút đọc',
    views: 512,
    isFeatured: true,
    tags: ['AI', 'Prompt'],
    publishedAt: '2026-09-12T08:00:00Z',
    createdAt: '2026-09-12T08:00:00Z',
    authorName: 'Đội ngũ Kỹ thuật ViChat',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
  },
  {
    id: 'omnichannel-inbox-architecture',
    title: 'Hợp nhất Zalo, Facebook, TikTok, Shopee và Telegram về một màn hình Cockpit duy nhất',
    slug: 'omnichannel-inbox-architecture',
    summary:
      'Giải pháp dập tắt tình trạng sót tin nhắn khách hàng, phân chia hội thoại tự động cho nhân viên và tăng tỷ lệ chuyển đổi đơn hàng lên 300%.',
    category: 'omnichannel',
    categoryLabel: 'Bán hàng đa kênh',
    categoryColor: 'primary',
    thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80',
    readTime: '5 phút đọc',
    views: 289,
    isFeatured: false,
    tags: ['Omnichannel', 'Cockpit'],
    publishedAt: '2026-09-08T08:00:00Z',
    createdAt: '2026-09-08T08:00:00Z',
    authorName: 'Phan Minh Tuấn',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
  },
  {
    id: 'roi-optimization-saas',
    title: 'Mô hình tính ROI thực tế: Tiết kiệm 45% chi phí nhân sự chăm sóc khách hàng',
    slug: 'roi-optimization-saas',
    summary:
      'Phân tích chi tiết bài toán kinh tế khi áp dụng tự động hóa AI và bộ công cụ remarketing broadcast đa kênh cho doanh nghiệp vừa và nhỏ.',
    category: 'growth',
    categoryLabel: 'Chiến lược & ROI',
    categoryColor: 'amber',
    thumbnail: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800&auto=format&fit=crop&q=80',
    readTime: '7 phút đọc',
    views: 198,
    isFeatured: false,
    tags: ['ROI', 'Kinh tế'],
    publishedAt: '2026-09-02T08:00:00Z',
    createdAt: '2026-09-02T08:00:00Z',
    authorName: 'Nghiêm Chí Thiện',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'Tất cả bài viết' },
  { id: 'ai', label: 'Công nghệ AI' },
  { id: 'anti-ban', label: 'Anti-ban Zalo' },
  { id: 'omnichannel', label: 'Bán hàng Đa kênh' },
  { id: 'growth', label: 'Chiến lược ROI' },
  { id: 'tin-tuc', label: 'Tin tức' },
  { id: 'tinh-nang-moi', label: 'Tính năng mới' },
];

export default function BlogPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  // Bắt đầu rỗng + loading=true để hiện skeleton, tránh chớp dữ liệu mẫu trước dữ liệu thật
  const [posts, setPosts] = useState<PublicBlogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArticles = useCallback(async () => {
    try {
      setLoading(true);
      const res = await BlogService.getPublishedArticles({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery.trim() || undefined,
        limit: 20,
      });

      if (res && res.items && res.items.length > 0) {
        setPosts(res.items);
      } else if (!searchQuery && selectedCategory === 'all') {
        // Fallback to initial if DB has no posts yet
        setPosts(INITIAL_FALLBACK_POSTS);
      } else {
        setPosts([]);
      }
    } catch {
      // Fallback on network or initial load error
      const filtered = INITIAL_FALLBACK_POSTS.filter((post) => {
        const matchesCat = selectedCategory === 'all' || post.category === selectedCategory;
        const matchesSearch =
          post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (post.summary && post.summary.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesCat && matchesSearch;
      });
      setPosts(filtered);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchArticles();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchArticles]);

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
      {/* Universal Landing Header with Mega-Menu */}
      <LandingHeader isLandingPage={false} />

      {/* Hero Section */}
      <div className="flex-1">
        <section className="pt-28 sm:pt-32 pb-10 px-4 max-w-6xl mx-auto text-center space-y-4">
          <Badge variant="outline" className="px-3 py-1 rounded-full bg-primary/10 text-primary border-primary/20 text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5 mr-1.5" /> Kiến thức &amp; Xu hướng 2026
          </Badge>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
            Cẩm nang Bán hàng Đa kênh &amp; AI
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Kinh nghiệm thực chiến về tự động hóa chốt đơn, tối ưu AI Co-pilot, thuật toán Anti-ban Zalo và chiến lược tăng trưởng doanh thu bán lẻ.
          </p>

          {/* Search Bar */}
          <div className="pt-3 max-w-xl mx-auto flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm kiếm bài viết, chủ đề AI, Anti-ban..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-foreground outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition shadow-xs"
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-primary/40'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </section>

        {/* Articles Grid */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8" aria-busy="true" aria-label="Đang tải bài viết">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="animate-pulse bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden"
                >
                  <div className="h-52 sm:h-60 w-full bg-slate-200 dark:bg-slate-800" />
                  <div className="p-6 space-y-3">
                    <div className="h-3 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-5 w-11/12 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="space-y-2 pt-1">
                      <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                      <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                      <div className="h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800/70" />
                    </div>
                  </div>
                  <div className="px-6 pb-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
                    </div>
                    <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
              <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Không tìm thấy bài viết phù hợp</p>
              <p className="text-xs text-slate-400 mt-1">Vui lòng thử tìm kiếm với từ khóa khác</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              {posts.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl hover:border-primary/40 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    {/* Article Thumbnail */}
                    <div className="relative h-52 sm:h-60 w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <img
                        src={
                          post.thumbnail ||
                          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80'
                        }
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-4 left-4">
                        <span className="text-[11px] font-bold px-3 py-1 rounded-full border backdrop-blur-md bg-white/90 dark:bg-slate-900/90 shadow-xs text-primary border-primary/20">
                          {post.categoryLabel || post.category}
                        </span>
                      </div>
                    </div>

                    {/* Article Body */}
                    <div className="p-6 space-y-3">
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> {formatDate(post.publishedAt || post.createdAt)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {post.readTime || '5 phút đọc'}
                        </span>
                        {post.views > 0 && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" /> {post.views} lượt xem
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 group-hover:text-primary transition-colors leading-snug">
                        {post.title}
                      </h2>

                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-3 leading-relaxed">
                        {post.summary}
                      </p>
                    </div>
                  </div>

                  {/* Author & CTA */}
                  <div className="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={
                          post.authorAvatar ||
                          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80'
                        }
                        alt={post.authorName}
                        className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                      />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {post.authorName}
                      </span>
                    </div>

                    <span className="text-xs font-bold text-primary flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Đọc tiếp <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* CTA Banner */}
          <div className="mt-16 p-8 sm:p-10 rounded-3xl bg-gradient-to-r from-primary-600 via-indigo-600 to-purple-600 text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <h3 className="text-xl sm:text-2xl font-bold">
                Bắt đầu tự động hóa bán hàng đa kênh ngay hôm nay!
              </h3>
              <p className="text-xs sm:text-sm text-white/80 max-w-lg leading-relaxed">
                Trải nghiệm toàn bộ sức mạnh Trợ lý AI và bộ giáp Anti-ban bảo vệ tài khoản hoàn toàn miễn phí trong 30 ngày.
              </p>
            </div>

            <Button asChild size="lg" className="rounded-full bg-white text-primary hover:bg-white/90 font-bold px-6 h-12 shadow-lg shrink-0">
              <Link href="/login?mode=register" className="flex items-center gap-2">
                <span>Đăng ký dùng thử miễn phí</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>
        </main>
      </div>

      {/* Universal Landing Footer */}
      <LandingFooter isLandingPage={false} />
    </div>
  );
}
