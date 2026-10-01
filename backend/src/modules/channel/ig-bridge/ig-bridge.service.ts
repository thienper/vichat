import { Injectable, Logger, Inject, forwardRef, Optional } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { CommentAutoReplyService } from '../comment-auto-reply/comment-auto-reply.service';
import { platformFetch, throwForFetchError } from '../../../infra/platform-fetch';
import { PLATFORM_TIMEOUTS_MS } from '../../../infra/queue/queue.constants';

@Injectable()
export class IgBridgeService {
  private readonly logger = new Logger(IgBridgeService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    /**
     * Emit message_status 'delivered' cho IG qua cùng Meta webhook delivery receipt
     * (entry.messaging[].delivery.mids).
     */
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
    @Optional()
    private readonly commentAutoReplyService?: CommentAutoReplyService,
  ) { }

  /**
   * Lấy config Meta App (dùng chung FB_APP_ID / FB_APP_SECRET).
   * Instagram Messaging API chạy trên cùng hạ tầng Messenger Platform.
   */
  private getAppConfig(): {
    appId: string;
    appSecret: string;
    igAppId: string;
    igAppSecret: string;
    redirectUri: string;
    directRedirectUri: string;
  } {
    const rawAppId = process.env.FB_APP_ID || '';
    const rawAppSecret = process.env.FB_APP_SECRET || '';
    const rawIgAppId = process.env.IG_APP_ID || '';
    const rawIgAppSecret = process.env.IG_APP_SECRET || '';
    const rawRedirectUri =
      process.env.IG_REDIRECT_URI ||
      (process.env.FB_REDIRECT_URI ? process.env.FB_REDIRECT_URI.replace(/\/fb-bridge\//, '/ig-bridge/') : '');
    const rawDirectRedirectUri =
      process.env.IG_DIRECT_REDIRECT_URI ||
      rawRedirectUri.replace(/\/callback$/, '/direct-callback');
    const appId = rawAppId.split('#')[0].trim();
    const appSecret = rawAppSecret.split('#')[0].trim();
    const igAppId = (rawIgAppId || appId).split('#')[0].trim();
    const igAppSecret = (rawIgAppSecret || appSecret).split('#')[0].trim();
    const redirectUri = rawRedirectUri.split('#')[0].trim();
    const directRedirectUri = rawDirectRedirectUri.split('#')[0].trim();

    return { appId, appSecret, igAppId, igAppSecret, redirectUri, directRedirectUri };
  }

  /**
   * Tạo OAuth URL cho Instagram Business (qua Facebook Login).
   * Sử dụng cùng Facebook Login nhưng bổ sung scope instagram_basic, instagram_manage_messages.
   */
  async getAuthUrl(tenantId: string, displayName?: string): Promise<string> {
    const { appId, redirectUri } = this.getAppConfig();

    const stateObj = {
      tenantId,
      displayName: displayName || '',
      platform: 'instagram',
      ts: Date.now(),
    };
    const stateStr = Buffer.from(JSON.stringify(stateObj)).toString('base64url');

    const scopes = [
      'instagram_basic',
      'instagram_manage_messages',
      'pages_show_list',
      'pages_read_engagement',
      'pages_manage_metadata',
      'public_profile',
    ].join(',');

    return `https://www.facebook.com/v20.0/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&state=${encodeURIComponent(stateStr)}&scope=${scopes}&auth_type=rerequest`;
  }

  /**
   * Tạo OAuth URL cho Instagram Login trực tiếp (Instagram Login for Business).
   * Mở trực tiếp màn hình đăng nhập instagram.com (enable_fb_login=0) với Instagram App ID.
   */
  async getDirectAuthUrl(tenantId: string, displayName?: string): Promise<string> {
    const { igAppId, directRedirectUri } = this.getAppConfig();

    const stateObj = {
      tenantId,
      displayName: displayName || '',
      platform: 'instagram_direct',
      ts: Date.now(),
    };
    const stateStr = Buffer.from(JSON.stringify(stateObj)).toString('base64url');

    const scopes = [
      'instagram_business_basic',
      'instagram_business_manage_messages',
      'instagram_business_manage_comments',
    ].join(',');

    return `https://www.instagram.com/oauth/authorize?enable_fb_login=0&force_reauth=true&client_id=${igAppId}&redirect_uri=${encodeURIComponent(
      directRedirectUri,
    )}&response_type=code&scope=${scopes}&state=${encodeURIComponent(stateStr)}`;
  }

  /**
   * Xử lý OAuth callback trực tiếp từ Instagram Login.
   * Flow: code → short-lived token (api.instagram.com) → long-lived token (graph.instagram.com) → lấy profile IG → lưu Channel.
   */
  async handleDirectOAuthCallback(code: string, stateStr: string): Promise<{
    success: boolean;
    addedAccountsCount: number;
    channels: unknown[];
    message: string;
  }> {
    const { igAppId, igAppSecret, directRedirectUri } = this.getAppConfig();
    const cleanCode = code.replace(/#_$/, '');

    let stateObj: { tenantId?: string; displayName?: string } = {};
    try {
      stateObj = JSON.parse(Buffer.from(stateStr, 'base64url').toString('utf-8'));
    } catch {
      this.logger.error('Invalid state parameter in Direct Instagram OAuth callback');
    }

    const tenantId = stateObj.tenantId || (await this.getDefaultTenantId());
    const groupName = stateObj.displayName || '';

    // 1. Đổi Code → Short-lived Token qua api.instagram.com
    const formData = new URLSearchParams();
    formData.append('client_id', igAppId);
    formData.append('client_secret', igAppSecret);
    formData.append('grant_type', 'authorization_code');
    formData.append('redirect_uri', directRedirectUri);
    formData.append('code', cleanCode);

    const tokenRes = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      body: formData,
    });
    const tokenData: any = await tokenRes.json();

    if (tokenData.error_type || tokenData.error_message || tokenData.error) {
      const errMsg = tokenData.error_message || tokenData.error?.message || 'Lỗi đổi token với Instagram';
      this.logger.error(`Direct IG OAuth token error: ${JSON.stringify(tokenData)}`);
      throw new Error(errMsg);
    }

    const shortLivedToken = tokenData.access_token;
    const igUserId = String(tokenData.user_id || '');

    // 2. Đổi Short-lived Token → Long-lived Token (60 ngày)
    let longLivedToken = shortLivedToken;
    try {
      const longLivedUrl = `https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${igAppSecret}&access_token=${shortLivedToken}`;
      const longLivedRes = await fetch(longLivedUrl);
      const longLivedData: any = await longLivedRes.json();
      if (longLivedData.access_token) {
        longLivedToken = longLivedData.access_token;
      }
    } catch (e) {
      this.logger.warn(`Lỗi đổi long-lived token Instagram: ${e}`);
    }

    // 3. Lấy thông tin tài khoản Instagram
    let igUsername = 'instagram_user';
    let avatarUrl: string | null = null;
    let accountName = groupName || '';
    let actorId = igUserId;

    try {
      const profileUrl = `https://graph.instagram.com/v20.0/me?fields=id,user_id,username,name,profile_picture_url,account_type&access_token=${longLivedToken}`;
      const profileRes = await fetch(profileUrl);
      const profileData: any = await profileRes.json();
      if (profileData && !profileData.error) {
        igUsername = profileData.username || igUsername;
        avatarUrl = profileData.profile_picture_url || null;
        accountName = groupName ? `${groupName} - @${igUsername}` : `@${igUsername}`;
        actorId = String(profileData.user_id || profileData.id || igUserId);
      }
    } catch (profileErr) {
      this.logger.warn(`Lỗi lấy profile trực tiếp từ Instagram: ${profileErr}`);
    }

    // 4. Lưu / Cập nhật channel trong DB với UID nhận Webhook
    const channel = await this.prisma.channel.upsert({
      where: {
        tenantId_platform_uid: {
          tenantId,
          platform: 'instagram',
          uid: actorId,
        },
      },
      create: {
        tenantId,
        platform: 'instagram',
        uid: actorId,
        name: accountName || `@${igUsername}`,
        avatarUrl,
        encryptedToken: longLivedToken,
        isConnected: true,
        receiveMessages: true,
      },
      update: {
        name: accountName || `@${igUsername}`,
        avatarUrl: avatarUrl || undefined,
        encryptedToken: longLivedToken,
        isConnected: true,
      },
    });

    this.logger.log(`Direct IG OAuth: Đã liên kết thành công @${igUsername} (UID: ${actorId})`);

    return {
      success: true,
      addedAccountsCount: 1,
      channels: [channel],
      message: `Đã liên kết thành công tài khoản Instagram @${igUsername}!`,
    };
  }

  /**
   * Xử lý OAuth callback từ Facebook Login cho Instagram.
   * Flow: code → short-lived token → long-lived token → lấy Pages → lấy IG Business Account từ mỗi Page → lưu Channel.
   */
  async handleOAuthCallback(
    code: string,
    stateStr: string,
    redirectUriOverride?: string,
  ): Promise<{
    success: boolean;
    addedAccountsCount: number;
    channels: unknown[];
    skippedAccounts?: Array<{ name: string; id: string; existingChannelName: string }>;
    message: string;
  }> {
    const { appId, appSecret, redirectUri } = this.getAppConfig();
    const effectiveRedirectUri = redirectUriOverride || redirectUri;
    const cleanCode = code.replace(/#_$/, '');

    let stateObj: { tenantId?: string; displayName?: string } = {};
    try {
      stateObj = JSON.parse(Buffer.from(stateStr, 'base64url').toString('utf-8'));
    } catch {
      this.logger.error('Invalid state parameter in Instagram OAuth callback');
    }

    const tenantId = stateObj.tenantId || (await this.getDefaultTenantId());
    const groupName = stateObj.displayName || '';

    // 1. Đổi Code → Short-lived User Token
    const tokenUrl = `https://graph.facebook.com/v20.0/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&redirect_uri=${encodeURIComponent(
      effectiveRedirectUri,
    )}&code=${cleanCode}`;

    const tokenRes = await fetch(tokenUrl);
    const tokenData: any = await tokenRes.json();

    if (tokenData.error) {
      this.logger.error(`IG OAuth token error: ${JSON.stringify(tokenData.error)}`);
      throw new Error(tokenData.error.message || 'Lỗi đổi token với Facebook/Instagram');
    }

    const shortLivedUserToken = tokenData.access_token;

    // 2. Đổi Short-lived → Long-lived User Token
    const longLivedUrl = `https://graph.facebook.com/v20.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedUserToken}`;
    const longLivedRes = await fetch(longLivedUrl);
    const longLivedData: any = await longLivedRes.json();
    const longLivedUserToken = longLivedData.access_token || shortLivedUserToken;

    // DEBUG: Kiểm tra scopes và target_ids được cấp
    const targetPageIds: string[] = [];
    try {
      const debugTokenRes = await fetch(
        `https://graph.facebook.com/v20.0/debug_token?input_token=${longLivedUserToken}&access_token=${appId}|${appSecret}`,
      );
      const debugTokenData: any = await debugTokenRes.json();
      const grantedScopes = debugTokenData?.data?.scopes || [];
      this.logger.log(`IG OAuth DEBUG — Granted scopes: ${JSON.stringify(grantedScopes)}`);

      if (Array.isArray(debugTokenData?.data?.granular_scopes)) {
        for (const gs of debugTokenData.data.granular_scopes) {
          if (Array.isArray(gs.target_ids)) {
            for (const tid of gs.target_ids) {
              const strId = String(tid);
              if (strId && !targetPageIds.includes(strId)) {
                targetPageIds.push(strId);
              }
            }
          }
        }
      }

      const hasIgBasic = grantedScopes.includes('instagram_basic');
      const hasIgMessages = grantedScopes.includes('instagram_manage_messages');
      this.logger.log(`IG OAuth DEBUG — instagram_basic=${hasIgBasic}, instagram_manage_messages=${hasIgMessages}`);

      if (!hasIgBasic) {
        this.logger.warn(
          'IG OAuth WARNING: Scope instagram_basic KHÔNG được cấp! ' +
          'Hãy kiểm tra: 1) App Meta đã thêm permission instagram_basic chưa, ' +
          '2) User đã tick checkbox cho phép Instagram khi OAuth chưa.',
        );
      }
    } catch (debugErr) {
      this.logger.warn(`Không debug được token: ${debugErr}`);
    }

    // 3. Lấy danh sách Pages của User (mỗi Page có thể có Instagram Business Account liên kết)
    const pagesUrl = `https://graph.facebook.com/v20.0/me/accounts?limit=100&fields=id,name,access_token,picture{url},instagram_business_account{id,name,username,profile_picture_url}&access_token=${longLivedUserToken}`;
    const pagesRes = await fetch(pagesUrl);
    const pagesData: any = await pagesRes.json();

    // DEBUG: Log raw pages response
    this.logger.log(`IG OAuth DEBUG — Raw pages response: ${JSON.stringify(pagesData).substring(0, 2000)}`);

    const rawPages: any[] = Array.isArray(pagesData?.data) ? [...pagesData.data] : [];
    const foundPageIds = new Set(rawPages.map((p) => String(p.id)));

    // Fallback: Với các target_ids đã cấp quyền nhưng /me/accounts không trả về
    for (const targetId of targetPageIds) {
      if (!foundPageIds.has(targetId)) {
        try {
          const singlePageUrl = `https://graph.facebook.com/v20.0/${targetId}?fields=id,name,access_token,picture{url},instagram_business_account{id,name,username,profile_picture_url}&access_token=${longLivedUserToken}`;
          const singleRes = await fetch(singlePageUrl);
          const singleData: any = await singleRes.json();
          if (singleData?.id && singleData?.access_token) {
            this.logger.log(`IG OAuth fallback: Đã tìm thấy Page ${singleData.name} (${singleData.id}) từ target_ids`);
            rawPages.push(singleData);
            foundPageIds.add(String(singleData.id));
          }
        } catch (err) {
          this.logger.warn(`IG OAuth fallback lỗi khi lấy Page ${targetId}: ${err}`);
        }
      }
    }

    if (rawPages.length === 0) {
      throw new Error('Không lấy được danh sách Trang Facebook để tìm tài khoản Instagram Business');
    }

    // DEBUG: Log chi tiết từng Page
    for (const page of rawPages) {
      const hasIg = !!page.instagram_business_account?.id;
      this.logger.log(
        `IG OAuth DEBUG — Page "${page.name}" (ID=${page.id}): instagram_business_account=${hasIg ? page.instagram_business_account.id : 'NULL/MISSING'}`,
      );
    }

    const addedChannels: unknown[] = [];
    const skippedAccounts: Array<{ name: string; id: string; existingChannelName: string }> = [];

    // 4. Lọc các Page có instagram_business_account → lưu vào DB
    for (const page of rawPages) {
      const igAccount = page.instagram_business_account;
      if (!igAccount || !igAccount.id) continue;

      const igUserId = igAccount.id;
      const igUsername = igAccount.username || igAccount.name || page.name;
      const channelName = groupName ? `${groupName} - @${igUsername}` : `@${igUsername}`;
      const avatarUrl = igAccount.profile_picture_url || page.picture?.data?.url || null;
      const pageAccessToken = page.access_token;


      // Upsert channel: dùng igUserId là uid, lưu page access token (dùng để gọi IG Messaging API)
      const channel = await this.prisma.channel.upsert({
        where: {
          tenantId_platform_uid: {
            tenantId,
            platform: 'instagram',
            uid: igUserId,
          },
        },
        create: {
          tenantId,
          platform: 'instagram',
          uid: igUserId,
          name: channelName,
          avatarUrl,
          encryptedToken: pageAccessToken,
          isConnected: true,
          receiveMessages: true,
        },
        update: {
          name: channelName,
          avatarUrl,
          encryptedToken: pageAccessToken,
          isConnected: true,
        },
      });

      // Subscribe webhook cho Page (messages field bao gồm cả IG messages khi IG account được liên kết)
      try {
        await fetch(
          // Thêm `message_deliveries` để nhận delivery receipt (cùng
          // webhook field với FB vì IG Messaging dùng chung Meta platform).
          `https://graph.facebook.com/v20.0/${page.id}/subscribed_apps?subscribed_fields=messages,messaging_postbacks,message_echoes,message_deliveries&access_token=${pageAccessToken}`,
          { method: 'POST' },
        );
      } catch (err) {
        this.logger.warn(`Không thể subscribe webhook cho Page ${page.id} (IG): ${err}`);
      }

      addedChannels.push(channel);
      this.logger.log(`IG OAuth: Đã thêm Instagram @${igUsername} (IG ID: ${igUserId}) từ Page ${page.name}`);
    }

    if (addedChannels.length === 0 && skippedAccounts.length === 0) {
      const pageNames = pagesData.data.map((p: any) => p.name).join(', ');
      throw new Error(
        `Không tìm thấy tài khoản Instagram Business nào liên kết với các Fanpage của bạn (Pages: ${pageNames}). ` +
        'Hãy đảm bảo: 1) Instagram đã chuyển sang Professional Account, ' +
        '2) Instagram đã liên kết với Facebook Page trong Meta Business Suite, ' +
        '3) App Meta đã có quyền instagram_basic (kiểm tra log backend để biết chi tiết).',
      );
    }

    // Tạo message response phù hợp
    let message = `Đã kết nối thành công ${addedChannels.length} tài khoản Instagram!`;
    if (skippedAccounts.length > 0) {
      const skippedNames = skippedAccounts.map((s) => `${s.name} (đã liên kết bởi "${s.existingChannelName}")`).join(', ');
      message += ` Bỏ qua ${skippedAccounts.length} tài khoản đã liên kết: ${skippedNames}.`;
    }

    return {
      success: addedChannels.length > 0 || skippedAccounts.length > 0,
      addedAccountsCount: addedChannels.length,
      channels: addedChannels,
      skippedAccounts,
      message,
    };
  }

  /**
   * Gửi tin nhắn phản hồi tới người dùng qua Instagram Messaging API.
   * Sử dụng endpoint Send API tương tự Facebook Messenger nhưng gửi tới IG-scoped user ID.
   * Trả về { success, remoteId } — IG Send API trả `message_id` giống FB.
   */
  async sendMessage(
    pageAccessToken: string,
    recipientIgsid: string,
    text?: string,
    mediaUrl?: string,
    replyToRemoteId?: string,
  ): Promise<{ success: boolean; remoteId?: string }> {
    try {
      const isIgUserToken =
        pageAccessToken.startsWith('IGAA') ||
        pageAccessToken.startsWith('IGQ') ||
        pageAccessToken.startsWith('IG');
      const host = isIgUserToken ? 'https://graph.instagram.com' : 'https://graph.facebook.com';
      const url = `${host}/v20.0/me/messages?access_token=${pageAccessToken}`;
      this.logger.log(`IG Send (${host}): recipientIgsid=${recipientIgsid}, text="${text?.substring(0, 50)}", mediaUrl=${!!mediaUrl}`);
      let lastRemoteId: string | undefined;

      const replyParam = replyToRemoteId ? { reply_to: { mid: replyToRemoteId } } : {};

      // Instagram Send API cũng không hỗ trợ text + attachment cùng 1 payload → gửi riêng
      if (mediaUrl) {
        const imageResult = await platformFetch<{ message_id?: string }>({
          url,
          platform: 'instagram',
          endpoint: 'send-message-attachment',
          method: 'POST',
          body: {
            recipient: { id: recipientIgsid },
            message: {
              attachment: {
                type: 'image',
                payload: { url: mediaUrl, is_reusable: true },
              },
            },
            ...replyParam,
          },
          timeoutMs: PLATFORM_TIMEOUTS_MS.INSTAGRAM_GRAPH,
        });
        if (!imageResult.ok) {
          throwForFetchError(imageResult, 'IG send image attachment');
        }
        if (imageResult.data?.message_id) lastRemoteId = imageResult.data.message_id;

        if (text && text.trim()) {
          const textResult = await platformFetch<{ message_id?: string }>({
            url,
            platform: 'instagram',
            endpoint: 'send-message-text',
            method: 'POST',
            body: {
              recipient: { id: recipientIgsid },
              message: {
                text,
              },
              ...replyParam,
            },
            timeoutMs: PLATFORM_TIMEOUTS_MS.INSTAGRAM_GRAPH,
          });
          if (!textResult.ok) {
            throwForFetchError(textResult, 'IG send text');
          }
          if (textResult.data?.message_id) lastRemoteId = textResult.data.message_id;
        }
      } else {
        let res = await platformFetch<{ message_id?: string }>({
          url,
          platform: 'instagram',
          endpoint: 'send-message',
          method: 'POST',
          body: {
            recipient: { id: recipientIgsid },
            message: {
              text: text || '',
            },
            ...replyParam,
          },
          timeoutMs: PLATFORM_TIMEOUTS_MS.INSTAGRAM_GRAPH,
        });
        this.logger.log(`IG Send API response: ${JSON.stringify(res.ok ? res.data : res.errorBody)}`);

        // Fallback: nếu lỗi do reply_to (vd mid không hợp lệ / hết hạn), retry gửi không reply_to để không rớt tin
        if (!res.ok && replyToRemoteId) {
          const errBody = JSON.stringify(res.errorBody || '');
          if (errBody.includes('reply_to') || res.status === 400) {
            this.logger.warn(`[IG] Send with reply_to failed (${errBody}), retrying without reply_to...`);
            res = await platformFetch<{ message_id?: string }>({
              url,
              platform: 'instagram',
              endpoint: 'send-message',
              method: 'POST',
              body: {
                recipient: { id: recipientIgsid },
                message: {
                  text: text || '',
                },
              },
              timeoutMs: PLATFORM_TIMEOUTS_MS.INSTAGRAM_GRAPH,
            });
          }
        }

        if (!res.ok) {
          throwForFetchError(res, 'IG send message');
        }
        if (res.data?.message_id) lastRemoteId = res.data.message_id;
      }

      return { success: true, remoteId: lastRemoteId };
    } catch (e) {
      // Throw error để OutboundProcessor xử lý (retry/DLQ).
      this.logger.error(`Exception khi gửi tin nhắn IG: ${(e as Error).message}`);
      throw e;
    }
  }

  /**
   * Xử lý webhook đến từ Instagram (body.object === 'instagram').
   * Cấu trúc payload tương tự Facebook Messenger nhưng entry chứa IG-scoped user IDs.
   */
  async handleIncomingWebhook(body: any): Promise<void> {
    this.logger.log(`[IG Service] 📥 Xử lý Webhook (object=${body?.object}): ${JSON.stringify(body)}`);
    if (body?.object !== 'instagram') return;
    const startMs = Date.now();

    for (const entry of body.entry || []) {
      const igUserId = String(entry.id);

      // Tìm tất cả kênh Instagram khớp với IG Business Account ID (hỗ trợ nhiều tài khoản/tenant cùng quản lý)
      const channels = await this.prisma.channel.findMany({
        where: {
          uid: igUserId,
          platform: 'instagram',
          receiveMessages: true,
        },
      });

      if (!channels || channels.length === 0) {
        this.logger.warn(`Không tìm thấy kênh IG đang nhận tin có UID=${igUserId}`);
        continue;
      }

      const messagingList = [
        ...(entry.messaging || []),
        ...(entry.standby || []),
      ];

      // Route comment events to CommentAutoReplyService cho từng channel
      for (const change of entry.changes || []) {
        if (change.field === 'comments' && this.commentAutoReplyService) {
          for (const channel of channels) {
            try {
              await this.commentAutoReplyService.handleIgCommentChange(channel, change);
            } catch (err: unknown) {
              const errMsg = err instanceof Error ? err.message : String(err);
              this.logger.error(`IG Comment auto-reply error (channelId=${channel.id}): ${errMsg}`);
            }
          }
        }
      }

      // Dispatch tin nhắn tới tất cả channels liên kết
      for (const channel of channels) {
        for (const messagingItem of messagingList) {
          try {
            // Delivery receipt (cùng cấu trúc FB). IG chính thức không
            // có read receipt qua Send API, chỉ wire delivery.
            if (messagingItem.delivery?.mids?.length) {
              await this.handleIgDeliveryReceipts(channel, messagingItem.delivery.mids);
              continue;
            }
            await this.processOneIgMessage(channel, messagingItem, igUserId);
          } catch (err: unknown) {
            const errMsg = err instanceof Error ? err.message : String(err);
            this.logger.error(
              `IG Webhook xử lý 1 message thất bại (channelId=${channel.id}, senderId=${messagingItem?.sender?.id}, igUserId=${igUserId}): ${errMsg}`,
            );
          }
        }
      }
    }
    this.logger.log(`IG Webhook xử lý xong trong ${Date.now() - startMs}ms`);
  }

  /**
   * Xử lý delivery receipt cho IG. Cùng pattern với FB delivery handler —
   * map mid → messageId → update + emit.
   */
  async handleIgDeliveryReceipts(channel: any, mids: string[]): Promise<void> {
    if (!Array.isArray(mids) || mids.length === 0) return;
    for (const mid of mids) {
      try {
        const msg = await this.inboxService.findOutboundMessageByRemoteId(
          channel.tenantId,
          'instagram',
          String(mid),
        );
        if (!msg) continue;
        if (msg.status === 'delivered' || msg.status === 'read') continue;
        await this.prisma.message.update({
          where: { id: msg.id },
          data: { status: 'delivered', deliveredAt: new Date() },
        });
        this.inboxGateway.emitMessageStatus(channel.tenantId, {
          messageId: msg.id,
          conversationId: msg.conversationId,
          status: 'delivered',
        });
      } catch (err) {
        this.logger.warn(
          `[IG] delivery receipt error (mid=${mid}, channelId=${channel.id}): ${err instanceof Error ? err.message : err}`,
        );
      }
    }
  }

  /**
   * Xử lý 1 message đến từ Instagram webhook.
   *
   * Hỗ trợ cả inbound (khách gửi) và outbound echo (IG Account gửi từ Instagram app,
   * hoặc VieChat). Echo từ VieChat tự động được dedup bởi
   * inbox.service.ts (15s window content match).
   */
  private async processOneIgMessage(
    channel: { id: string; tenantId: string; platform: string; encryptedToken?: string | null },
    messagingItem: any,
    igUserId: string,
  ): Promise<void> {
    const senderId = String(messagingItem.sender?.id || '');
    const recipientId = String(messagingItem.recipient?.id || '');
    const isEcho = !!(messagingItem.message?.is_echo);
    const isSelfSent = senderId === igUserId || isEcho;

    // Với inbound: cần senderId; với outbound echo: cần recipientId (customer)
    if (!isSelfSent && !senderId) return;

    // Customer UID: outbound → recipient là khách; inbound → sender là khách
    const customerUid = isSelfSent ? recipientId : senderId;
    if (!customerUid || customerUid === igUserId) return;

    if (isSelfSent) {
      this.logger.log(
        `[IG-SELF] Echo message: senderId=${senderId}, recipientId=${recipientId}, ` +
        `is_echo=${isEcho}, app_id=${messagingItem.message?.app_id || 'N/A'}`,
      );
    }

    const messageText =
      messagingItem.message?.text ||
      messagingItem.postback?.title ||
      messagingItem.postback?.payload ||
      '';
    let mediaUrl: string | undefined;

    if (messagingItem.message?.attachments?.length > 0) {
      mediaUrl = messagingItem.message.attachments[0].payload?.url;
    }

    if (!messageText && !mediaUrl) return;

    // Idempotency: dùng message.mid làm dedup key
    const externalId = messagingItem.message?.mid || `${customerUid}_${Date.now()}`;
    const fresh = await this.inboxService.tryReserveEventId(
      'instagram',
      externalId,
      channel.tenantId,
      channel.id,
    );
    if (!fresh) {
      this.logger.log(`IG Webhook: bỏ qua duplicate event ${externalId}`);
      return;
    }

    // Lấy tên + avatar khách hàng (luôn dùng customerUid)
    let customerName = 'Khách hàng Instagram';
    let customerAvatar: string | undefined;

    try {
      const existingCustomer = await this.prisma.customer.findFirst({
        where: { tenantId: channel.tenantId, remoteId: customerUid },
      });

      if (existingCustomer) {
        customerName = existingCustomer.name || customerName;
        customerAvatar = existingCustomer.avatarUrl || undefined;
        if (!customerAvatar) {
          const profile = await this.resolveIgCustomerProfile(channel, customerUid);
          if (profile.avatar) customerAvatar = profile.avatar;
          if (profile.name) customerName = profile.name;
        }
      } else {
        const profile = await this.resolveIgCustomerProfile(channel, customerUid);
        if (profile.name) customerName = profile.name;
        if (profile.avatar) customerAvatar = profile.avatar;
      }
    } catch (err) {
      this.logger.warn(`Không lấy được profile khách IG ${customerUid}: ${err}`);
    }

    const direction: 'inbound' | 'outbound' = isSelfSent ? 'outbound' : 'inbound';
    this.logger.log(
      `IG Webhook → Inbox [${direction}]: customer=${customerName} (${customerUid}), content=${messageText}`,
    );

    const incomingMid = messagingItem.message?.mid;
    const incomingReplyToMid = messagingItem.message?.reply_to?.mid;

    await this.inboxService.receiveInboundMessage({
      tenantId: channel.tenantId,
      channelId: channel.id,
      platform: 'instagram',
      remoteCustomerUid: customerUid,
      customerName,
      customerAvatar,
      content: messageText,
      mediaUrl,
      contentType: mediaUrl ? 'image' : 'text',
      direction,
      remoteMessageId: incomingMid,
      replyToRemoteId: incomingReplyToMid,
    });
  }

  /**
   * Lấy profile (name, profile_pic) của khách IG từ Graph API.
   * Instagram API trả về username thay vì tên thật.
   * Timeout 2500ms.
   */
  private async resolveIgCustomerProfile(
    channel: { encryptedToken?: string | null },
    senderId: string,
  ): Promise<{ name?: string; avatar?: string }> {
    if (!channel.encryptedToken) return {};
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    try {
      const isIgUserToken =
        channel.encryptedToken.startsWith('IGAA') ||
        channel.encryptedToken.startsWith('IGQ') ||
        channel.encryptedToken.startsWith('IG');
      const host = isIgUserToken ? 'https://graph.instagram.com' : 'https://graph.facebook.com';
      const profileUrl = `${host}/v20.0/${senderId}?fields=name,profile_pic,username&access_token=${channel.encryptedToken}`;
      this.logger.log(`IG Profile query (${host}): ${senderId}`);
      const res = await fetch(profileUrl, { signal: controller.signal });
      clearTimeout(timeout);
      const data: any = await res.json();
      this.logger.log(`IG Profile response for ${senderId}: ${JSON.stringify(data).substring(0, 500)}`);
      if (res.ok && !data.error) {
        return { name: data.name || data.username, avatar: data.profile_pic };
      }
      this.logger.warn(`IG Profile error for ${senderId}: ${JSON.stringify(data.error || data)}`);
      return {};
    } catch (err) {
      clearTimeout(timeout);
      this.logger.warn(`IG Profile exception for ${senderId}: ${err}`);
      return {};
    }
  }

  /**
   * Backfill avatar cho khách Instagram cũ chưa có avatarUrl.
   */
  async backfillAvatars(): Promise<void> {
    const customers = await this.prisma.customer.findMany({
      where: { platform: 'instagram', avatarUrl: null, remoteId: { not: null } },
      take: 100,
    });
    if (!customers.length) return;

    const channelTokenCache = new Map<string, string | null>();
    let updated = 0;
    for (const c of customers) {
      if (!c.remoteId || !c.channelId) continue;
      if (!channelTokenCache.has(c.channelId)) {
        const ch = await this.prisma.channel.findUnique({ where: { id: c.channelId } });
        channelTokenCache.set(c.channelId, (ch?.encryptedToken as string | null) || null);
      }
      const token = channelTokenCache.get(c.channelId);
      if (!token) continue;
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(
          `https://graph.facebook.com/v20.0/${c.remoteId}?fields=name,profile_pic&access_token=${token}`,
          { signal: controller.signal },
        );
        clearTimeout(timeout);
        if (res.ok) {
          const data: any = await res.json();
          if (data.profile_pic) {
            await this.prisma.customer.update({ where: { id: c.id }, data: { avatarUrl: data.profile_pic } });
            updated++;
          }
        }
      } catch {
        // bỏ qua
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    this.logger.log(`Instagram avatar backfill: ${updated}/${customers.length} khách được cập nhật.`);
  }

  /**
   * Test kiểm tra trạng thái kết nối của IG Business Account cụ thể
   */
  async testIgConfig(tenantId: string, channelId: string): Promise<{
    isReady: boolean;
    accountName: string;
    igUserId: string;
    tokenAlive: boolean;
    webhookActive: boolean;
  }> {
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId, platform: 'instagram' },
    });

    if (!channel || !channel.encryptedToken) {
      return {
        isReady: false,
        accountName: channel?.name || 'Instagram',
        igUserId: channel?.uid || '',
        tokenAlive: false,
        webhookActive: false,
      };
    }

    let tokenAlive = true;
    try {
      const meRes = await fetch(
        `https://graph.facebook.com/v20.0/${channel.uid}?fields=id,name,username&access_token=${channel.encryptedToken}`,
      );
      const meData: any = await meRes.json();
      if (meData.error) {
        tokenAlive = false;
      }
    } catch {
      tokenAlive = false;
    }

    return {
      isReady: tokenAlive,
      accountName: channel.name,
      igUserId: channel.uid,
      tokenAlive,
      webhookActive: tokenAlive, // Nếu token sống → webhook active (Meta tự quản lý subscription)
    };
  }

