import { ApiService } from './api.service';

export const USER_PROFILE_UPDATED_EVENT = 'vichat:user-profile-updated';

export interface UserProfile {
  id?: string;
  email?: string;
  displayName?: string;
  phone?: string;
  tenantName?: string;
  role?: string;
  avatarUrl?: string | null;
  hasManagedAvatar?: boolean;
  tenant?: { id?: string; name?: string };
  permissions?: string[];
  effectivePermissions?: string[];
}

export interface UserSession {
  id: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt: string | null;
  userAgent: string | null;
  ip: string | null;
  isCurrent: boolean;
  status: 'active' | 'expired' | 'revoked';
  canRevoke: boolean;
  canDelete: boolean;
}

export interface UpdateProfilePayload {
  displayName?: string;
  phone?: string;
  currentPassword: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  accessToken?: string;
  user?: UserProfile;
  devOtp?: string;
}

export interface RegisterDto {
  email: string;
  phone: string;
  fullName: string;
  companyName: string;
  password: string;
}

export class AuthService {
  /**
   * Login with email / username / phone + password.
   * Throws on failure (invalid credentials, network error, etc.) — no mock fallback.
   */
  static async login(usernameOrEmail: string, password: string): Promise<AuthResponse> {
    const data = await ApiService.post<AuthResponse>('/auth/login', {
      usernameOrEmail,
      password,
    });

    if (data.accessToken && data.user) {
      this.setSession(data.accessToken, data.user);
    }
    return data;
  }

  /**
   * Step 1 of registration: send OTP code via email.
   * Throws on failure — no mock fallback.
   */
  static async sendRegisterOtp(dto: RegisterDto): Promise<AuthResponse> {
    return await ApiService.post<AuthResponse>('/auth/register-otp', dto);
  }

  /**
   * Step 2 of registration: verify OTP code and complete account creation.
   * Throws on failure — no mock fallback.
   */
  static async verifyOtp(email: string, otp: string): Promise<AuthResponse> {
    const data = await ApiService.post<AuthResponse>('/auth/verify-otp', {
      email,
      otp,
    });

    if (data.accessToken && data.user) {
      this.setSession(data.accessToken, data.user);
    }
    return data;
  }

  /**
   * Yêu cầu gửi mã OTP khôi phục mật khẩu qua Email
   */
  static async sendForgotPasswordOtp(email: string): Promise<AuthResponse> {
    return await ApiService.post<AuthResponse>('/auth/forgot-password-otp', { email });
  }

  /**
   * Xác thực mã OTP và đặt lại mật khẩu mới
   */
  static async resetPassword(email: string, otp: string, newPassword: string): Promise<AuthResponse> {
    return await ApiService.post<AuthResponse>('/auth/reset-password', {
      email,
      otp,
      newPassword,
    });
  }

