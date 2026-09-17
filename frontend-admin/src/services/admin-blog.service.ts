import { AdminApiService } from './admin-api.service';

export interface AdminBlogItem {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  thumbnail: string | null;
  thumbnailKey: string | null;
  category: string;
  categoryLabel: string | null;
  categoryColor: string | null;
  authorName: string;
  authorAvatar: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  views: number;
  readTime: string | null;
  isFeatured: boolean;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBlogStats {
  total: number;
  published: number;
  drafts: number;
  totalViews: number;
}

export interface BlogInput {
  title: string;
  slug?: string;
  summary?: string;
  content: string;
  thumbnail?: string;
  thumbnailKey?: string;
  category?: string;
  categoryLabel?: string;
  categoryColor?: string;
  authorName?: string;
  authorAvatar?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  readTime?: string;
  isFeatured?: boolean;
  tags?: string[];
}

export interface BlogListResponse {
  items: AdminBlogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export class AdminBlogService {
  /**
   * Lấy danh sách bài viết
   */
  static async list(params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    status?: string;
  }): Promise<BlogListResponse> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.search) searchParams.set('search', params.search);
    if (params?.category && params.category !== 'all') searchParams.set('category', params.category);
    if (params?.status && params.status !== 'all') searchParams.set('status', params.status);

    const queryStr = searchParams.toString() ? `?${searchParams.toString()}` : '';
    return AdminApiService.request<BlogListResponse>(`/admin/blogs${queryStr}`);
  }

  /**
   * Thống kê blog
   */
  static async getStats(): Promise<AdminBlogStats> {
    return AdminApiService.request<AdminBlogStats>('/admin/blogs/stats');
  }

  /**
   * Lấy chi tiết bài viết
   */
  static async get(id: string): Promise<AdminBlogItem> {
    return AdminApiService.request<AdminBlogItem>(`/admin/blogs/${id}`);
  }

  /**
   * Tạo bài viết mới
   */
  static async create(data: BlogInput): Promise<AdminBlogItem> {
    return AdminApiService.request<AdminBlogItem>('/admin/blogs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Cập nhật bài viết
   */
  static async update(id: string, data: Partial<BlogInput>): Promise<AdminBlogItem> {
    return AdminApiService.request<AdminBlogItem>(`/admin/blogs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  /**
   * Cập nhật trạng thái bài viết
   */
  static async updateStatus(
    id: string,
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED',
  ): Promise<AdminBlogItem> {
    return AdminApiService.request<AdminBlogItem>(`/admin/blogs/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  /**
   * Xóa bài viết
   */
  static async delete(id: string): Promise<{ success: boolean; message: string }> {
    return AdminApiService.request<{ success: boolean; message: string }>(`/admin/blogs/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Upload ảnh thumbnail lên máy chủ R2
   */
  static async uploadThumbnail(file: File): Promise<{ url: string; key: string }> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('vichat_admin_token') : null;
    const formData = new FormData();
    formData.append('file', file);

    const cleanEndpoint = '/api/v1/admin/blogs/upload-thumbnail';
    const url = `${BASE_URL.replace(/\/$/, '')}${cleanEndpoint}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Tải ảnh lên thất bại' }));
      throw new Error(err.message || 'Tải ảnh lên thất bại');
    }

    return res.json();
  }

  /**
   * Upload ảnh nội dung bài viết
   */
  static async uploadContentImage(file: File): Promise<{ url: string; key: string }> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('vichat_admin_token') : null;
    const formData = new FormData();
    formData.append('file', file);

    const cleanEndpoint = '/api/v1/admin/blogs/upload-content-image';
    const url = `${BASE_URL.replace(/\/$/, '')}${cleanEndpoint}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Tải ảnh bài viết thất bại' }));
      throw new Error(err.message || 'Tải ảnh bài viết thất bại');
    }

    return res.json();
  }
}
