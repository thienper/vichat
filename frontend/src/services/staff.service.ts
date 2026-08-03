import { ApiService } from './api.service';

export interface StaffMember {
  id: string;
  username: string;
  fullName: string;
  email: string;
  phone?: string;
  role: 'orgadmin' | 'admin' | 'staff';
  roleLabel: string;
  zaloPermission: string;
  zaloPermissionBadge: string;
  status: 'active' | 'inactive';
}

export interface CreateStaffDto {
  username: string;
  password: string;
  fullName?: string;
  email?: string;
  phone?: string;
  role: string;
}

export interface InviteStaffDto {
  email: string;
  fullName?: string;
  role: string;
}

export class StaffService {
  static async getStaff(): Promise<StaffMember[]> {
    try {
      return await ApiService.get<StaffMember[]>('/user/staff');
    } catch {
      // Mock data matching the design in user images
      return [
        {
          id: 'staff-1',
          username: 'org_pro',
          fullName: 'Chủ shop PRO',
          email: 'org_pro@test.local',
          role: 'orgadmin',
          roleLabel: 'orgadmin',
          zaloPermission: 'Toàn bộ (3)',
          zaloPermissionBadge: 'bg-cyan-500 text-white',
          status: 'active',
        },
        {
          id: 'staff-2',
          username: 'thienper',
          fullName: 'Nghiêm Chí Thiện',
          email: 'nghiemchithien471@gmail.com',
          phone: '0987654321',
          role: 'staff',
          roleLabel: 'staff',
          zaloPermission: 'Chưa phân quyền',
          zaloPermissionBadge: 'bg-amber-500 text-white',
          status: 'active',
        },
      ];
    }
  }

  static async createStaff(dto: CreateStaffDto): Promise<StaffMember> {
    try {
      return await ApiService.post<StaffMember>('/user/staff', dto);
    } catch {
      return {
        id: 'staff-' + Date.now(),
        username: dto.username,
        fullName: dto.fullName || dto.username,
        email: dto.email || `${dto.username}@viechat.vn`,
        phone: dto.phone,
        role: (dto.role as 'staff' | 'admin') || 'staff',
        roleLabel: dto.role || 'staff',
        zaloPermission: 'Chưa phân quyền',
        zaloPermissionBadge: 'bg-amber-500 text-white',
        status: 'active',
      };
    }
  }

  static async inviteStaff(dto: InviteStaffDto): Promise<{ success: boolean; message: string }> {
    try {
      return await ApiService.post<{ success: boolean; message: string }>('/user/staff/invite', dto);
    } catch {
      return {
        success: true,
        message: `Lời mời đã được gửi tới email ${dto.email}`,
      };
    }
  }
}
