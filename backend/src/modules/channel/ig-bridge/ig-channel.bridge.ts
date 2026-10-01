import { Injectable } from '@nestjs/common';
import { Channel } from '@prisma/client';
import { IgBridgeService } from './ig-bridge.service';
import { AvatarBackfillCapable, ChannelBridge, OAuthCapable, OutboundMessagePayload, SendMessageResult } from '../contracts/channel-bridge.interface';

/**
 * Adapter Instagram cho ChannelBridge — bọc IgBridgeService.
 * Instagram Messaging API là webhook-push (tương tự Facebook):
 *  - connect/disconnect là no-op.
 *  - isActive luôn false → fallback về c.isConnected (DB flag).
 *  - validateSession kiểm tra token còn sống qua Graph API.
 */
@Injectable()
export class IgChannelBridge implements ChannelBridge, OAuthCapable, AvatarBackfillCapable {
  readonly platform = 'instagram';
  readonly aliases = ['ig'];

  constructor(private readonly igBridgeService: IgBridgeService) {}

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
    return this.igBridgeService.backfillAvatars();
  }

  async validateSession(channel: Channel): Promise<boolean> {
    if (!channel.encryptedToken) return false;
    try {
      const fetch = (await import('node-fetch')).default;
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${channel.uid}?fields=id&access_token=${channel.encryptedToken}`,
      );
      const data: any = await res.json();
      return !data.error;
    } catch {
      return false;
    }
  }

  sendMessage(channel: Channel, threadId: string, payload: OutboundMessagePayload): Promise<SendMessageResult> {
    if (!channel.encryptedToken) return Promise.resolve({ success: false });
    const recipientIgsid = threadId.replace(/^(group_|user_)/, '');
    return this.igBridgeService.sendMessage(
      channel.encryptedToken,
      recipientIgsid,
      payload.content,
      payload.mediaUrl,
      payload.replyToRemoteId,
    );
  }

  getAuthUrl(tenantId: string, displayName?: string): Promise<string> {
    return this.igBridgeService.getAuthUrl(tenantId, displayName);
  }

  handleOAuthCallback(code: string, stateStr: string): Promise<unknown> {
    return this.igBridgeService.handleOAuthCallback(code, stateStr);
  }

  /**
   * Inbound webhook handler.
   */
  handleIncomingWebhook(body: any): Promise<void> {
    return this.igBridgeService.handleIncomingWebhook(body);
  }
}
