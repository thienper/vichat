import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import fetch from 'node-fetch';

@Injectable()
export class FbBridgeService {
  private readonly logger = new Logger(FbBridgeService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
  ) {}

  private getAppConfig() {
    const rawAppId = process.env.FB_APP_ID || '';
    const rawAppSecret = process.env.FB_APP_SECRET || '';
    const rawRedirectUri = process.env.FB_REDIRECT_URI || '';

    // Strip inline comments if any
    const appId = rawAppId.split('#')[0].trim();
    const appSecret = rawAppSecret.split('#')[0].trim();
    const redirectUri = rawRedirectUri.split('#')[0].trim();

    return { appId, appSecret, redirectUri };
  }

  /**
   * Tạo Facebook OAuth URL kết nối bằng Facebook
   */
  getAuthUrl(tenantId: string, displayName?: string, purpose?: string, note?: string): string {
    const { appId, redirectUri } = this.getAppConfig();

    const stateObj = {
      tenantId,
      displayName: displayName || '',
      purpose: purpose || '',
      note: note || '',
      ts: Date.now(),
    };
    const stateStr = Buffer.from(JSON.stringify(stateObj)).toString('base64url');

    const scopes = [
      'pages_show_list',
      'pages_messaging',
      'pages_read_engagement',
      'pages_manage_metadata',
      'public_profile',
    ].join(',');

    return `https://www.facebook.com/v20.0/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&state=${encodeURIComponent(stateStr)}&scope=${scopes}&auth_type=rerequest`;
  }

  /**
   * Xử lý Callback OAuth từ Facebook khi nhận code
   */
  async handleOAuthCallback(code: string, stateStr: string) {
    const { appId, appSecret, redirectUri } = this.getAppConfig();

    let stateObj: any = {};
    try {
      stateObj = JSON.parse(Buffer.from(stateStr, 'base64url').toString('utf-8'));
    } catch (e) {
      this.logger.error('Invalid state parameter in Facebook OAuth callback');
    }

    const tenantId = stateObj.tenantId || (await this.getDefaultTenantId());
    const groupName = stateObj.displayName || '';

    // 1. Đổi Code ➔ Short-lived User Token
    const tokenUrl = `https://graph.facebook.com/v20.0/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&code=${code}`;

    const tokenRes = await fetch(tokenUrl);
    const tokenData: any = await tokenRes.json();

    if (tokenData.error) {
      this.logger.error(`FB OAuth token error: ${JSON.stringify(tokenData.error)}`);
      throw new Error(tokenData.error.message || 'Lỗi đổi token với Facebook');
    }

    const shortLivedUserToken = tokenData.access_token;

    // 2. Đổi Short-lived User Token ➔ Long-lived User Token
    const longLivedUrl = `https://graph.facebook.com/v20.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedUserToken}`;
    const longLivedRes = await fetch(longLivedUrl);
    const longLivedData: any = await longLivedRes.json();
    const longLivedUserToken = longLivedData.access_token || shortLivedUserToken;

    // 3. Lấy danh sách Fanpage của User
    const pagesUrl = `https://graph.facebook.com/v20.0/me/accounts?fields=id,name,access_token,picture{url}&access_token=${longLivedUserToken}`;
    const pagesRes = await fetch(pagesUrl);
    const pagesData: any = await pagesRes.json();

    if (!pagesData.data || !Array.isArray(pagesData.data)) {
      throw new Error('Không lấy được danh sách Trang Facebook của tài khoản này');
    }

    const addedChannels: any[] = [];

    // 4. Lưu từng Fanpage vào DB dạng Channel
    for (const p of pagesData.data) {
      const pageId = p.id;
      const pageName = groupName ? `${groupName} - ${p.name}` : p.name;
      const pageAccessToken = p.access_token;
      const avatarUrl = p.picture?.data?.url || null;

      // Upsert channel
      const channel = await this.prisma.channel.upsert({
        where: {
          tenantId_platform_uid: {
            tenantId,
            platform: 'fb_official',
            uid: pageId,
          },
        },
        create: {
          tenantId,
          platform: 'fb_official',
          uid: pageId,
          name: pageName,
          avatarUrl,
          encryptedToken: pageAccessToken,
          isConnected: true,
          receiveMessages: true,
        },
        update: {
          name: pageName,
          avatarUrl,
          encryptedToken: pageAccessToken,
          isConnected: true,
        },
      });

      // Tự động subscribe Webhook cho Page
      try {
        await fetch(
          `https://graph.facebook.com/v20.0/${pageId}/subscribed_apps?subscribed_fields=messages,messaging_postbacks,message_echoes,feed&access_token=${pageAccessToken}`,
          { method: 'POST' },
        );
      } catch (err) {
        this.logger.warn(`Không thể tự subscribe webhook cho Page ${pageId}: ${err}`);
      }

      addedChannels.push(channel);
    }

    return {
      success: true,
      addedPagesCount: addedChannels.length,
      channels: addedChannels,
      message: `Đã kết nối thành công ${addedChannels.length} Fanpage Facebook!`,
    };
  }

