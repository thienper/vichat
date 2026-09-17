import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Public } from '../../shared/decorators/public.decorator';
import { Roles } from './staff-roles.decorator';
import { StaffRolesGuard } from './staff-roles.guard';
import { StaffRateLimitGuard } from './staff-rate-limit.guard';
import { StaffService } from './staff.service';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ListStaffQuery } from './dto/list-staff.query';
import { SetChannelAccessDto } from './dto/channel-access.dto';
import { SetPermissionsDto } from './dto/set-permissions.dto';
import { ALL_PERMISSIONS, PERMISSION_CATEGORIES } from './permissions.constant';
import {
  ActivateStaffDto,
  ActivationInfoDto,
  InviteStaffDto,
} from './dto/invite-staff.dto';

/**
 * REST API cho Staff Management & Assignment Module.
 *
 * Mọi endpoint yêu cầu JWT (JwtAuthGuard global). Role được kiểm soát bằng
 * StaffRolesGuard + @Roles(...). Tenant scoping nằm trong StaffService.
 *
 * BR-01: Không có endpoint đăng ký công khai cho Staff/Manager — endpoint
 * `POST /staff` chỉ gọi được khi đã đăng nhập với role orgadmin/manager.
 */
@Controller('staff')
@UseGuards(StaffRolesGuard)
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  /**
   * GET /api/v1/staff/quota
   * Trả về quota { current, max, percent, remaining } để FE render progress bar.
   */
  @Get('quota')
  @Roles('orgadmin', 'manager')
  async getQuota(@CurrentUser() user: any) {
    return this.staffService.getQuota({
      id: user.id,
      tenantId: user.tenantId,
      role: user.role,
    });
  }

  /**
   * GET /api/v1/staff?role=&status=&search=&includeDeleted=&channelId=
   *
   * OrgAdmin/Manager: list toàn tenant (mọi filter optional).
   * Staff: chỉ được list kèm `channelId` — dùng cho ReassignModal để staff biết
   * ai có quyền nhận conversation. Không có channelId → 403 (tránh staff lấy được
   * danh sách nhân viên tenant).
   */
  @Get()
  @Roles('orgadmin', 'manager', 'staff')
  async list(@CurrentUser() user: any, @Query() q: ListStaffQuery) {
    // BR-04 hardening: Staff phải scope theo channel — không được list full tenant.
    if (user.role === 'staff' && !q.channelId) {
      throw new ForbiddenException(
        'Staff chỉ có thể xem danh sách nhân viên kèm channelId (dùng cho chuyển hội thoại)',
      );
    }
    return this.staffService.list(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      q,
    );
  }

  /**
   * POST /api/v1/staff
   * Tạo mới nhân viên. Manager chỉ tạo được role='staff'.
   */
  @Post()
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.CREATED)
  async create(@CurrentUser() user: any, @Body() dto: CreateStaffDto) {
    return this.staffService.create(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      dto,
    );
  }

  /**
   * PATCH /api/v1/staff/:id
   * Cập nhật displayName/email/phone/avatarUrl/role (một phần).
   */
  @Patch(':id')
  @Roles('orgadmin', 'manager')
  async update(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: UpdateStaffDto,
  ) {
    return this.staffService.update(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
      dto,
    );
  }

  /**
   * POST /api/v1/staff/:id/toggle-active
   * Khóa / Mở tài khoản nhân viên.
   */
  @Post(':id/toggle-active')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async toggleActive(@CurrentUser() user: any, @Param('id') id: string) {
    return this.staffService.toggleActive(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * POST /api/v1/staff/:id/reset-password
   * Body: { newPassword?: string, generateOnly?: boolean }
   * Trả về: { userId, newPassword } — plain text 1 lần duy nhất.
   */
  @Post(':id/reset-password')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async resetPassword(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: ResetPasswordDto,
  ) {
    return this.staffService.resetPassword(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
      dto,
    );
  }

  /**
   * POST /api/v1/staff/:id/soft-delete
   * Đặt isActive = false. OrgAdmin/Manager (Manager chỉ được xóa Staff — check trong service).
   */
  @Post(':id/soft-delete')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async softDelete(@CurrentUser() user: any, @Param('id') id: string) {
    return this.staffService.softDelete(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * POST /api/v1/staff/:id/restore
   * OrgAdmin/Manager (Manager chỉ được khôi phục Staff — check trong service).
   */
  @Post(':id/restore')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async restore(@CurrentUser() user: any, @Param('id') id: string) {
    return this.staffService.restore(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * DELETE /api/v1/staff/:id
   * Xóa cứng — chỉ áp dụng sau khi soft-delete. OrgAdmin/Manager (Manager chỉ Staff — check trong service).
   */
  @Delete(':id')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async hardDelete(@CurrentUser() user: any, @Param('id') id: string) {
    return this.staffService.hardDelete(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * POST /api/v1/staff/invite
   * Mời nhân viên qua email. Body: { email, role, displayName?, channelIds? }
   * Tạo user inactive + gửi email link kích hoạt. OrgAdmin/Manager.
   */
  @Post('invite')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async invite(@CurrentUser() user: any, @Body() dto: InviteStaffDto) {
    return this.staffService.invite(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      dto,
    );
  }

  /**
   * POST /api/v1/staff/:id/resend-invite
   * Gửi lại email kích hoạt cho user đang ở trạng thái pending. OrgAdmin/Manager.
   */
  @Post(':id/resend-invite')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async resendInvite(@CurrentUser() user: any, @Param('id') id: string) {
    return this.staffService.resendInvite(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * GET /api/v1/staff/activate-info?token=...
   * Public — lấy thông tin kích hoạt từ token. Staff dùng để hiển thị form đặt password.
   */
  @Public()
  @UseGuards(StaffRateLimitGuard)
  @Get('activate-info')
  async getActivationInfo(@Query('token') token: string): Promise<ActivationInfoDto> {
    return this.staffService.getActivationInfo(token);
  }

  /**
   * POST /api/v1/staff/activate
   * Public — kích hoạt tài khoản + đặt password. Body: { token, password, username? }
   */
  @Public()
  @UseGuards(StaffRateLimitGuard)
  @Post('activate')
  @HttpCode(HttpStatus.OK)
  async activate(@Body() dto: ActivateStaffDto) {
    return this.staffService.activate(dto);
  }

  /**
   * GET /api/v1/staff/:id/audit-log
   * Lịch sử thao tác trên nhân viên này (tối đa 100 bản ghi gần nhất).
   */
  @Get(':id/audit-log')
  @Roles('orgadmin', 'manager')
  async getAuditLog(@CurrentUser() user: any, @Param('id') id: string) {
    return this.staffService.getAuditLog(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * GET /api/v1/staff/me/channel-access
   * Self-access — user đang đăng nhập xem chính mình có quyền trên channels nào.
   * Dùng cho Inbox để lấy danh sách channel filter.
   * Mọi role đều gọi được (OrgAdmin trả [] — full quyền).
   */
  @Get('me/channel-access')
  @Roles('orgadmin', 'manager', 'staff')
  async getMyChannelAccess(@CurrentUser() user: any) {
    return this.staffService.getChannelAccess(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      user.id,
    );
  }

  /**
   * GET /api/v1/staff/:id/channel-access
   * Xem channels user được phép truy cập. OrgAdmin/Manager/Staff (self).
   */
  @Get(':id/channel-access')
  @Roles('orgadmin', 'manager', 'staff')
  async getChannelAccess(@CurrentUser() user: any, @Param('id') id: string) {
    return this.staffService.getChannelAccess(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * PUT /api/v1/staff/:id/channel-access
   * Body: { channelIds: string[] } — replace-all. Truyền [] để thu hồi toàn bộ.
   * OrgAdmin/Manager (chỉ cấp được cho target có role thấp hơn — service check).
   */
  @Put(':id/channel-access')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async setChannelAccess(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: SetChannelAccessDto,
  ) {
    return this.staffService.setChannelAccess(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
      dto,
    );
  }

  /**
   * GET /api/v1/staff/permissions/metadata
   * Lấy danh mục toàn bộ quyền hạn & nhóm quyền trong hệ thống để FE render form phân quyền.
   */
  @Get('permissions/metadata')
  @Roles('orgadmin', 'manager')
  async getPermissionsMetadata() {
    return {
      categories: PERMISSION_CATEGORIES,
      permissions: ALL_PERMISSIONS,
    };
  }

  /**
   * GET /api/v1/staff/:id/permissions
   * Lấy chi tiết quyền đã cấp & quyền có hiệu lực của một nhân viên.
   */
  @Get(':id/permissions')
  @Roles('orgadmin', 'manager', 'staff')
  async getPermissions(@CurrentUser() user: any, @Param('id') id: string) {
    // Staff chỉ được xem quyền của chính mình (để đồng bộ UI nếu cần)
    if (user.role === 'staff' && user.id !== id) {
      throw new ForbiddenException('Staff chỉ có thể xem phân quyền của chính mình');
    }
    return this.staffService.getPermissions(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
    );
  }

  /**
   * PUT /api/v1/staff/:id/permissions
   * Cập nhật danh sách quyền hạn cho một nhân viên. OrgAdmin/Manager.
   */
  @Put(':id/permissions')
  @Roles('orgadmin', 'manager')
  @HttpCode(HttpStatus.OK)
  async setPermissions(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: SetPermissionsDto,
  ) {
    return this.staffService.setPermissions(
      { id: user.id, tenantId: user.tenantId, role: user.role },
      id,
      dto,
    );
  }
}
