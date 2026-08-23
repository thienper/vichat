import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import fetch from 'node-fetch';

/**
 * Service xử lý:
 * 1. CRUD config auto-reply comment (CommentAutoReplyConfig)
 * 2. Xử lý webhook feed (Facebook comment)
 * 3. Reply comment qua Graph API
 */
@Injectable()
export class CommentAutoReplyService {
  private readonly logger = new Logger(CommentAutoReplyService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ── CRUD Config ──────────────────────────────

  async getConfig(tenantId: string, channelId: string) {
    const config = await this.prisma.commentAutoReplyConfig.findUnique({
      where: { channelId },
    });
    if (config && config.tenantId !== tenantId) {
      throw new NotFoundException('Config không tồn tại');
    }
    return config;
  }

  async upsertConfig(
    tenantId: string,
    channelId: string,
    dto: {
      enabled?: boolean;
      keywords?: string[];
      publicReply?: string;
      privateReply?: string | null;
    },
  ) {
    // Verify channel belongs to tenant
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });
    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh');
    }

    const config = await this.prisma.commentAutoReplyConfig.upsert({
      where: { channelId },
      create: {
        tenantId,
        channelId,
        platform: channel.platform === 'instagram' ? 'instagram' : 'facebook',
        enabled: dto.enabled ?? false,
        keywords: dto.keywords ?? [],
        publicReply: dto.publicReply ?? '',
        privateReply: dto.privateReply ?? null,
      },
      update: {
        enabled: dto.enabled,
        keywords: dto.keywords,
        publicReply: dto.publicReply,
        privateReply: dto.privateReply,
        updatedAt: new Date(),
      },
    });

    this.logger.log(
      `Config auto-reply comment updated: channel=${channelId}, platform=${config.platform}, enabled=${config.enabled}`,
    );
    return config;
  }

  // ── Facebook Comment Webhook Handler ──────────────────────────────

  /**
   * Xử lý Facebook feed webhook — chỉ xử lý comment mới (item=comment, verb=add).
   * Gọi từ FbBridgeService khi nhận webhook entry.changes có field='feed'.
   */
  async handleFbFeedChange(
    channel: { id: string; tenantId: string; uid: string; encryptedToken?: string | null },
    change: any,
  ): Promise<void> {
    this.logger.log(`FB Feed change raw: ${JSON.stringify(change)}`);
    const value = change.value;
    if (!value) return;

    // Chỉ xử lý comment mới
    if (value.item !== 'comment' || (value.verb && value.verb !== 'add')) return;

    // Bỏ qua comment do chính Page tạo (tránh loop)
    if (value.from?.id === channel.uid) return;

    const commentId = value.comment_id || value.id;
    if (!commentId) {
      this.logger.warn(`FB Comment: Không tìm thấy commentId trong payload`);
      return;
    }

    const commentMessage = value.message || value.text || '';
    const senderName = value.from?.name || value.sender_name || 'Người dùng';
    const senderId = value.from?.id || value.sender_id;

    this.logger.log(
      `FB Comment: "${senderName}" commented "${commentMessage?.substring(0, 50)}" on post (commentId=${commentId})`,
    );

    // Lấy config
    const config = await this.prisma.commentAutoReplyConfig.findUnique({
      where: { channelId: channel.id },
    });

    if (!config) {
      this.logger.log(`FB Comment: Chưa tạo config Auto-reply cho channel ${channel.id}`);
      return;
    }
    if (!config.enabled) {
      this.logger.log(`FB Comment: Config Auto-reply đang TẮT (enabled=false) cho channel ${channel.id}`);
      return;
    }

    // Kiểm tra keyword
    if (config.keywords.length > 0) {
      const lowerMsg = commentMessage.toLowerCase();
      const matched = config.keywords.some((kw: string) =>
        lowerMsg.includes(kw.toLowerCase()),
      );
      if (!matched) {
        this.logger.log(`FB Comment: Không khớp keyword [${config.keywords.join(', ')}] → bỏ qua`);
        return;
      }
    }

    // Reply công khai
    if (config.publicReply && config.publicReply.trim() && channel.encryptedToken) {
      await this.replyFbComment(channel.encryptedToken, commentId, config.publicReply);
    }

    // Reply riêng (DM) — chỉ hoạt động trong 7 ngày sau comment
    if (config.privateReply && config.privateReply.trim() && senderId && channel.encryptedToken) {
      await this.sendFbPrivateReply(channel.encryptedToken, commentId, config.privateReply);
    }
  }

  /**
   * Reply công khai dưới comment Facebook.
   * POST /{comment-id}/comments?message=...&access_token=...
   */
  private async replyFbComment(
    pageAccessToken: string,
    commentId: string,
    message: string,
  ): Promise<boolean> {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${commentId}/comments?access_token=${encodeURIComponent(pageAccessToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
          }),
        },
      );
      const data: any = await res.json();
      if (data.error) {
        this.logger.error(`FB Reply Comment error: ${JSON.stringify(data.error)}`);
        return false;
      }
      this.logger.log(`FB Reply Comment OK: replyId=${data.id}`);
      return true;
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`FB Reply Comment exception: ${errMsg}`);
      return false;
    }
  }

  /**
   * Gửi tin nhắn riêng cho người comment (Facebook Private Reply).
   * POST /me/messages với recipient.comment_id
   */
  private async sendFbPrivateReply(
    pageAccessToken: string,
    commentId: string,
    message: string,
  ): Promise<boolean> {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/me/messages?access_token=${pageAccessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient: { comment_id: commentId },
            message: { text: message },
          }),
        },
      );
      const data: any = await res.json();
      if (data.error) {
        this.logger.error(`FB Private Reply error: ${JSON.stringify(data.error)}`);
        return false;
      }
      this.logger.log(`FB Private Reply OK: messageId=${data.message_id}`);
      return true;
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`FB Private Reply exception: ${errMsg}`);
      return false;
    }
  }

  // ── Instagram Comment Webhook Handler ──────────────────────────────

  /**
   * Xử lý Instagram comment webhook.
   * IG webhook gửi comments qua entry.changes với field='comments'.
   */
  async handleIgCommentChange(
    channel: { id: string; tenantId: string; uid: string; encryptedToken?: string | null },
    change: any,
  ): Promise<void> {
    const value = change.value;
    if (!value) return;

    const commentId = value.id;
    const commentText = value.text || '';
    const mediaId = value.media?.id;

    // Bỏ qua comment do chính IG Account tạo
    if (value.from?.id === channel.uid) return;

    const senderName = value.from?.username || 'Người dùng';

    this.logger.log(
      `IG Comment: @${senderName} commented "${commentText?.substring(0, 50)}" (commentId=${commentId})`,
    );

    // Lấy config
    const config = await this.prisma.commentAutoReplyConfig.findUnique({
      where: { channelId: channel.id },
    });

    if (!config || !config.enabled) return;

    // Kiểm tra keyword
    if (config.keywords.length > 0) {
      const lowerMsg = commentText.toLowerCase();
      const matched = config.keywords.some((kw: string) =>
        lowerMsg.includes(kw.toLowerCase()),
      );
      if (!matched) {
        this.logger.log(`IG Comment: Không khớp keyword → bỏ qua`);
        return;
      }
    }

    // Reply công khai trên Instagram
    if (config.publicReply && config.publicReply.trim() && channel.encryptedToken) {
      await this.replyIgComment(channel.encryptedToken, commentId, config.publicReply);
    }

    // Instagram Private Reply (DM) qua Messenger API
    if (config.privateReply && config.privateReply.trim() && channel.encryptedToken && commentId) {
      await this.sendIgPrivateReply(channel.encryptedToken, commentId, config.privateReply);
    }
  }

  /**
   * Reply công khai dưới comment Instagram.
   * POST /{comment-id}/replies?message=...&access_token=...
   */
  private async replyIgComment(
    pageAccessToken: string,
    commentId: string,
    message: string,
  ): Promise<boolean> {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${commentId}/replies?access_token=${encodeURIComponent(pageAccessToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
          }),
        },
      );
      const data: any = await res.json();
      if (data.error) {
        this.logger.error(`IG Reply Comment error: ${JSON.stringify(data.error)}`);
        return false;
      }
      this.logger.log(`IG Reply Comment OK: replyId=${data.id}`);
      return true;
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`IG Reply Comment exception: ${errMsg}`);
      return false;
    }
  }

  /**
   * Gửi DM riêng cho người comment Instagram.
   * Dùng Private Replies API: POST /me/messages với recipient.comment_id
   */
  private async sendIgPrivateReply(
    pageAccessToken: string,
    commentId: string,
    message: string,
  ): Promise<boolean> {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/me/messages?access_token=${pageAccessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient: { comment_id: commentId },
            message: { text: message },
          }),
        },
      );
      const data: any = await res.json();
      if (data.error) {
        this.logger.error(`IG Private Reply error: ${JSON.stringify(data.error)}`);
        return false;
      }
      this.logger.log(`IG Private Reply OK`);
      return true;
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`IG Private Reply exception: ${errMsg}`);
      return false;
    }
  }
}
