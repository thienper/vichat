import { Injectable } from '@nestjs/common';
import { Channel } from '@prisma/client';
import { ZaloBridgeService } from './zalo-bridge.service';
import { ZaloListenerService } from './zalo-listener.service';
import {
  AvatarBackfillCapable,
  ChannelBridge,
  FriendsListCapable,
  GroupMetadataBackfillCapable,
  OutboundMessagePayload,
  QrLoginCapable,
  SendMessageResult,
  TypingCapable,
  UndoCapable,
} from '../contracts/channel-bridge.interface';
import { InitQrSessionResponseDto, QrSessionStatusResponseDto } from '../dto/qr-session.dto';

/**
 * Adapter Zalo cho ChannelBridge — bọc ZaloBridgeService/ZaloListenerService.
 * Chỉ delegate để domain (ChannelService/InboxService) không phụ thuộc trực
 * tiếp vào implementation Zalo cụ thể.
 */
@Injectable()
export class ZaloChannelBridge
  implements ChannelBridge, QrLoginCapable, UndoCapable, FriendsListCapable, AvatarBackfillCapable, GroupMetadataBackfillCapable, TypingCapable {
  readonly platform = 'zalo';

  constructor(
    private readonly zaloBridgeService: ZaloBridgeService,
    private readonly zaloListenerService: ZaloListenerService,
  ) {}

  async connect(channel: Channel): Promise<void> {
    await this.zaloListenerService.listenZaloChannel(channel);
  }

  disconnect(channelId: string): Promise<void> {
    this.zaloListenerService.stopZaloListener(channelId);
    return Promise.resolve();
  }

  isActive(channelId: string): boolean {
    return !!this.zaloListenerService.getActiveZaloApi(channelId);
  }

  backfillAvatars(): Promise<void> {
    return this.zaloListenerService.backfillAvatars();
  }

  backfillGroupMetadata(): Promise<void> {
    return this.zaloListenerService.backfillGroupMetadata();
  }

  validateSession(channel: Channel): Promise<boolean> {
    if (!channel.encryptedCookie) return Promise.resolve(false);
    return this.zaloBridgeService.validateSession(channel.encryptedCookie, channel.id);
  }

  sendMessage(channel: Channel, threadId: string, payload: OutboundMessagePayload): Promise<SendMessageResult> {
    if (!channel.encryptedCookie) return Promise.resolve({ success: false });
    return this.zaloBridgeService.sendMessage(
      channel.encryptedCookie,
      threadId,
      payload.content,
      payload.mediaUrl,
      channel.id,
      payload.replyToRemoteId,
      payload.replyToMessage,
      (payload as any).zaloQuoteData,
    );
  }

  sendTyping(channel: Channel, threadId: string): Promise<boolean> {
    return this.zaloBridgeService.sendTyping(channel.id, threadId);
  }

  startQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    return this.zaloBridgeService.startQrSession(tenantId);
  }

  getSessionStatus(sessionId: string): QrSessionStatusResponseDto {
    return this.zaloBridgeService.getSessionStatus(sessionId);
  }

  getFriends(channel: Channel): Promise<any[]> {
    if (!channel.encryptedCookie) return Promise.resolve([]);
    return this.zaloBridgeService.getFriends(channel.encryptedCookie);
  }

  async revokeMessage(channel: Channel, remoteMsgId: string, threadId: string): Promise<boolean> {
    try {
      const api = this.zaloBridgeService.getActiveApi(channel.id);
      if (!api || typeof api.undo !== 'function') return false;

      const isGroup = threadId.startsWith('group_');
      const cleanThreadId = threadId.replace(/^group_|^user_/, '');
      const threadType = isGroup ? 1 : 0;
      await api.undo({ msgId: remoteMsgId, cliMsgId: remoteMsgId }, cleanThreadId, threadType);
      return true;
    } catch {
      return false;
    }
  }
}
