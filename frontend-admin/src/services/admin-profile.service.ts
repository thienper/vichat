import { AdminApiService } from './admin-api.service';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface AdminProfile {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  avatarUrl: string | null;
  hasManagedAvatar: boolean;
  role: string;
  tenant?: { id: string; name?: string };
}

export interface UpdateAdminProfileDto {
  displayName?: string;
  phone?: string;
}

export interface ChangeAdminPasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export class AdminProfileService {
  private static syncLocalStorage(profile: Partial<AdminProfile>): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem('vichat_admin_user');
      const current = raw ? JSON.parse(raw) : {};
      const updated = {
        ...current,
        ...(profile.displayName ? { displayName: profile.displayName } : {}),
        ...(profile.avatarUrl !== undefined ? { avatarUrl: profile.avatarUrl } : {}),
        ...(profile.role ? { role: profile.role } : {}),
        ...(profile.email ? { email: profile.email } : {}),
      };
      localStorage.setItem('vichat_admin_user', JSON.stringify(updated));
      window.dispatchEvent(new Event('vichat_admin_user_updated'));
    } catch {
      // Ignore localStorage parse errors
    }
  }

  public static async getProfile(): Promise<AdminProfile> {
    const profile = await AdminApiService.get<AdminProfile>('/user/me');
    if (profile) {
      this.syncLocalStorage(profile);
    }
    return profile;
  }

  public static async updateProfile(payload: UpdateAdminProfileDto): Promise<AdminProfile> {
    const profile = await AdminApiService.patch<AdminProfile>('/user/me', payload);
    if (profile) {
      this.syncLocalStorage(profile);
    }
    return profile;
  }

  public static async changePassword(payload: ChangeAdminPasswordDto): Promise<{ success: boolean; message: string }> {
    return AdminApiService.post<{ success: boolean; message: string }>('/user/me/change-password', payload);
  }

  public static async uploadAvatar(file: File): Promise<AdminProfile> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('vichat_admin_token') : null;
    const formData = new FormData();
    formData.append('file', file);

    const headers: Record<string, string> = {
      ...(BASE_URL.includes('ngrok') ? { 'ngrok-skip-browser-warning': '69420' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const url = `${BASE_URL.replace(/\/$/, '')}/api/v1/user/me/avatar`;
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Lỗi tải ảnh đại diện lên máy chủ';
      throw new Error(message);
    }

    const profile = data as AdminProfile;
    this.syncLocalStorage(profile);
    return profile;
  }

  public static async deleteAvatar(): Promise<AdminProfile> {
    const profile = await AdminApiService.delete<AdminProfile>('/user/me/avatar');
    if (profile) {
      this.syncLocalStorage(profile);
    }
    return profile;
  }
}
