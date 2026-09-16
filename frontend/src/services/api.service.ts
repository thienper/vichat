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

  /** Clear local session and force re-login when the refresh flow fails. */
  private static handleSessionExpired(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('user');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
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

    let res = await doFetch(this.getToken());

    // On 401, attempt a single refresh (deduped) then retry the original call (except for auth endpoints).
    if (res.status === 401 && !endpoint.startsWith('/auth/refresh') && !endpoint.startsWith('/auth/login')) {
      const newToken = await this.refreshAccessToken();
      if (newToken) {
        res = await doFetch(newToken);
      } else {
        this.handleSessionExpired();
        const data = await res.json().catch(() => ({}));
        throw new Error(
          extractErrorMessage(data, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'),
        );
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
   * Returns the new token, or null if refresh failed.
   */
  private static refreshPromise: Promise<string | null> | null = null;

  private static refreshAccessToken(): Promise<string | null> {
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
        if (!res.ok) return null;
        const data = await res.json();
        const token: string | undefined = data?.accessToken;
        if (token && typeof window !== 'undefined') {
          localStorage.setItem('accessToken', token);
        }
        return token ?? null;
      } catch {
        return null;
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

    let res = await doFetch(this.getToken());

    if (res.status === 401) {
      const newToken = await this.refreshAccessToken();
      if (newToken) {
        res = await doFetch(newToken);
      } else {
        this.handleSessionExpired();
        const data = await res.json().catch(() => ({}));
        throw new Error(
          extractErrorMessage(data, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'),
        );
      }
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(extractErrorMessage(data, `API Error (${res.status})`));
    }
    return data as T;
  }
}

