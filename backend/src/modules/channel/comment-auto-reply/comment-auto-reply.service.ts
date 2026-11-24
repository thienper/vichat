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

  private readonly repliedCommentIds = new Set<string>();

  /**
   * Lưu trữ comment ID đã reply để tránh double-reply khi Meta retry webhook.
   * Giữ tối đa 2000 IDs gần nhất.
   */
  private markCommentReplied(commentId: string): boolean {
    if (this.repliedCommentIds.has(commentId)) {
      return false; // Đã reply rồi
    }
    if (this.repliedCommentIds.size >= 2000) {
      const firstKey = this.repliedCommentIds.values().next().value;
      if (firstKey) this.repliedCommentIds.delete(firstKey);
    }
    this.repliedCommentIds.add(commentId);
    return true;
  }

  private replacePlaceholders(template: string, senderName: string): string {
    if (!template) return '';
    return template
      .replace(/{{name}}|{name}|{{ten}}|{ten}|{{username}}|{username}|{{khach_hang}}|{khach_hang}/gi, senderName);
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
    const value = change?.value;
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

    // Kiểm tra deduplication
    if (!this.markCommentReplied(commentId)) {
      this.logger.log(`FB Comment: Comment ${commentId} đã được xử lý trước đó, bỏ qua duplicate`);
      return;
    }

    const commentMessage = value.message || value.text || '';
    const senderName = value.from?.name || value.sender_name || 'Khách hàng';
    const senderId = value.from?.id || value.sender_id;

    this.logger.log(
      `FB Comment: "${senderName}" commented "${commentMessage?.substring(0, 50)}" on post (commentId=${commentId})`,
    );

    // Tận dụng tên thật từ webhook comment (value.from.name) để backfill Customer/Conversation
    // nếu trước đó bị lưu tên placeholder 'Khách hàng Facebook' (do Meta chặn GET /{psid}).
    if (senderId && senderName && senderName !== 'Khách hàng' && senderName !== 'Khách hàng Facebook') {
      try {
        if (this.prisma.customer?.updateMany) {
          await this.prisma.customer.updateMany({
            where: {
              tenantId: channel.tenantId,
              remoteId: String(senderId),
              platform: { in: ['facebook', 'fb_official'] },
              OR: [
                { name: null },
                { name: '' },
                { name: 'Khách hàng' },
                { name: 'Khách hàng Facebook' },
              ],
            },
            data: { name: senderName },
          });
        }
        if (this.prisma.conversation?.updateMany) {
          await this.prisma.conversation.updateMany({
            where: {
              tenantId: channel.tenantId,
              channelId: channel.id,
              remoteId: `user_${senderId}`,
              isGroup: false,
              OR: [
                { title: null },
                { title: '' },
                { title: 'Khách hàng' },
                { title: 'Khách hàng Facebook' },
              ],
            },
            data: { title: senderName },
          });
        }
      } catch (syncErr: unknown) {
        this.logger.warn(
          `FB Comment: không backfill được tên khách ${senderId}: ${syncErr instanceof Error ? syncErr.message : String(syncErr)}`,
        );
      }
    }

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
      const publicMsg = this.replacePlaceholders(config.publicReply, senderName);
      await this.replyFbComment(channel.encryptedToken, commentId, publicMsg);
    }

    // Reply riêng (DM) — chỉ hoạt động trong 7 ngày sau comment
    if (config.privateReply && config.privateReply.trim() && senderId && channel.encryptedToken) {
      const privateMsg = this.replacePlaceholders(config.privateReply, senderName);
      await this.sendFbPrivateReply(channel.encryptedToken, commentId, privateMsg);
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
    channel: { id: string; tenantId: string; uid: string; name?: string; encryptedToken?: string | null },
    change: any,
  ): Promise<void> {
    const value = change?.value;
    if (!value) return;

    const commentId = value.id;
    if (!commentId) {
      this.logger.warn('IG Comment: Không tìm thấy commentId trong payload');
      return;
    }

    // Bỏ qua comment do chính IG Account tạo (tránh loop)
    if (value.from?.id === channel.uid) {
      this.logger.log(`IG Comment: Bỏ qua comment từ chính tài khoản shop (${channel.uid})`);
      return;
    }

    // Kiểm tra deduplication
    if (!this.markCommentReplied(commentId)) {
      this.logger.log(`IG Comment: Comment ${commentId} đã được xử lý trước đó, bỏ qua duplicate`);
      return;
    }

    const commentText = value.text || '';
    const senderName = value.from?.username || 'Bạn';

    this.logger.log(
      `IG Comment: @${senderName} commented "${commentText?.substring(0, 50)}" (commentId=${commentId})`,
    );

    // Lấy config
    const config = await this.prisma.commentAutoReplyConfig.findUnique({
      where: { channelId: channel.id },
    });

    if (!config) {
      this.logger.log(`IG Comment: Kênh "${channel.name || channel.id}" chưa bật/tạo cấu hình Auto-reply Comment`);
      return;
    }
    if (!config.enabled) {
      this.logger.log(`IG Comment: Cấu hình Auto-reply đang TẮT (enabled=false) cho kênh "${channel.name || channel.id}"`);
      return;
    }

    // Kiểm tra keyword (nếu có cấu hình keywords)
    if (config.keywords.length > 0) {
      const lowerMsg = commentText.toLowerCase();
      const matched = config.keywords.some((kw: string) =>
        lowerMsg.includes(kw.toLowerCase()),
      );
      if (!matched) {
        this.logger.log(`IG Comment: Nội dung "${commentText}" không khớp từ khóa [${config.keywords.join(', ')}] → bỏ qua`);
        return;
      }
    }

    // 1. Reply công khai trên Instagram
    if (config.publicReply && config.publicReply.trim() && channel.encryptedToken) {
      const publicMsg = this.replacePlaceholders(config.publicReply, senderName);
      await this.replyIgComment(channel.encryptedToken, commentId, publicMsg);
    }

    // 2. Instagram Private Reply (DM) qua Messenger API
    if (config.privateReply && config.privateReply.trim() && channel.encryptedToken && commentId) {
      const privateMsg = this.replacePlaceholders(config.privateReply, senderName);
      await this.sendIgPrivateReply(channel.encryptedToken, commentId, privateMsg);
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
      const isIgUserToken =
        pageAccessToken.startsWith('IGAA') ||
        pageAccessToken.startsWith('IGQ') ||
        pageAccessToken.startsWith('IG');
      const host = isIgUserToken ? 'https://graph.instagram.com' : 'https://graph.facebook.com';
      let res = await fetch(
        `${host}/v20.0/${commentId}/replies?access_token=${encodeURIComponent(pageAccessToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
          }),
        },
      );
      let data: any = await res.json();
      if (data.error && isIgUserToken) {
        // Fallback sang graph.facebook.com nếu graph.instagram.com từ chối
        const fallbackRes = await fetch(
          `https://graph.facebook.com/v20.0/${commentId}/replies?access_token=${encodeURIComponent(pageAccessToken)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message,
            }),
          },
        );
        const fallbackData: any = await fallbackRes.json();
        if (!fallbackData.error) {
          data = fallbackData;
        }
      }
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
      const isIgUserToken =
        pageAccessToken.startsWith('IGAA') ||
        pageAccessToken.startsWith('IGQ') ||
        pageAccessToken.startsWith('IG');
      const host = isIgUserToken ? 'https://graph.instagram.com' : 'https://graph.facebook.com';
      let res = await fetch(
        `${host}/v20.0/me/messages?access_token=${encodeURIComponent(pageAccessToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient: { comment_id: commentId },
            message: { text: message },
          }),
        },
      );
      let data: any = await res.json();
      if (data.error && isIgUserToken) {
        // Fallback sang graph.facebook.com nếu graph.instagram.com từ chối
        const fallbackRes = await fetch(
          `https://graph.facebook.com/v20.0/me/messages?access_token=${encodeURIComponent(pageAccessToken)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipient: { comment_id: commentId },
              message: { text: message },
            }),
          },
        );
        const fallbackData: any = await fallbackRes.json();
        if (!fallbackData.error) {
          data = fallbackData;
        }
      }
      if (data.error) {
        this.logger.error(`IG Private Reply error: ${JSON.stringify(data.error)}`);
        return false;
      }
      this.logger.log(`IG Private Reply OK: messageId=${data.message_id || data.recipient_id}`);
      return true;
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.logger.error(`IG Private Reply exception: ${errMsg}`);
      return false;
    }
  }
}