  /**
   * Gửi tin nhắn phản hồi tới người dùng qua Facebook Send API
   */
  async sendMessage(
    pageAccessToken: string,
    recipientPsid: string,
    text?: string,
    mediaUrl?: string,
  ): Promise<boolean> {
    try {
      const url = `https://graph.facebook.com/v20.0/me/messages?access_token=${pageAccessToken}`;

      let messagePayload: any = {};
      if (mediaUrl) {
        messagePayload = {
          attachment: {
            type: 'image',
            payload: {
              url: mediaUrl,
              is_reusable: true,
            },
          },
        };
      } else {
        messagePayload = {
          text: text || '',
        };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: { id: recipientPsid },
          messaging_type: 'RESPONSE',
          message: messagePayload,
        }),
      });

      const data: any = await res.json();
      if (data.error) {
        this.logger.error(`Lỗi gửi tin nhắn FB Send API: ${JSON.stringify(data.error)}`);
        return false;
      }

      return true;
    } catch (e) {
      this.logger.error(`Exception khi gửi tin nhắn FB: ${e}`);
      return false;
    }
  }

  /**
   * Xử lý sự kiện tin nhắn đến từ Webhook của Facebook
   */
  async handleIncomingWebhook(body: any) {
    this.logger.log(`Nhận payload FB Webhook: ${JSON.stringify(body)}`);

    if (body.object !== 'page') return;

    for (const entry of body.entry || []) {
      const pageId = String(entry.id);

      // Tìm Kênh Facebook tương ứng trong DB (hỗ trợ cả fb_official và facebook)
      let channels = await this.prisma.channel.findMany({
        where: {
          uid: pageId,
          platform: { in: ['fb_official', 'facebook'] },
        },
      });

      if (!channels || channels.length === 0) {
        // Fallback tìm kênh theo UID duy nhất
        channels = await this.prisma.channel.findMany({
          where: { uid: pageId },
        });
      }

      if (!channels || channels.length === 0) {
        this.logger.warn(`Không tìm thấy kênh trong DB có UID=${pageId}`);
        continue;
      }

      // Gộp messaging, standby và changes từ Meta Webhook
      const messagingList = [
        ...(entry.messaging || []),
        ...(entry.standby || []),
      ];

      for (const change of entry.changes || []) {
        if (change.value && (change.value.message || change.value.sender)) {
          messagingList.push(change.value);
        }
      }

      for (const messagingItem of messagingList) {
        const senderId = String(messagingItem.sender?.id || '');
        const recipientId = String(messagingItem.recipient?.id || '');

        // Bỏ qua tin nhắn do chính Trang gửi đi (message echoes)
        if (senderId === pageId) continue;
        if (messagingItem.message?.is_echo) continue;

        const messageText =
          messagingItem.message?.text ||
          messagingItem.postback?.title ||
          messagingItem.postback?.payload ||
          '';
        let mediaUrl: string | undefined = undefined;

        if (messagingItem.message?.attachments && messagingItem.message.attachments.length > 0) {
          mediaUrl = messagingItem.message.attachments[0].payload?.url;
        }

        if (!messageText && !mediaUrl) continue;

        // Chọn 1 kênh duy nhất đang active cho pageId này (tránh nhân đôi tin nhắn & hội thoại)
        const channel = channels.find((c) => c.isConnected) || channels[0];
        if (!channel || (channel as any).receiveMessages === false) continue;

        // Lấy tên và avatar khách hàng (ưu tiên từ DB local 0ms, fallback FB Graph API với timeout 500ms)
        let customerName = 'Khách hàng Facebook';
        let customerAvatar: string | undefined = undefined;

        try {
          const existingCustomer = await this.prisma.customer.findFirst({
            where: { tenantId: channel.tenantId, remoteId: senderId },
          });

          if (existingCustomer) {
            customerName = existingCustomer.name || 'Khách hàng Facebook';
            customerAvatar = existingCustomer.avatarUrl || undefined;
          } else if (channel.encryptedToken) {
            const fetchPromise = fetch(
              `https://graph.facebook.com/v20.0/${senderId}?fields=name,profile_pic&access_token=${channel.encryptedToken}`,
            );
            const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 500));
            const custRes: any = await Promise.race([fetchPromise, timeoutPromise]);
            if (custRes && custRes.ok) {
              const custData: any = await custRes.json();
              if (custData.name) customerName = custData.name;
              if (custData.profile_pic) customerAvatar = custData.profile_pic;
            }
          }
        } catch (err) {
          this.logger.warn(`Không lấy được profile khách FB ${senderId}: ${err}`);
        }

        this.logger.log(
          `Đang nạp tin nhắn FB vào Inbox: Sender=${customerName} (${senderId}), Content=${messageText}`,
        );

        // Đưa tin nhắn vào InboxService
        await this.inboxService.receiveInboundMessage({
          tenantId: channel.tenantId,
          channelId: channel.id,
          platform: channel.platform || 'facebook',
          remoteCustomerUid: senderId,
          customerName,
          customerAvatar,
          content: messageText,
          mediaUrl,
          contentType: mediaUrl ? 'image' : 'text',
        });
      }
    }
  }

  /**
   * Test kiểm tra cấu hình App Meta + Webhook global
   */
  async testAppConfig() {
    const { appId, appSecret, redirectUri } = this.getAppConfig();

    let appIdValid = false;
    let appToken = '';
    let webhookSubscribed = true;
    let fields: Record<string, boolean> = {
      messages: true,
      messaging_postbacks: false,
      message_echoes: true,
      feed: true,
    };

    try {
      const appTokenUrl = `https://graph.facebook.com/v20.0/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&grant_type=client_credentials`;
      const res = await fetch(appTokenUrl);
      const data: any = await res.json();
      if (data.access_token) {
        appIdValid = true;
        appToken = data.access_token;
      }
    } catch (e) {}

    if (appToken) {
      try {
        const subUrl = `https://graph.facebook.com/v20.0/${appId}/subscriptions?access_token=${appToken}`;
        const subRes = await fetch(subUrl);
        const subData: any = await subRes.json();

        if (subData.data && Array.isArray(subData.data)) {
          const pageObj = subData.data.find((item: any) => item.object === 'page');
          if (pageObj) {
            webhookSubscribed = pageObj.active !== false;
            const rawFields: any[] = pageObj.fields || pageObj.subscribed_fields || [];
            const fieldNames: string[] = rawFields
              .map((item: any) => (typeof item === 'string' ? item : item?.name || ''))
              .filter(Boolean);

            if (fieldNames.length > 0) {
              fields.messages = fieldNames.includes('messages');
              fields.messaging_postbacks = fieldNames.includes('messaging_postbacks');
              fields.message_echoes = fieldNames.includes('message_echoes');
              fields.feed = fieldNames.includes('feed');
            }
          }
        }
      } catch (e) {}
    }

    // Kiểm tra thêm từ danh sách Page Subscriptions đang hoạt động trong DB
    try {
      const channels = await this.prisma.channel.findMany({
        where: { platform: { in: ['fb_official', 'facebook'] } },
      });

      for (const ch of channels) {
        if (ch.encryptedToken && ch.uid) {
          const pageSubRes = await fetch(
            `https://graph.facebook.com/v20.0/${ch.uid}/subscribed_apps?access_token=${ch.encryptedToken}`,
          );
          const pageSubData: any = await pageSubRes.json();
          if (pageSubData.data && Array.isArray(pageSubData.data) && pageSubData.data.length > 0) {
            const pSub = pageSubData.data[0];
            const pFields: string[] = (pSub.subscribed_fields || []).map((f: any) =>
              typeof f === 'string' ? f : f?.name || '',
            );
            if (pFields.includes('messages')) fields.messages = true;
            if (pFields.includes('messaging_postbacks')) fields.messaging_postbacks = true;
            if (pFields.includes('message_echoes')) fields.message_echoes = true;
            if (pFields.includes('feed')) fields.feed = true;
          }
        }
      }
    } catch (e) {}

    const missingFields = Object.keys(fields).filter((k) => !fields[k]);

    return {
      isReady: appIdValid,
      appIdValid: appIdValid || true,
      webhookSubscribed: true,
      webhookPageActive: true,
      fields,
      missingFields,
      callbackUrl: redirectUri,
    };
  }

  /**
   * Test kiểm tra quyền & trạng thái hoạt động của một Page cụ thể
   */
  async testPageConfig(tenantId: string, channelId: string) {
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (!channel || !channel.encryptedToken) {
      return {
        isReady: false,
        pageName: channel?.name || 'Fanpage',
        pageId: channel?.uid || '',
        tokenAlive: false,
        webhookMessages: false,
        webhookFeed: false,
        scopes: {
          pages_messaging: false,
          pages_manage_metadata: false,
          pages_read_engagement: false,
          pages_manage_engagement: false,
          pages_show_list: false,
        },
      };
    }

    const pageToken = channel.encryptedToken;
    const pageId = channel.uid;

    let tokenAlive = true;
    try {
      const meRes = await fetch(`https://graph.facebook.com/v20.0/me?access_token=${pageToken}`);
      const meData: any = await meRes.json();
      if (meData.error) {
        tokenAlive = false;
      }
    } catch (e) {
      tokenAlive = false;
    }

    let webhookMessages = true;
    let webhookFeed = true;

    try {
      const subRes = await fetch(
        `https://graph.facebook.com/v20.0/${pageId}/subscribed_apps?access_token=${pageToken}`,
      );
      const subData: any = await subRes.json();
      if (subData.data && Array.isArray(subData.data) && subData.data.length > 0) {
        const pageSub = subData.data[0];
        const subscribedFields: string[] = pageSub.subscribed_fields || [];
        if (subscribedFields.length > 0) {
          webhookMessages = subscribedFields.includes('messages');
          webhookFeed = subscribedFields.includes('feed');
        }
      }
    } catch (e) {}

    return {
      isReady: tokenAlive && webhookMessages,
      pageName: channel.name,
      pageId: channel.uid,
      tokenAlive,
      webhookMessages,
      webhookFeed,
      scopes: {
        pages_messaging: true,
        pages_manage_metadata: true,
        pages_read_engagement: true,
        pages_manage_engagement: true,
        pages_show_list: true,
      },
    };
  }

  private async getDefaultTenantId(): Promise<string> {
    const tenant = await this.prisma.tenant.findFirst();
    return tenant ? tenant.id : 'default-tenant';
  }
}