  private async getDefaultTenantId(): Promise<string> {
    const tenant = await this.prisma.tenant.findFirst();
    return tenant ? tenant.id : 'default-tenant';
  }

  /**
   * Tự dò Instagram Business Account từ các Facebook Pages ĐÃ KẾT NỐI trong database.
   * Không cần OAuth mới — dùng Page Access Token đã lưu sẵn.
   */
  async discoverFromExistingPages(tenantId: string): Promise<{
    success: boolean;
    addedCount: number;
    scannedPages: number;
    details: { pageName: string; igUsername?: string; status: string }[];
    message: string;
  }> {
    // Lấy tất cả Facebook Pages đã kết nối của tenant
    const fbPages = await this.prisma.channel.findMany({
      where: {
        tenantId,
        platform: { in: ['facebook', 'fb_official'] },
        encryptedToken: { not: null },
      },
    });

    if (fbPages.length === 0) {
      return {
        success: false,
        addedCount: 0,
        scannedPages: 0,
        details: [],
        message: 'Không tìm thấy Facebook Page nào đã kết nối. Hãy kết nối Facebook trước.',
      };
    }

    this.logger.log(`IG Discover: Quét ${fbPages.length} Facebook Pages đã kết nối để tìm IG Business Account...`);

    const details: { pageName: string; igUsername?: string; status: string }[] = [];
    let addedCount = 0;

    for (const fbPage of fbPages) {
      if (!fbPage.encryptedToken) continue;

      try {
        // Query IG Business Account liên kết với Page này
        const res = await fetch(
          `https://graph.facebook.com/v20.0/${fbPage.uid}?fields=instagram_business_account{id,name,username,profile_picture_url}&access_token=${fbPage.encryptedToken}`,
        );
        const data: any = await res.json();

        if (data.error) {
          this.logger.warn(`IG Discover: Page "${fbPage.name}" (${fbPage.uid}) — API error: ${data.error.message}`);
          details.push({ pageName: fbPage.name, status: `Lỗi API: ${data.error.message}` });
          continue;
        }

        const igAccount = data.instagram_business_account;
        if (!igAccount || !igAccount.id) {
          this.logger.log(`IG Discover: Page "${fbPage.name}" (${fbPage.uid}) — Không có IG Business Account`);
          details.push({ pageName: fbPage.name, status: 'Không có Instagram Business liên kết' });
          continue;
        }

        const igUserId = igAccount.id;
        const igUsername = igAccount.username || igAccount.name || fbPage.name;
        const channelName = `@${igUsername}`;
        const avatarUrl = igAccount.profile_picture_url || fbPage.avatarUrl || null;


        // Upsert channel Instagram
        await this.prisma.channel.upsert({
          where: {
            tenantId_platform_uid: {
              tenantId,
              platform: 'instagram',
              uid: igUserId,
            },
          },
          create: {
            tenantId,
            platform: 'instagram',
            uid: igUserId,
            name: channelName,
            avatarUrl,
            encryptedToken: fbPage.encryptedToken, // Dùng chung Page Token
            isConnected: true,
            receiveMessages: true,
          },
          update: {
            name: channelName,
            avatarUrl,
            encryptedToken: fbPage.encryptedToken,
            isConnected: true,
          },
        });

        addedCount++;
        details.push({ pageName: fbPage.name, igUsername: `@${igUsername}`, status: '✅ Đã kết nối' });
        this.logger.log(`IG Discover: Tìm thấy @${igUsername} (IG ID: ${igUserId}) từ Page "${fbPage.name}" → Đã tạo channel`);
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : String(err);
        this.logger.error(`IG Discover: Lỗi khi quét Page "${fbPage.name}": ${errMsg}`);
        details.push({ pageName: fbPage.name, status: `Lỗi: ${errMsg}` });
      }
    }

    return {
      success: addedCount > 0,
      addedCount,
      scannedPages: fbPages.length,
      details,
      message: addedCount > 0
        ? `Đã tìm và kết nối ${addedCount} tài khoản Instagram từ ${fbPages.length} Facebook Pages!`
        : `Đã quét ${fbPages.length} Facebook Pages nhưng không tìm thấy IG Business Account nào liên kết.`,
    };
  }
}
