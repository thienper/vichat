import { Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';
import { RefreshTokenCleanupCron } from './user.cron';

/**
 * Quản lý user, staff, phân quyền
 */
@Module({
  controllers: [UserController],
  providers: [UserService, R2Service, MediaSignService, RefreshTokenCleanupCron],
  exports: [UserService],
})
export class UserModule {}
