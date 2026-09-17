// NEXT_PUBLIC_API_URL is the API origin only (e.g. http://localhost:3001).
// Always append the /api/v1 prefix here so callers can pass bare endpoints
// like '/auth/login' regardless of whether the env includes the prefix.
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');
const API_BASE_URL = API_ORIGIN.endsWith('/api/v1') ? API_ORIGIN : `${API_ORIGIN}/api/v1`;

/** Normalize a backend error payload into a single human-readable string. */
function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object' && 'message' in payload) {
    const msg = (payload as { message: unknown }).message;
    if (Array.isArray(msg)) return msg.join(', ');
    if (typeof msg === 'string' && msg.length) return msg;
  }
  return fallback;
}

export class ApiService {
  /** Get current stored access token (Bearer). */
  private static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
  }

  /** Clear local session and force re-login when session is explicitly expired. */
  private static handleSessionExpired(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login?error=expired';
    }
  }

  /** Clear local session and force re-login when account is blocked by admin. */
  private static handleSessionBlocked(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login?error=blocked';
    }
  }

  /** Core request with automatic 401 → refresh → retry. */
  private static async request<T>(
    method: string,
    endpoint: string,
    body?: unknown,
  ): Promise<T> {
    const doFetch = (token: string | null): Promise<Response> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      return fetch(`${API_BASE_URL}${endpoint}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        credentials: 'include', // send the HttpOnly refresh cookie to /auth/*
      });
    };

    let res: Response;
    try {
      res = await doFetch(this.getToken());
    } catch (fetchErr) {
      throw new Error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau.');
    }

    // On 401, attempt a single refresh (deduped) then retry the original call (except for auth endpoints).
    if (res.status === 401 && !endpoint.startsWith('/auth/refresh') && !endpoint.startsWith('/auth/login')) {
      const refreshResult = await this.refreshAccessToken();
      if (refreshResult.token) {
        try {
          res = await doFetch(refreshResult.token);
        } catch {
          throw new Error('Không thể kết nối đến máy chủ.');
        }
      } else if (refreshResult.isBlocked) {
        this.handleSessionBlocked();
        throw new Error('Tài khoản của bạn đã bị vô hiệu hóa bởi Quản trị viên hệ thống.');
      } else if (refreshResult.isExpired) {
        this.handleSessionExpired();
        const data = await res.json().catch(() => ({}));
        throw new Error(
          extractErrorMessage(data, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'),
        );
      } else {
        // Network error / Server restart during refresh -> DO NOT log out, throw network error
        throw new Error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
      }
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(extractErrorMessage(data, `API Error (${res.status})`));
    }
    return data as T;
  }

  /**
   * Exchange the HttpOnly refresh cookie for a new access token.
   * Deduped: concurrent 401s share one refresh request.
   * Returns token result with distinction between expired, blocked, and network error.
   */
  private static refreshPromise: Promise<{ token: string | null; isBlocked?: boolean; isExpired?: boolean; isNetworkError?: boolean }> | null = null;

  private static refreshAccessToken(): Promise<{ token: string | null; isBlocked?: boolean; isExpired?: boolean; isNetworkError?: boolean }> {
    if (this.refreshPromise) return this.refreshPromise;
    this.refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true',
          },
          credentials: 'include', // sends the refresh cookie
        });
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          const token: string | undefined = data?.accessToken;
          if (token && typeof window !== 'undefined') {
            localStorage.setItem('accessToken', token);
          }
          return { token: token ?? null };
        }

        if (res.status === 401 || res.status === 403) {
          const data = await res.json().catch(() => ({}));
          const msg = extractErrorMessage(data, '').toLowerCase();
          const isBlocked = msg.includes('khóa') || msg.includes('vô hiệu hóa') || msg.includes('tạm ngưng');
          return { token: null, isBlocked, isExpired: !isBlocked };
        }

        // 500, 502, 503... Server Error
        return { token: null, isNetworkError: true };
      } catch {
        // Network error / server restarting
        return { token: null, isNetworkError: true };
      } finally {
        this.refreshPromise = null;
      }
    })();
    return this.refreshPromise;
  }

  static async get<T>(endpoint: string): Promise<T> {
    return this.request<T>('GET', endpoint);
  }

  static async post<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', endpoint, body);
  }

  static async put<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', endpoint, body);
  }

  static async patch<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', endpoint, body);
  }

  static async delete<T>(endpoint: string, body?: unknown): Promise<T> {
    return this.request<T>('DELETE', endpoint, body);
  }

  static async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    const doFetch = (token: string | null): Promise<Response> => {
      const headers: Record<string, string> = {
        'ngrok-skip-browser-warning': 'true',
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      return fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers,
        body: formData,
        credentials: 'include',
      });
    };

    let res: Response;
    try {
      res = await doFetch(this.getToken());
    } catch {
      throw new Error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
    }

    if (res.status === 401) {
      const refreshResult = await this.refreshAccessToken();
      if (refreshResult.token) {
        try {
          res = await doFetch(refreshResult.token);
        } catch {
          throw new Error('Không thể kết nối đến máy chủ.');
        }
      } else if (refreshResult.isBlocked) {
        this.handleSessionBlocked();
        throw new Error('Tài khoản của bạn đã bị vô hiệu hóa bởi Quản trị viên hệ thống.');
      } else if (refreshResult.isExpired) {
        this.handleSessionExpired();
        const data = await res.json().catch(() => ({}));
        throw new Error(
          extractErrorMessage(data, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'),
        );
      } else {
        throw new Error('Không thể kết nối đến máy chủ.');
      }
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(extractErrorMessage(data, `API Error (${res.status})`));
    }
    return data as T;
  }
}

