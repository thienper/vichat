import { Injectable } from '@nestjs/common';
import { Channel } from '@prisma/client';
import { FbBridgeService } from './fb-bridge.service';
import { AvatarBackfillCapable, ChannelBridge, OAuthCapable, OutboundMessagePayload, SendMessageResult } from '../contracts/channel-bridge.interface';

/**
 * Adapter Facebook cho ChannelBridge — bọc FbBridgeService hiện có.
 * Facebook là webhook-push (không có persistent listener như Zalo/Telegram):
 *  - connect/disconnect là no-op (không có in-memory client cần start/stop).
 *  - isActive luôn trả false → ChannelService.getChannels tự fallback về c.isConnected (DB flag),
 *    giữ đúng hành vi hiện tại (trước đây FB không được check qua listener).
 *  - validateSession gọi Graph API kiểm tra Page token còn hiệu lực (token chết → kênh hiện disconnected).
 *    (Zalo/Telegram/IG cũng validate tương tự).
 *  - Inbound webhook KHÔNG đi qua registry — FbBridgeController gọi thẳng
 *    FbBridgeService.handleIncomingWebhook() vì đã tự xác định platform qua URL.
 */
@Injectable()
export class FbChannelBridge implements ChannelBridge, OAuthCapable, AvatarBackfillCapable {
  readonly platform = 'fb_official';
  readonly aliases = ['facebook'];

  constructor(private readonly fbBridgeService: FbBridgeService) {}

  connect(): Promise<void> {
    return Promise.resolve();
  }

  disconnect(): Promise<void> {
    return Promise.resolve();
  }

  isActive(): boolean {
    return false;
  }

  backfillAvatars(): Promise<void> {
    return this.fbBridgeService.backfillAvatars();
  }

  /**
   * Kiểm tra Page Access Token còn hiệu lực qua Graph API.
   * Chỉ trả false khi Meta xác nhận token lỗi (vd OAuthException 190); lỗi mạng/timeout
   * → giữ true để không báo mất kết nối nhầm.
   */
  async validateSession(channel: Channel): Promise<boolean> {
    if (!channel.encryptedToken) return false;
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/me?fields=id&access_token=${encodeURIComponent(channel.encryptedToken)}`,
        { signal: AbortSignal.timeout(5000) },
      );
      const data = (await res.json()) as { error?: unknown };
      return !data.error;
    } catch {
      return true;
    }
  }

  sendMessage(channel: Channel, threadId: string, payload: OutboundMessagePayload): Promise<SendMessageResult> {
    if (!channel.encryptedToken) return Promise.resolve({ success: false });
    const recipientPsid = threadId.replace(/^(group_|user_)/, '');
    return this.fbBridgeService.sendMessage(
      channel.encryptedToken,
      recipientPsid,
      payload.content,
      payload.mediaUrl,
      payload.replyToRemoteId,
    );
  }

  getAuthUrl(tenantId: string, displayName?: string, purpose?: string, note?: string): Promise<string> {
    return this.fbBridgeService.getAuthUrl(tenantId, displayName, purpose, note);
  }

  handleOAuthCallback(code: string, stateStr: string): Promise<unknown> {
    return this.fbBridgeService.handleOAuthCallback(code, stateStr);
  }

  /**
   * Inbound webhook handler.
   * Exposed qua bridge để ChannelModule có thể register dispatcher cho WebhookProcessor.
   */
  handleIncomingWebhook(body: any): Promise<void> {
    return this.fbBridgeService.handleIncomingWebhook(body);
  }
}
