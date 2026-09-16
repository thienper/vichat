const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export class AdminApiService {
  private static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('vichat_admin_token');
  }

  public static setSession(token: string, user: Record<string, unknown>): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('vichat_admin_token', token);
    localStorage.setItem('vichat_admin_user', JSON.stringify(user));
  }

  public static clearSession(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('vichat_admin_token');
    localStorage.removeItem('vichat_admin_user');
  }

  public static getCurrentUser(): {
    id: string;
    email: string;
    displayName: string;
    role: string;
    avatarUrl?: string;
  } | null {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem('vichat_admin_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  public static isAuthenticated(): boolean {
    return !!this.getToken();
  }

  public static async request<T = unknown>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(BASE_URL.includes('ngrok') ? { 'ngrok-skip-browser-warning': '69420' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };


    // Ensure endpoint has /api/v1 prefix if not already present
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const apiPath = cleanEndpoint.startsWith('/api/v1') ? cleanEndpoint : `/api/v1${cleanEndpoint}`;
    const url = `${BASE_URL.replace(/\/$/, '')}${apiPath}`;

    const res = await fetch(url, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      const data = await res.json().catch(() => ({}));
      const isLoginEndpoint = cleanEndpoint.includes('/auth/login');

      if (isLoginEndpoint) {
        const message = Array.isArray(data.message)
          ? data.message.join(', ')
          : data.message || 'Email hoặc mật khẩu không chính xác';
        throw new Error(message);
      }

      this.clearSession();
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
      throw new Error(data.message || 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.');
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || `Lỗi yêu cầu: ${res.statusText}`;
      throw new Error(message);
    }

    return data as T;
  }

  // ── Convenience helpers ──
  public static get<T = unknown>(
    endpoint: string,
    params?: Record<string, unknown>,
    init?: RequestInit,
  ): Promise<T> {
    let url = endpoint;
    if (params) {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null && val !== '') {
          query.append(key, String(val));
        }
      });
      const queryString = query.toString();
      if (queryString) {
        url += (url.includes('?') ? '&' : '?') + queryString;
      }
    }
    return this.request<T>(url, { ...init, method: 'GET' });
  }

  public static post<T = unknown>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public static patch<T = unknown>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public static delete<T = unknown>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  // ── Cloudflare R2 Banner Upload ──
  public static async uploadBannerImage(file: File): Promise<{ url: string; key: string }> {
    const token = this.getToken();
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {
      ...(BASE_URL.includes('ngrok') ? { 'ngrok-skip-browser-warning': '69420' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const url = `${BASE_URL.replace(/\/$/, '')}/api/v1/admin/banners/upload`;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Lỗi tải ảnh lên Cloudflare R2';
      throw new Error(message);
    }

    return data as { url: string; key: string };
  }

  public static async deleteUploadedImage(keyOrUrl: string): Promise<{ success: boolean; key: string }> {
    return this.post<{ success: boolean; key: string }>('/admin/banners/upload/delete', {
      keyOrUrl,
    });
  }

  // ── Demo Bookings ──
  public static async getDemoBookings(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<{
    items: Array<{
      id: string;
      fullName: string;
      phone: string;
      email: string;
      companyName?: string;
      businessScale?: string;
      notes?: string;
      status: 'pending' | 'processing' | 'completed' | 'cancelled';
      source?: string;
      bannerId?: string;
      adminNotes?: string;
      processedBy?: string;
      processedAt?: string;
      createdAt: string;
      updatedAt: string;
    }>;
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.get('/admin/demo-bookings', params as Record<string, unknown>);
  }

  public static async getDemoBookingStats(): Promise<{
    total: number;
    pending: number;
    processing: number;
    completed: number;
    cancelled: number;
  }> {
    return this.get('/admin/demo-bookings/stats');
  }

  public static async getDemoBooking(id: string): Promise<Record<string, unknown>> {
    return this.get(`/admin/demo-bookings/${id}`);
  }

  public static async updateDemoBookingStatus(
    id: string,
    status: string,
    adminNotes?: string,
  ): Promise<Record<string, unknown>> {
    return this.patch(`/admin/demo-bookings/${id}/status`, { status, adminNotes });
  }

  public static async deleteDemoBooking(id: string): Promise<{ success: boolean; message: string }> {
    return this.delete(`/admin/demo-bookings/${id}`);
  }
}

