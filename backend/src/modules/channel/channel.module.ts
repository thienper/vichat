import { Module, forwardRef } from '@nestjs/common';
import { ChannelController } from './channel.controller';
import { ChannelService } from './channel.service';
import { ChannelBootstrapService } from './channel-bootstrap.service';
import { BridgeRegistry } from './contracts/bridge-registry.service';
import { ChannelBridge } from './contracts/channel-bridge.interface';
import { ZaloBridgeModule } from './zalo-bridge/zalo-bridge.module';
import { ZaloChannelBridge } from './zalo-bridge/zalo-channel.bridge';
import { TelegramBridgeModule } from './telegram-bridge/telegram-bridge.module';
import { TelegramChannelBridge } from './telegram-bridge/telegram-channel.bridge';
import { FbBridgeModule } from './fb-bridge/fb-bridge.module';
import { FbChannelBridge } from './fb-bridge/fb-channel.bridge';
import { IgBridgeModule } from './ig-bridge/ig-bridge.module';
import { IgChannelBridge } from './ig-bridge/ig-channel.bridge';
import { MediaSignService } from '../../infra/media-sign.service';
import { InboxModule } from '../inbox/inbox.module';
import { StaffModule } from '../staff/staff.module';
import { CommentAutoReplyModule } from './comment-auto-reply/comment-auto-reply.module';
import { WebhookProcessor } from './channel.processor';

/**
 * Danh sách platform được kích hoạt trên hệ thống — nguồn duy nhất quyết định
 * platform nào có module (và do đó có ChannelBridge) được nạp vào registry.
 * Bật/tắt 1 platform = sửa biến môi trường này, KHÔNG cần sửa code domain.
 */
const ENABLED_CHANNEL_PLATFORMS = (
  process.env.ENABLED_CHANNEL_PLATFORMS ?? 'zalo,telegram,facebook,instagram'
)
  .split(',')
  .map((p) => p.trim().toLowerCase())
  .filter(Boolean);

/**
 * Quản lý kênh chat (Zalo, Telegram, Facebook, Instagram).
 * Mỗi platform là 1 Dynamic Module riêng (ZaloBridgeModule/TelegramBridgeModule/FbBridgeModule/IgBridgeModule),
 * đăng ký adapter ChannelBridge của mình vào BridgeRegistry (Strategy). Domain
 * (ChannelService/InboxService) chỉ gọi qua BridgeRegistry, không phụ thuộc platform cụ thể.
 */
@Module({
  imports: [
    ...(ENABLED_CHANNEL_PLATFORMS.includes('zalo') ? [ZaloBridgeModule] : []),
    ...(ENABLED_CHANNEL_PLATFORMS.includes('telegram') ? [TelegramBridgeModule] : []),
    ...(ENABLED_CHANNEL_PLATFORMS.includes('facebook') ? [FbBridgeModule] : []),
    ...(ENABLED_CHANNEL_PLATFORMS.includes('instagram') ? [IgBridgeModule] : []),
    CommentAutoReplyModule,
    forwardRef(() => InboxModule),
    StaffModule,
  ],
  controllers: [ChannelController],
  providers: [
    ChannelService,
    ChannelBootstrapService,
    WebhookProcessor,
    MediaSignService,
    {
      provide: BridgeRegistry,
      useFactory: (zalo?: ZaloChannelBridge, telegram?: TelegramChannelBridge, facebook?: FbChannelBridge, instagram?: IgChannelBridge) => {
        const candidates: (ChannelBridge | undefined)[] = [zalo, telegram, facebook, instagram];
        return new BridgeRegistry(candidates.filter((b): b is ChannelBridge => !!b));
      },
      inject: [
        { token: ZaloChannelBridge, optional: true },
        { token: TelegramChannelBridge, optional: true },
        { token: FbChannelBridge, optional: true },
        { token: IgChannelBridge, optional: true },
      ],
    },
    // Phase 1 (Review F3): WEBHOOK_DISPATCHERS_INIT factory đã bỏ — WebhookProcessor
    // tự inject FbChannelBridge/IgChannelBridge qua DI (Optional) và register
    // dispatchers trong constructor (sync, chạy trước Bull worker start).
  ],
  exports: [ChannelService, BridgeRegistry, MediaSignService, WebhookProcessor],
})
export class ChannelModule {}

