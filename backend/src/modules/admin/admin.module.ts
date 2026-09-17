import { Module } from '@nestjs/common';
import { QueueAdminController } from './queue-admin.controller';
import { AuthModule } from '../auth/auth.module';

/**
 * Admin module — Phase 2B Bull Board UI mount.
 *
 * QueueAdminController implements OnModuleInit để mount Bull Board router lên
 * Express instance qua HttpAdapterHost.
 *
 * AuthModule import để cung cấp JwtService (cho inline JWT gate trong
 * authMiddleware). Production queue debug tool — chỉ orgadmin mới truy cập.
 */
@Module({
  imports: [AuthModule],
  controllers: [QueueAdminController],
})
export class AdminModule {}
