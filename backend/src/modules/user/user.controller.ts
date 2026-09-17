import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserService } from './user.service';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RevokeSessionParamsDto } from './dto/revoke-session-params.dto';

interface UploadedAvatarFile {
  buffer: Buffer;
  mimetype: string;
}

/**
 * Quản lý user, staff, phân quyền
 */
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  /** Current authenticated user's profile. Protected by the global JwtAuthGuard. */
  @Get('me')
  async me(@CurrentUser('id') userId: string) {
    return this.userService.getMe(userId);
  }

  @Patch('me')
  @HttpCode(HttpStatus.OK)
  async updateMe(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(userId, dto);
  }

  @Post('me/change-password')
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.userService.changePassword(userId, dto);
  }

  @Post('me/avatar')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
      fileFilter: (_req, file, callback) => {
        const allowed = /^image\/(jpeg|png|gif|webp)$/.test(file.mimetype);
        if (!allowed) {
          return callback(
            new BadRequestException('Avatar chỉ hỗ trợ JPG, PNG, GIF hoặc WebP (tối đa 5MB)'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async replaceAvatar(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: UploadedAvatarFile,
  ) {
    if (!file) throw new BadRequestException('Vui lòng chọn ảnh avatar');
    return this.userService.replaceAvatar(userId, file);
  }

  @Delete('me/avatar')
  @HttpCode(HttpStatus.OK)
  async deleteAvatar(
    @CurrentUser('id') userId: string,
  ) {
    return this.userService.deleteAvatar(userId);
  }

  @Get('me/sessions')
  async listSessions(
    @CurrentUser('id') userId: string,
    @CurrentUser('sid') currentSessionId: string,
  ) {
    return this.userService.listSessions(userId, currentSessionId);
  }

  @Post('me/sessions/:sessionId/revoke')
  @HttpCode(HttpStatus.OK)
  async revokeSession(
    @CurrentUser('id') userId: string,
    @Param() params: RevokeSessionParamsDto,
  ) {
    await this.userService.revokeSession(userId, params.sessionId);
    return { success: true };
  }

  /**
   * Sign the current user out of every active session EXCEPT the one they're
   * calling this endpoint from (i.e. every "other device"). Backed by the
   * `RefreshTokenCleanupCron` for daily DB pruning of already-revoked rows.
   */
  @Post('me/sessions/others/revoke')
  @HttpCode(HttpStatus.OK)
  async revokeAllOtherSessions(
    @CurrentUser('id') userId: string,
    @CurrentUser('sid') currentSessionId: string,
  ) {
    return this.userService.revokeAllOtherSessions(userId, currentSessionId);
  }
}
