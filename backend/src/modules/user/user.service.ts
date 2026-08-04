import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Quản lý user, staff, phân quyền
 */
@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  /** Return the current user's profile (no secrets). */
  async getMe(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { tenant: true, role: true },
    });
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName || user.username,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role.name.toUpperCase(),
      tenant: { id: user.tenantId, name: user.tenant?.name },
    };
  }
}
