import { ApiService } from './api.service';

export interface PublicBlogItem {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  thumbnail: string | null;
  category: string;
  categoryLabel: string | null;
  categoryColor: string | null;
  authorName: string;
  authorAvatar: string | null;
  readTime: string | null;
  views: number;
  isFeatured: boolean;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
}

export interface PublicBlogDetail extends PublicBlogItem {
  content: string;
  related?: Array<{
    id: string;
    title: string;
    slug: string;
    summary: string | null;
    thumbnail: string | null;
    category: string;
    categoryLabel: string | null;
    categoryColor: string | null;
    readTime: string | null;
    publishedAt: string | null;
  }>;
}

export interface BlogCategoryItem {
  key: string;
  label: string;
  color: string;
  count: number;
}

export interface PublicBlogListResponse {
  items: PublicBlogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export class BlogService {
  /**
   * Lấy danh sách bài viết công khai
   */
  static async getPublishedArticles(params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
    featured?: boolean;
  }): Promise<PublicBlogListResponse> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.category && params.category !== 'all') searchParams.set('category', params.category);
    if (params?.search && params.search.trim()) searchParams.set('search', params.search.trim());
    if (params?.featured !== undefined) searchParams.set('featured', String(params.featured));

    const queryStr = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return ApiService.get<PublicBlogListResponse>(`/article${queryStr}`);
  }

  /**
   * Lấy danh sách các danh mục có bài viết
   */
  static async getCategories(): Promise<BlogCategoryItem[]> {
    return ApiService.get<BlogCategoryItem[]>('/article/categories');
  }

  /**
   * Lấy chi tiết bài viết công khai theo slug
   */
  static async getArticleBySlug(slug: string): Promise<PublicBlogDetail> {
    return ApiService.get<PublicBlogDetail>(`/article/${encodeURIComponent(slug)}`);
  }
}
