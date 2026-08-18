import { NotFoundException } from '@nestjs/common';
import { ChannelBridge } from './channel-bridge.interface';

/**
 * Strategy registry: chọn đúng ChannelBridge theo Channel.platform.
 * Domain (ChannelService, InboxService) gọi registry.get(platform) thay vì
 * inject thẳng từng bridge service — thêm/bớt platform không cần sửa domain.
 *
 * NestJS không có multi-provider (kiểu Angular `multi: true`), nên registry này
 * là 1 plain class nhận mảng bridge đã resolve — instance được dựng qua `useFactory`
 * ở ChannelModule (nơi duy nhất biết platform nào đang được bật qua config).
 */
export class BridgeRegistry {
  private readonly map = new Map<string, ChannelBridge>();

  constructor(bridges: ChannelBridge[]) {
    for (const bridge of bridges) {
      this.map.set(bridge.platform, bridge);
      for (const alias of bridge.aliases ?? []) {
        this.map.set(alias, bridge);
      }
    }
  }

  /** Trả về adapter cho platform, throw nếu platform chưa được kích hoạt trong hệ thống */
  get(platform: string): ChannelBridge {
    const bridge = this.map.get(platform);
    if (!bridge) {
      throw new NotFoundException(`Nền tảng "${platform}" chưa được kích hoạt trên hệ thống`);
    }
    return bridge;
  }

  /** Trả về adapter cho platform hoặc null nếu chưa kích hoạt (không throw) */
  tryGet(platform: string): ChannelBridge | null {
    return this.map.get(platform) ?? null;
  }

  getAll(): ChannelBridge[] {
    return [...new Set(this.map.values())];
  }
}
