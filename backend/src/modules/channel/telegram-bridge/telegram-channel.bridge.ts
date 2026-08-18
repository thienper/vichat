import { Injectable } from '@nestjs/common';
import { Channel } from '@prisma/client';
import { TelegramBridgeService } from './telegram-bridge.service';
import { TelegramListenerService } from './telegram-listener.service';
import {
  AvatarBackfillCapable,
  ChannelBridge,
  OutboundMessagePayload,
  QrLoginCapable,
  TestConnectionCapable,
} from '../contracts/channel-bridge.interface';
import { InitQrSessionResponseDto, QrSessionStatusResponseDto } from '../dto/qr-session.dto';

/**
 * Adapter Telegram cho ChannelBridge — bọc TelegramBridgeService/TelegramListenerService.
 * Chỉ delegate để domain không phụ thuộc trực tiếp vào implementation Telegram cụ thể.
 */
@Injectable()
export class TelegramChannelBridge implements ChannelBridge, QrLoginCapable, TestConnectionCapable, AvatarBackfillCapable {
  readonly platform = 'telegram';

  constructor(
    private readonly telegramBridgeService: TelegramBridgeService,
    private readonly telegramListenerService: TelegramListenerService,
  ) {}

  async connect(channel: Channel): Promise<void> {
    await this.telegramListenerService.listenTelegramChannel(channel);
  }

  async disconnect(channelId: string): Promise<void> {
    await this.telegramListenerService.stopTelegramListener(channelId);
  }

  isActive(channelId: string): boolean {
    return this.telegramListenerService.isClientActive(channelId);
  }

  backfillAvatars(): Promise<void> {
    return this.telegramListenerService.backfillAvatars();
  }

  validateSession(channel: Channel): Promise<boolean> {
    if (this.telegramListenerService.isClientActive(channel.id)) return Promise.resolve(true);
    if (!channel.encryptedToken) return Promise.resolve(false);
    return this.telegramBridgeService.validateSession(channel.encryptedToken, channel.id);
  }

  sendMessage(channel: Channel, threadId: string, payload: OutboundMessagePayload): Promise<boolean> {
    if (!channel.encryptedToken) return Promise.resolve(false);
    return this.telegramBridgeService.sendMessage(
      channel.encryptedToken,
      threadId,
      payload.content,
      payload.mediaUrl,
      channel.id,
    );
  }

  startQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    return this.telegramBridgeService.startQrSession(tenantId);
  }

  getSessionStatus(sessionId: string): QrSessionStatusResponseDto {
    return this.telegramBridgeService.getSessionStatus(sessionId);
  }

  testConnection(channelId: string): Promise<{ success: boolean; message: string }> {
    return this.telegramBridgeService.testConnection(channelId);
  }
}
