import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { BridgeRegistry } from './contracts/bridge-registry.service';
import { isAvatarBackfillCapable, isGroupMetadataBackfillCapable } from './contracts/channel-bridge.interface';

/**
 * Orchestrator mỏng thay thế ChannelListenerService (Stage B): khởi chạy listener
 * cho mọi channel đang isConnected=true trong DB, sau đó chạy backfill avatar/group
 * metadata cho các platform có hỗ trợ. Không biết platform cụ thể nào — chỉ gọi qua
 * BridgeRegistry, nên thêm platform mới không cần sửa file này.
 */
@Injectable()
export class ChannelBootstrapService implements OnModuleInit {
  private readonly logger = new Logger(ChannelBootstrapService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly bridgeRegistry: BridgeRegistry,
  ) {}

  async onModuleInit(): Promise<void> {
    this.logger.log('Khởi chạy ChannelBootstrapService: Tự động kết nối bộ lắng nghe tin nhắn...');
    await this.connectAllActiveChannels();
    // Backfill avatar + group metadata cho data cũ (chạy ngầm sau khi listener sẵn sàng, không chặn startup)
    this.runBackfills().catch((err) =>
      this.logger.warn('Backfill gặp lỗi:', err),
    );
  }

  /**
   * Tải và lắng nghe tất cả các kênh đang có isConnected = true trong DB
   */
  private async connectAllActiveChannels(): Promise<void> {
    try {
      const channels = await this.prisma.channel.findMany({
        where: { isConnected: true },
      });

      this.logger.log(`Tìm thấy ${channels.length} kênh chat đang kết nối để khởi chạy listener.`);

      for (const channel of channels) {
        const bridge = this.bridgeRegistry.tryGet(channel.platform);
        if (!bridge) continue;
        // Fire-and-forget — giữ đúng hành vi gốc (không await từng channel, tránh chặn channel khác)
        bridge.connect(channel).catch((err) =>
          this.logger.error(`Lỗi khởi chạy listener cho channel ${channel.id}:`, err),
        );
      }
    } catch (err) {
      this.logger.error('Lỗi khi khởi chạy bộ lắng nghe kênh:', err);
    }
  }

  /**
   * Backfill avatar cho các Customer đã có trong DB nhưng thiếu avatarUrl, và
   * group metadata (title/avatar) cho các conversation nhóm có placeholder cũ.
   * Chạy ngầm 1 lần sau khi các listener đã login xong.
   */
  private async runBackfills(): Promise<void> {
    try {
      // Đợi các listener hoàn tất login trước khi dùng api/client
      await new Promise((resolve) => setTimeout(resolve, 5000));

      for (const bridge of this.bridgeRegistry.getAll()) {
        if (isAvatarBackfillCapable(bridge)) {
          await bridge.backfillAvatars().catch((err) =>
            this.logger.warn(`Backfill avatar (${bridge.platform}) gặp lỗi:`, err),
          );
        }
        if (isGroupMetadataBackfillCapable(bridge)) {
          await bridge.backfillGroupMetadata().catch((err) =>
            this.logger.warn(`Backfill group metadata (${bridge.platform}) gặp lỗi:`, err),
          );
        }
      }

      this.logger.log('✓ Backfill avatar/group metadata hoàn tất.');
    } catch (err) {
      this.logger.warn('Lỗi khi backfill:', err);
    }
  }
}
