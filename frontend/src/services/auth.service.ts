import { ApiService } from './api.service';

export interface UserProfile {
  id?: string;
  email?: string;
  displayName?: string;
  phone?: string;
  tenantName?: string;
  role?: string;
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
    }
    if (data.user) {
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    return data;
  }

  /**
   * Set user token and profile in localStorage
   */
  static setSession(accessToken: string, user: UserProfile): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('user', JSON.stringify(user));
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
    }
  }

  /**
   * Validate current session with backend (/user/me).
   * If token is invalid or account is blocked/deactivated, clears session and returns null.
   */
  static async validateSession(): Promise<UserProfile | null> {
    if (!this.isAuthenticated()) {
      this.clearSession();
      return null;
    }

    try {
      const profile = await ApiService.get<UserProfile>('/user/me');
      if (profile && profile.id) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(profile));
        }
        return profile;
      }
      this.clearSession();
      return null;
    } catch (err) {
      console.warn('[AuthService] Session validation failed (account may be blocked or expired):', err);
      this.clearSession();
      return null;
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