  /**
   * Refresh the access token using the HttpOnly refresh cookie.
   * (Also happens automatically via the ApiService interceptor on 401.)
   */
  static async refresh(): Promise<AuthResponse> {
    const data = await ApiService.post<AuthResponse>('/auth/refresh', {});
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('vichat:auth-updated'));
      }
    }
    if (data.user) {
      this.persistProfile(data.user);
    }
    return data;
  }

  /**
   * Set user token and profile in localStorage
   */
  static setSession(accessToken: string, user: UserProfile): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', accessToken);
      this.persistProfile(user);
      window.dispatchEvent(new CustomEvent('vichat:auth-updated'));
    }
  }

  /**
   * Logout: revoke the refresh token server-side, then clear local session.
   * Best-effort — local state is cleared even if the server call fails.
   */
  static async logout(): Promise<void> {
    try {
      await ApiService.post('/auth/logout', {});
    } catch {
      // ignore — we still clear locally
    }
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('vichat:auth-updated'));
      window.location.href = '/login';
    }
  }

  /**
   * Get current stored access token
   */
  static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('accessToken');
  }

  /**
   * Get current stored user profile
   */
  static getUser(): UserProfile | null {
    if (typeof window === 'undefined') return null;
    try {
      const userStr = localStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  }

  /**
   * Clear user token and profile from localStorage
   */
  static clearSession(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      window.dispatchEvent(new CustomEvent('vichat:auth-updated'));
    }
  }

  /**
   * Validate current session with backend (/user/me).
   * - If backend responds with user: updates cache & returns profile.
   * - If account is actually blocked: redirects to /login?error=blocked.
   * - If session expired (401 without network error): redirects to /login?error=expired.
   * - If server is restarting / network error: maintains current session with cached profile.
   */
  static async validateSession(): Promise<UserProfile | null> {
    if (!this.isAuthenticated()) {
      return null;
    }
    const cachedUser = this.getUser();

    try {
      const profile = await ApiService.get<UserProfile>('/user/me');
      if (profile && profile.id) {
        this.persistProfile(profile);
        return profile;
      }
      return cachedUser;
    } catch (err: any) {
      const errMsg = String(err?.message || '').toLowerCase();
      const isBlocked = errMsg.includes('khóa') || errMsg.includes('vô hiệu hóa') || errMsg.includes('tạm ngưng');
      const isExpired = errMsg.includes('hết hạn') || errMsg.includes('không còn hiệu lực');
      const isNetwork =
        errMsg.includes('failed to fetch') ||
        errMsg.includes('network') ||
        errMsg.includes('kết nối') ||
        errMsg.includes('502') ||
        errMsg.includes('503') ||
        errMsg.includes('504');

      if (isBlocked) {
        this.clearSession();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login?error=blocked';
        }
        return null;
      }

      if (isExpired && !isNetwork) {
        this.clearSession();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login?error=expired';
        }
        return null;
      }

      // Network disconnected / server restarting -> Keep session intact with cached user
      console.warn('[AuthService] Server tạm thời không phản hồi hoặc đang khởi động lại. Duy trì phiên làm việc tạm thời.');
      return cachedUser;
    }
  }

  static async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    const profile = await ApiService.patch<UserProfile>('/user/me', payload);
    this.persistProfile(profile);
    return profile;
  }

  static async changePassword(payload: ChangePasswordPayload): Promise<{ success: boolean; message: string }> {
    return ApiService.post<{ success: boolean; message: string }>('/user/me/change-password', payload);
  }

  static async uploadAvatar(file: File): Promise<UserProfile> {
    const formData = new FormData();
    formData.append('file', file);
    const profile = await ApiService.upload<UserProfile>('/user/me/avatar', formData);
    this.persistProfile(profile);
    return profile;
  }

  static async deleteAvatar(): Promise<UserProfile> {
    const profile = await ApiService.delete<UserProfile>('/user/me/avatar');
    this.persistProfile(profile);
    return profile;
  }

  /**
   * Active refresh-token sessions for the current user. Inactive sessions
   * (expired/revoked) are hidden by the backend — they get cleaned up by
   * a daily cron and are not part of the security surface.
   */
  static async getSessions(): Promise<UserSession[]> {
    return ApiService.get<UserSession[]>('/user/me/sessions');
  }

  static async revokeSession(sessionId: string): Promise<void> {
    await ApiService.post(`/user/me/sessions/${sessionId}/revoke`);
  }

  /**
   * Sign the user out of every active session EXCEPT the one they're currently
   * calling from (i.e. every other device). Used by the security screen's
   * "Đăng xuất khỏi tất cả thiết bị khác" button.
   */
  static async revokeAllOtherSessions(): Promise<{ revokedCount: number }> {
    return ApiService.post<{ revokedCount: number }>('/user/me/sessions/others/revoke', {});
  }

  private static persistProfile(profile: UserProfile): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(profile));
      window.dispatchEvent(
        new CustomEvent<UserProfile>(USER_PROFILE_UPDATED_EVENT, { detail: profile }),
      );
    }
  }

  /**
   * Check if user is authenticated (a real token from the backend is present)
   */
  static isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token && token !== 'null' && token !== 'undefined' && token !== 'mock-jwt-token';
  }
}

