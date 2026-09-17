import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Query,
  Body,
  Req,
  HttpCode,
  HttpStatus,
  Inject,
  forwardRef,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { CustomerService } from './customer.service';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { CreateCustomerGroupDto } from './dto/create-customer-group.dto';
import { PrismaService } from '../../infra/prisma.service';
import { StaffService } from '../staff/staff.service';

@Controller('customer')
export class CustomerController {
  constructor(
    private readonly customerService: CustomerService,
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => StaffService))
    private readonly staffService: StaffService,
  ) {}

  /**
   * Trích xuất tenantId và userId từ request JWT
   */
  private async getAuthInfo(req: Request): Promise<{ tenantId: string; userId: string }> {
    const user = (req as any).user;
    let tenantId = user?.tenantId;
    let userId = user?.id || 'admin-user';

    if (!tenantId) {
      const authHeader = req.headers?.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const token = authHeader.substring(7);
          const parts = token.split('.');
          if (parts.length === 3) {
            const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
            if (payload?.tenantId) tenantId = payload.tenantId;
            if (payload?.sub) userId = payload.sub;
          }
        } catch {}
      }
    }

    if (!tenantId) {
      const firstTenant = await this.prisma.tenant.findFirst();
      tenantId = firstTenant ? firstTenant.id : 'default-tenant';
    }

    return { tenantId, userId };
  }

  /**
   * GET /api/v1/customer
   * Lấy danh sách khách hàng real-data kèm phân trang & lọc
   */
  @Get()
  async getCustomers(@Req() req: Request, @Query() query: QueryCustomerDto) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    const user = (req as any).user as { role?: string } | undefined;
    const actor = user?.role
      ? { id: userId, tenantId, role: user.role as 'orgadmin' | 'manager' | 'staff' }
      : undefined;
    const accessibleChannelIds = await this.getAccessibleChannelIds(req, actor);
    return this.customerService.getCustomers(
      tenantId,
      query,
      actor,
      accessibleChannelIds ?? undefined,
    );
  }

  /**
   * GET /api/v1/customer/groups
   * Lấy danh sách tất cả các nhóm đối tượng đã tạo
   */
  @Get('groups')
  async getCustomerGroups(@Req() req: Request) {
    const { tenantId } = await this.getAuthInfo(req);
    return this.customerService.getCustomerGroups(tenantId);
  }

  /**
   * POST /api/v1/customer/groups
   * Tạo nhóm đối tượng khách hàng mới
   */
  @Post('groups')
  @HttpCode(HttpStatus.CREATED)
  async createCustomerGroup(@Req() req: Request, @Body() dto: CreateCustomerGroupDto) {
    const { tenantId } = await this.getAuthInfo(req);
    return this.customerService.createCustomerGroup(tenantId, dto);
  }

  /**
   * DELETE /api/v1/customer/groups/:groupId
   * Xóa nhóm đối tượng khách hàng
   */
  @Delete('groups/:groupId')
  async deleteCustomerGroup(@Req() req: Request, @Param('groupId') groupId: string) {
    const { tenantId } = await this.getAuthInfo(req);
    return this.customerService.deleteCustomerGroup(tenantId, groupId);
  }

  /**
   * GET /api/v1/customer/:id
   * Lấy chi tiết thông tin 1 khách hàng
   */
  @Get(':id')
  async getCustomerDetail(@Req() req: Request, @Param('id') customerId: string) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    return this.customerService.getCustomerDetail(tenantId, customerId, userId);
  }

  /**
   * PATCH/PUT /api/v1/customer/:id
   * Cập nhật thông tin khách hàng (tên, SĐT, pipeline stage...)
   */
  @Patch(':id')
  @Put(':id')
  async updateCustomer(
    @Req() req: Request,
    @Param('id') customerId: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    const user = (req as any).user as { role?: string } | undefined;
    if (!user?.role) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const actor = { id: userId, tenantId, role: user.role as 'orgadmin' | 'manager' | 'staff' };
    return this.customerService.updateCustomer(tenantId, customerId, dto, actor);
  }

  /**
   * POST /api/v1/customer/:id/notes
   * Thêm ghi chú mới cho khách hàng
   */
  @Post(':id/notes')
  @HttpCode(HttpStatus.CREATED)
  async addNote(
    @Req() req: Request,
    @Param('id') customerId: string,
    @Body() dto: CreateCustomerNoteDto,
  ) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    return this.customerService.addNote(tenantId, customerId, userId, dto);
  }

  /**
   * DELETE /api/v1/customer/:id/notes/:noteId
   * Xóa ghi chú của khách hàng
   */
  @Delete(':id/notes/:noteId')
  async deleteNote(
    @Req() req: Request,
    @Param('id') customerId: string,
    @Param('noteId') noteId: string,
  ) {
    const { tenantId } = await this.getAuthInfo(req);
    const user = (req as any).user as { role?: string } | undefined;
    if (!user?.role) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const { userId } = await this.getAuthInfo(req);
    const actor = { id: userId, tenantId, role: user.role as 'orgadmin' | 'manager' | 'staff' };
    return this.customerService.deleteNote(tenantId, customerId, noteId, actor);
  }

  /**
   * POST /api/v1/customer/:id/assign
   * Body: { assigneeUserId: string | null }
   * OrgAdmin / Manager gán khách hàng CRM cho 1 staff. Truyền null để bỏ gán.
   */
  @Post(':id/assign')
  @HttpCode(HttpStatus.OK)
  async assignCustomer(
    @Req() req: Request,
    @Param('id') customerId: string,
    @Body('assigneeUserId') assigneeUserId: string | null,
  ) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    const user = (req as any).user as { role?: string } | undefined;
    if (!user?.role) {
      return { success: false, message: 'Yêu cầu đăng nhập' };
    }
    const actor = { id: userId, tenantId, role: user.role as 'orgadmin' | 'manager' | 'staff' };
    const accessibleChannelIds = await this.getAccessibleChannelIds(req, actor);
    return this.customerService.assignCustomer(
      tenantId,
      customerId,
      actor,
      assigneeUserId ?? null,
      accessibleChannelIds ?? undefined,
    );
  }

  /**
   * GET /api/v1/customer/:id/duplicates
   * P2 (Gộp khách hàng đa kênh) — gợi ý khách hàng khác trùng số điện thoại.
   */
  @Get(':id/duplicates')
  async findDuplicates(@Req() req: Request, @Param('id') customerId: string) {
    const { tenantId } = await this.getAuthInfo(req);
    return this.customerService.findDuplicateCandidates(tenantId, customerId);
  }

  /**
   * POST /api/v1/customer/:id/merge
   * Body: { secondaryId: string }
   * Gộp `secondaryId` vào khách hàng `:id` (khách chính). Chỉ orgadmin/manager.
   */
  @Post(':id/merge')
  @HttpCode(HttpStatus.OK)
  async mergeCustomers(
    @Req() req: Request,
    @Param('id') primaryId: string,
    @Body('secondaryId') secondaryId: string,
  ) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    const user = (req as any).user as { role?: string } | undefined;
    if (!user?.role) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const actor = { id: userId, tenantId, role: user.role as 'orgadmin' | 'manager' | 'staff' };
    return this.customerService.mergeCustomers(tenantId, actor, primaryId, secondaryId);
  }

  /**
   * GET /api/v1/customer/:id/merge-history
   * P2 (Gộp khách hàng đa kênh) — lịch sử các lần gộp liên quan tới khách này
   * (dù là bên gộp vào hay bên bị gộp), để hiển thị + cho phép "Tách ra".
   */
  @Get(':id/merge-history')
  async getMergeHistory(@Req() req: Request, @Param('id') customerId: string) {
    const { tenantId } = await this.getAuthInfo(req);
    return this.customerService.getMergeHistory(tenantId, customerId);
  }

  /**
   * POST /api/v1/customer/merge-logs/:logId/undo
   * P2 (Gộp khách hàng đa kênh) — "Tách ra": hoàn tác đúng 1 lần gộp cụ thể.
   * Chỉ orgadmin/manager.
   */
  @Post('merge-logs/:logId/undo')
  @HttpCode(HttpStatus.OK)
  async undoMerge(@Req() req: Request, @Param('logId') logId: string) {
    const { tenantId, userId } = await this.getAuthInfo(req);
    const user = (req as any).user as { role?: string } | undefined;
    if (!user?.role) {
      throw new ForbiddenException('Yêu cầu đăng nhập');
    }
    const actor = { id: userId, tenantId, role: user.role as 'orgadmin' | 'manager' | 'staff' };
    return this.customerService.undoMerge(tenantId, actor, logId);
  }

  private async getAccessibleChannelIds(
    req: Request,
    actor?: { id: string; tenantId: string; role: 'orgadmin' | 'manager' | 'staff' },
  ) {
    if (!actor) return null;
    return this.staffService.getAccessibleChannelIds(actor);
  }
}
