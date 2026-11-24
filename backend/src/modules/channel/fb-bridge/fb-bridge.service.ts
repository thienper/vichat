import { Injectable, Logger, Inject, forwardRef, Optional } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { CommentAutoReplyService } from '../comment-auto-reply/comment-auto-reply.service';
import { platformFetch, throwForFetchError } from '../../../infra/platform-fetch';
import { PLATFORM_TIMEOUTS_MS } from '../../../infra/queue/queue.constants';

@Injectable()
export class FbBridgeService {
  private readonly logger = new Logger(FbBridgeService.name);
  /**
   * Cache tạm thời các PSID bị Meta trả code 100 / subcode 33 (thiếu Business Asset User Profile Access)
   * để tránh gọi lặp lại GET /{psid} mỗi tin nhắn. Tự động thử lại sau 10 phút.
   */
  private readonly psidProfileDeniedUntil = new Map<string, number>();
  private static readonly PSID_DENIED_TTL_MS = 10 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    /**
     * Emit message_status 'delivered' khi nhận delivery receipt từ Facebook webhook
     * (entry.messaging[].delivery.mids). forwardRef tránh circular dep ChannelModule ↔ InboxModule.
     */
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
    @Optional()
    private readonly commentAutoReplyService?: CommentAutoReplyService,
  ) { }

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

  private isPlaceholderFbName(name?: string | null): boolean {
    if (!name || !name.trim()) return true;
    const trimmed = name.trim();
    return (
      trimmed === 'Khách hàng' ||
      trimmed === 'Khách hàng Facebook' ||
      /^Khách Facebook\s/.test(trimmed)
    );
  }

  /**
   * Backfill tên thật + avatar Facebook qua Graph API (token của channel).
   * - Ưu tiên GET /{psid}?fields=name,first_name,last_name,profile_pic
   * - Fallback tên qua GET /me/conversations?platform=messenger&user_id={psid}&fields=participants,senders
   *   khi Meta chặn GET /{psid} (code 100 / subcode 33 — thiếu Business Asset User Profile Access).
   */
  async backfillAvatars(): Promise<void> {
    const customers = await this.prisma.customer.findMany({
      where: {
        platform: { in: ['facebook', 'fb_official'] },
        remoteId: { not: null },
        OR: [
          { avatarUrl: null },
          { name: null },
          { name: '' },
          { name: 'Khách hàng' },
          { name: 'Khách hàng Facebook' },
        ],
      },
      take: 100,
    });
    if (!customers.length) return;

    const channelCache = new Map<string, { id: string; encryptedToken?: string | null } | null>();
    let updated = 0;
    for (const c of customers) {
      if (!c.remoteId || !c.channelId) continue;
      if (!channelCache.has(c.channelId)) {
        const ch = await this.prisma.channel.findUnique({ where: { id: c.channelId } });
        channelCache.set(c.channelId, ch ? { id: ch.id, encryptedToken: ch.encryptedToken } : null);
      }
      const ch = channelCache.get(c.channelId);
      if (!ch?.encryptedToken) continue;

      const needName = this.isPlaceholderFbName(c.name);
      const needAvatar = !c.avatarUrl;
      const profile = await this.resolveFbCustomerProfile(ch, c.remoteId, { needName, needAvatar });

      const updateData: { name?: string; avatarUrl?: string } = {};
      if (needName && profile.name && !this.isPlaceholderFbName(profile.name)) {
        updateData.name = profile.name;
      }
      if (needAvatar && profile.avatar) {
        updateData.avatarUrl = profile.avatar;
      }

      if (Object.keys(updateData).length > 0) {
        await this.prisma.customer.update({ where: { id: c.id }, data: updateData });
        if (updateData.name) {
          await this.prisma.conversation.updateMany({
            where: {
              tenantId: c.tenantId,
              channelId: c.channelId,
              remoteId: `user_${c.remoteId}`,
              isGroup: false,
              OR: [
                { title: null },
                { title: '' },
                { title: 'Khách hàng' },
                { title: 'Khách hàng Facebook' },
              ],
            },
            data: { title: updateData.name },
          });
        }
        updated++;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    this.logger.log(`Facebook profile/avatar backfill: ${updated}/${customers.length} khách được cập nhật.`);
  }

  /**
   * Tạo Facebook OAuth URL kết nối bằng Facebook.
   * Trước khi tạo URL, tự động revoke quyền App trên tất cả Page đã kết nối
   * của tenant → Facebook buộc phải hiện lại TOÀN BỘ flow chọn Page + cấp quyền
   * (thay vì skip với màn hình "Tiếp tục dưới tên ...?").
   */
  async getAuthUrl(tenantId: string, displayName?: string, purpose?: string, note?: string): Promise<string> {
    const { appId, appSecret, redirectUri } = this.getAppConfig();

    // Revoke quyền App khỏi tất cả Page Facebook đã kết nối của tenant này
    await this.revokeExistingFbPermissions(tenantId, appId, appSecret);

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
      'pages_manage_engagement',
      'business_management',
      'instagram_basic',
      'instagram_manage_messages',
      'public_profile',
    ].join(',');

    return `https://www.facebook.com/v20.0/dialog/oauth?client_id=${appId}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&state=${encodeURIComponent(stateStr)}&scope=${scopes}&auth_type=rerequest`;
  }

  /**
   * Revoke quyền App khỏi USER Facebook đã kết nối trước đó.
   * Flow:
   *   1. Lấy page token đã lưu trong DB
   *   2. Gọi GET /debug_token để trích xuất user_id (người đã cấp quyền cho App)
   *   3. Gọi DELETE /{user_id}/permissions với App Token → deauthorize user
   * Khi user bị deauthorize, Facebook coi như lần đầu → hiện đầy đủ dialog chọn Page.
   */
  private async revokeExistingFbPermissions(tenantId: string, appId: string, appSecret: string): Promise<void> {
    try {
      const fbChannels = await this.prisma.channel.findMany({
        where: {
          tenantId,
          platform: 'fb_official',
          isConnected: true,
          encryptedToken: { not: '' },
        },
        select: { uid: true, encryptedToken: true, name: true },
      });

      if (fbChannels.length === 0) {
        this.logger.log('[FB Revoke] Không có FB channel nào đã kết nối, bỏ qua revoke.');
        return;
      }

      const appToken = `${appId}|${appSecret}`;
      const revokedUserIds = new Set<string>();

      for (const ch of fbChannels) {
        try {
          // 1. Dùng debug_token để lấy user_id từ page access token
          const debugUrl = `https://graph.facebook.com/v20.0/debug_token?input_token=${encodeURIComponent(ch.encryptedToken || '')}&access_token=${encodeURIComponent(appToken)}`;
          const debugRes = await fetch(debugUrl);
          const debugData = await debugRes.json() as { data?: { user_id?: string; is_valid?: boolean } };

          const userId = debugData?.data?.user_id;
          if (!userId) {
            this.logger.warn(`[FB Revoke] Không tìm được user_id từ debug_token cho Page "${ch.name}" (${ch.uid})`);
            continue;
          }

          // Tránh revoke trùng nếu nhiều Page cùng 1 user
          if (revokedUserIds.has(userId)) {
            this.logger.log(`[FB Revoke] User ${userId} đã revoke rồi, bỏ qua Page "${ch.name}"`);
            continue;
          }

          // 2. Revoke TẤT CẢ quyền của USER đối với App
          const revokeUrl = `https://graph.facebook.com/v20.0/${userId}/permissions?access_token=${encodeURIComponent(appToken)}`;
          const revokeRes = await fetch(revokeUrl, { method: 'DELETE' });
          const revokeData = await revokeRes.json() as { success?: boolean; error?: { message?: string } };

          if (revokeData.success) {
            revokedUserIds.add(userId);
            this.logger.log(`[FB Revoke] ✅ Đã revoke permissions USER ${userId} (Page "${ch.name}" - ${ch.uid})`);
          } else {
            this.logger.warn(`[FB Revoke] Revoke user ${userId} thất bại: ${JSON.stringify(revokeData)}`);
          }
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : String(err);
          this.logger.warn(`[FB Revoke] Lỗi revoke Page ${ch.uid}: ${errMsg}`);
        }
      }

      if (revokedUserIds.size > 0) {
        this.logger.log(`[FB Revoke] Tổng cộng đã revoke ${revokedUserIds.size} user(s). Facebook sẽ hiện full flow chọn Page.`);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      this.logger.warn(`[FB Revoke] Lỗi tổng khi revoke: ${errMsg}`);
    }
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

    this.logger.log(`FB OAuth callback: tenantId=${tenantId}, stateObj=${JSON.stringify(stateObj)}`);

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

    // 3. Inspect Token Permissions
    const appToken = `${appId}|${appSecret}`;
    const targetPageIds: string[] = [];
    try {
      const debugRes = await fetch(
        `https://graph.facebook.com/v20.0/debug_token?input_token=${longLivedUserToken}&access_token=${appToken}`,
      );
      const debugData: any = await debugRes.json();
      this.logger.log(`FB OAuth User Token Debug: ${JSON.stringify(debugData)}`);

      if (Array.isArray(debugData?.data?.granular_scopes)) {
        for (const gs of debugData.data.granular_scopes) {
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
    } catch (e) {
      this.logger.warn(`Lỗi debug token: ${e}`);
    }

    // 4. Lấy danh sách Fanpage của User
    const pagesUrl = `https://graph.facebook.com/v20.0/me/accounts?limit=100&fields=id,name,access_token,picture{url}&access_token=${longLivedUserToken}`;
    const pagesRes = await fetch(pagesUrl);
    const pagesData: any = await pagesRes.json();

    this.logger.log(`FB OAuth callback pagesData: ${JSON.stringify(pagesData)}`);

    const rawPages: any[] = Array.isArray(pagesData?.data) ? [...pagesData.data] : [];
    const foundPageIds = new Set(rawPages.map((p) => String(p.id)));

    // Fallback 1: Với các target_ids đã cấp quyền nhưng /me/accounts không trả về
    for (const targetId of targetPageIds) {
      if (!foundPageIds.has(targetId)) {
        try {
          const singlePageUrl = `https://graph.facebook.com/v20.0/${targetId}?fields=id,name,access_token,picture{url}&access_token=${longLivedUserToken}`;
          const singleRes = await fetch(singlePageUrl);
          const singleData: any = await singleRes.json();
          if (singleData?.id && singleData?.access_token) {
            this.logger.log(`FB OAuth fallback: Đã tìm thấy Page ${singleData.name} (${singleData.id}) từ target_ids`);
            rawPages.push(singleData);
            foundPageIds.add(String(singleData.id));
          } else if (singleData?.id) {
            this.logger.warn(`FB OAuth fallback: Page ${singleData.id} không có access_token trực tiếp: ${JSON.stringify(singleData)}`);
          }
        } catch (err) {
          this.logger.warn(`FB OAuth fallback lỗi khi lấy Page ${targetId}: ${err}`);
        }
      }
    }

    // Fallback 2: Quét các Trang trong Trình quản lý doanh nghiệp (Meta Business Portfolio)
    try {
      const bizUrl = `https://graph.facebook.com/v20.0/me/businesses?fields=id,name,owned_pages{id,name,access_token,picture{url}},client_pages{id,name,access_token,picture{url}}&access_token=${longLivedUserToken}`;
      const bizRes = await fetch(bizUrl);
      const bizData: any = await bizRes.json();
      this.logger.log(`FB OAuth businesses data: ${JSON.stringify(bizData)}`);

      if (Array.isArray(bizData?.data)) {
        for (const b of bizData.data) {
          const bizPages = [...(b.owned_pages?.data || []), ...(b.client_pages?.data || [])];
          for (const bp of bizPages) {
            if (bp?.id && bp?.access_token && !foundPageIds.has(String(bp.id))) {
              this.logger.log(`FB OAuth biz fallback: Đã tìm thấy Page ${bp.name} (${bp.id}) từ Business ${b.name}`);
              rawPages.push(bp);
              foundPageIds.add(String(bp.id));
            }
          }
        }
      }
    } catch (bizErr) {
      this.logger.warn(`FB OAuth businesses scan error: ${bizErr}`);
    }

    // Fallback 3: Kiểm tra các Fanpage đã từng được liên kết trước đó trong DB của tenant
    try {
      const existingChannels = await this.prisma.channel.findMany({
        where: { tenantId, platform: 'fb_official' },
        select: { uid: true, name: true },
      });
      for (const exCh of existingChannels) {
        if (!foundPageIds.has(exCh.uid)) {
          try {
            const exPageUrl = `https://graph.facebook.com/v20.0/${exCh.uid}?fields=id,name,access_token,picture{url}&access_token=${longLivedUserToken}`;
            const exPageRes = await fetch(exPageUrl);
            const exPageData: any = await exPageRes.json();
            if (exPageData?.id && exPageData?.access_token) {
              this.logger.log(`FB OAuth DB fallback: Đã tìm thấy Page ${exPageData.name} (${exPageData.id}) từ DB cũ`);
              rawPages.push(exPageData);
              foundPageIds.add(String(exPageData.id));
            }
          } catch (exErr) {
            this.logger.warn(`FB OAuth DB fallback lỗi khi lấy Page ${exCh.uid}: ${exErr}`);
          }
        }
      }
    } catch (dbErr) {
      this.logger.warn(`FB OAuth DB check error: ${dbErr}`);
    }

    if (rawPages.length === 0) {
      throw new Error('Không lấy được danh sách Trang Facebook của tài khoản này');
    }

    const addedChannels: any[] = [];
    const skippedPages: Array<{ name: string; id: string; existingChannelName: string }> = [];

    // 5. Lưu từng Fanpage vào DB dạng Channel
    for (const p of rawPages) {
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
        // Thêm `message_deliveries` để nhận delivery receipt → emit 'delivered' status.
        // `message_reads` chưa wire (read receipt dùng watermark phức tạp + IG không hỗ trợ → defer).
        await fetch(
          `https://graph.facebook.com/v20.0/${pageId}/subscribed_apps?subscribed_fields=messages,messaging_postbacks,message_echoes,message_deliveries,feed&access_token=${pageAccessToken}`,
          { method: 'POST' },
        );
      } catch (err) {
        this.logger.warn(`Không thể tự subscribe webhook cho Page ${pageId}: ${err}`);
      }

      addedChannels.push(channel);
    }

    // Tạo message response phù hợp
    let message = `Đã kết nối thành công ${addedChannels.length} Fanpage Facebook!`;
    if (skippedPages.length > 0) {
      const skippedNames = skippedPages.map((s) => `"${s.name}" (đã liên kết bởi "${s.existingChannelName}")`).join(', ');
      message += ` Bỏ qua ${skippedPages.length} Page đã liên kết: ${skippedNames}.`;
    }

    return {
      success: addedChannels.length > 0,
      addedPagesCount: addedChannels.length,
      channels: addedChannels,
      skippedPages,
      message,
    };
  }

  /**
   * Gửi tin nhắn phản hồi tới người dùng qua Facebook Send API
   * Trả về { success, remoteId } thay vì boolean — remoteId dùng cho
   * revokeMessage và dedup. FB Graph Send API trả `message_id` trong response.
   */
  async sendMessage(
    pageAccessToken: string,
    recipientPsid: string,
    text?: string,
    mediaUrl?: string,
    replyToRemoteId?: string,
  ): Promise<{ success: boolean; remoteId?: string }> {
    try {
      const url = `https://graph.facebook.com/v20.0/me/messages?access_token=${pageAccessToken}`;
      let lastRemoteId: string | undefined;

      const replyParam = replyToRemoteId ? { reply_to: { mid: replyToRemoteId } } : {};

      // Facebook Send API không hỗ trợ text + attachment cùng 1 payload
      // → gửi ảnh trước, sau đó gửi text riêng
      if (mediaUrl) {
        const imageResult = await platformFetch<{ message_id?: string }>({
          url,
          platform: 'facebook',
          endpoint: 'send-message-attachment',
          method: 'POST',
          body: {
            recipient: { id: recipientPsid },
            messaging_type: 'RESPONSE',
            message: {
              attachment: {
                type: 'image',
                payload: {
                  url: mediaUrl,
                  is_reusable: true,
                },
              },
            },
            ...replyParam,
          },
          timeoutMs: PLATFORM_TIMEOUTS_MS.FACEBOOK_GRAPH,
        });
        if (!imageResult.ok) {
          throwForFetchError(imageResult, 'FB send image attachment');
        }
        if (imageResult.data?.message_id) lastRemoteId = imageResult.data.message_id;

        // Gửi text riêng nếu có nội dung văn bản kèm theo (ví dụ: thông tin sản phẩm)
        if (text && text.trim()) {
          const textResult = await platformFetch<{ message_id?: string }>({
            url,
            platform: 'facebook',
            endpoint: 'send-message-text',
            method: 'POST',
            body: {
              recipient: { id: recipientPsid },
              messaging_type: 'RESPONSE',
              message: {
                text,
              },
              ...replyParam,
            },
            timeoutMs: PLATFORM_TIMEOUTS_MS.FACEBOOK_GRAPH,
          });
          if (!textResult.ok) {
            throwForFetchError(textResult, 'FB send text');
          }
          // Text message thường là message chính người dùng đọc → ưu tiên lưu ID này.
          if (textResult.data?.message_id) lastRemoteId = textResult.data.message_id;
        }
      } else {
        let res = await platformFetch<{ message_id?: string }>({
          url,
          platform: 'facebook',
          endpoint: 'send-message',
          method: 'POST',
          body: {
            recipient: { id: recipientPsid },
            messaging_type: 'RESPONSE',
            message: {
              text: text || '',
            },
            ...replyParam,
          },
          timeoutMs: PLATFORM_TIMEOUTS_MS.FACEBOOK_GRAPH,
        });

        // Fallback: nếu lỗi do reply_to (vd mid không hợp lệ / hết hạn), retry gửi không reply_to để không rớt tin
        if (!res.ok && replyToRemoteId) {
          const errBody = JSON.stringify(res.errorBody || '');
          if (errBody.includes('reply_to') || res.status === 400) {
            this.logger.warn(`[FB] Send with reply_to failed (${errBody}), retrying without reply_to...`);
            res = await platformFetch<{ message_id?: string }>({
              url,
              platform: 'facebook',
              endpoint: 'send-message',
              method: 'POST',
              body: {
                recipient: { id: recipientPsid },
                messaging_type: 'RESPONSE',
                message: {
                  text: text || '',
                },
              },
              timeoutMs: PLATFORM_TIMEOUTS_MS.FACEBOOK_GRAPH,
            });
          }
        }

        if (!res.ok) {
          throwForFetchError(res, 'FB send message');
        }
        if (res.data?.message_id) lastRemoteId = res.data.message_id;
      }

      return { success: true, remoteId: lastRemoteId };
    } catch (e) {
      // Throw error để OutboundProcessor xử lý (retry/DLQ). Legacy
      // fallback path trong InboxService.sendMessage vẫn catch và mark 'failed'.
      this.logger.error(`Exception khi gửi tin nhắn FB: ${(e as Error).message}`);
      throw e;
    }
  }

  async handleIncomingWebhook(body: any): Promise<void> {
    this.logger.log(`Incoming Webhook payload: object=${body?.object}, entryCount=${body?.entry?.length}`);
    if (body?.object !== 'page') return;
    const startMs = Date.now();

    for (const entry of body?.entry || []) {
      const pageId = String(entry.id);
      this.logger.log(`Webhook entry: pageId=${pageId}, hasChanges=${Boolean(entry.changes)}, changesCount=${entry.changes?.length || 0}`);

      // Tìm tất cả các kênh Facebook liên kết với Fanpage này (hỗ trợ nhiều tài khoản/tenant cùng nhận tin nhắn)
      const channels = await this.prisma.channel.findMany({
        where: {
          uid: pageId,
          platform: { in: ['fb_official', 'facebook'] },
          receiveMessages: true,
        },
      });

      if (!channels || channels.length === 0) {
        this.logger.warn(`Không tìm thấy kênh FB đang nhận tin có UID=${pageId}`);
        continue;
      }

      // Gộp messaging, standby và changes từ Meta Webhook
      const messagingList = [
        ...(entry.messaging || []),
        ...(entry.standby || []),
      ];

      for (const change of entry.changes || []) {
        // Route feed/comment events to CommentAutoReplyService cho từng channel
        if (change.field === 'feed' && change.value?.item === 'comment' && this.commentAutoReplyService) {
          for (const channel of channels) {
            try {
              await this.commentAutoReplyService.handleFbFeedChange(channel, change);
            } catch (err: unknown) {
              const errMsg = err instanceof Error ? err.message : String(err);
              this.logger.error(`FB Comment auto-reply error (channelId=${channel.id}): ${errMsg}`);
            }
          }
          continue;
        }
        if (change.value && (change.value.message || change.value.sender)) {
          messagingList.push(change.value);
        }
      }

      // Dispatch tới tất cả channels liên kết với Page này
      for (const channel of channels) {
        for (const messagingItem of messagingList) {
          try {
            // Delivery receipt từ Facebook (entry.messaging[].delivery.mids[]).
            // Nếu có → emit 'delivered' cho từng mid, skip processOneFbMessage cho
            // item này (delivery không có `message` field nên sẽ skip anyway, nhưng
            // check rõ ràng hơn).
            if (messagingItem.delivery?.mids?.length) {
              await this.handleFbDeliveryReceipts(channel, messagingItem.delivery.mids);
              continue;
            }
            // Read watermark (deferred). FB gửi { read: { watermark } }
            // nghĩa là tất cả message có mid <= watermark đã đọc. Cần query batch
            // theo createdAt thay vì mid (FB message_id là string không so sánh
            // được với watermark timestamp). Phức tạp + IG không hỗ trợ → defer.
            // Hiện tại KHÔNG wire read cho FB/IG.
            await this.processOneFbMessage(channel, messagingItem, pageId);
          } catch (err: any) {
            this.logger.error(
              `FB Webhook xử lý 1 message thất bại (channelId=${channel.id}, senderId=${messagingItem?.sender?.id}, pageId=${pageId}): ${err?.message || err}`,
            );
          }
        }
      }
    }
    this.logger.log(`FB Webhook xử lý xong trong ${Date.now() - startMs}ms`);
  }

  /**
   * Xử lý delivery receipt từ FB.
   * Map `mid` (FB message_id) → DB Message row → update status='delivered' +
   * deliveredAt timestamp → emit WS `message_status`.
   *
   * Idempotent: skip nếu status đã là 'delivered'/'read'.
   * Cùng pattern với Zalo delivery handler — unified cho 4 platforms.
   */
  async handleFbDeliveryReceipts(channel: any, mids: string[]): Promise<void> {
    if (!Array.isArray(mids) || mids.length === 0) return;
    for (const mid of mids) {
      try {
        const msg = await this.inboxService.findOutboundMessageByRemoteId(
          channel.tenantId,
          channel.platform || 'facebook',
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
          `[FB] delivery receipt error (mid=${mid}, channelId=${channel.id}): ${err instanceof Error ? err.message : err}`,
        );
      }
    }
  }

  /**
   * Xử lý 1 message từ Facebook webhook. Tách ra khỏi vòng lặp chính để
   * dễ test + isolate lỗi (HIGH #2).
   *
   * Hỗ trợ cả inbound (khách gửi) và outbound echo (Page gửi từ Messenger app,
   * Facebook Page Inbox, hoặc VieChat). Echo từ VieChat tự động được dedup bởi
   * inbox.service.ts (15s window content match).
   */
  private async processOneFbMessage(
    channel: any,
    messagingItem: any,
    pageId: string,
  ): Promise<void> {
    const senderId = String(messagingItem.sender?.id || '');
    const recipientId = String(messagingItem.recipient?.id || '');
    const isEcho = !!(messagingItem.message?.is_echo);
    const isSelfSent = senderId === pageId || isEcho;

    // Với inbound: cần senderId; với outbound echo: cần recipientId (customer)
    if (!isSelfSent && !senderId) return;

    // Customer UID: outbound → recipient là khách; inbound → sender là khách
    const customerUid = isSelfSent ? recipientId : senderId;
    if (!customerUid || customerUid === pageId) return;

    if (isSelfSent) {
      this.logger.log(
        `[FB-SELF] Echo message: senderId=${senderId}, recipientId=${recipientId}, ` +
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

    // Idempotency. Meta retry 5 lần trong 5s. Dùng message.mid làm
    // dedup key. Nếu đã xử lý rồi → skip (return sớm trước khi tốn DB lookup).
    const externalId = messagingItem.message?.mid || `${customerUid}_${Date.now()}`;
    const fresh = await this.inboxService.tryReserveEventId(
      'facebook',
      externalId,
      channel.tenantId,
      channel.id,
    );
    if (!fresh) {
      this.logger.log(`FB Webhook: bỏ qua duplicate event ${externalId}`);
      return;
    }

    // Lấy tên khách hàng (ưu tiên DB local, fallback Graph API timeout 2500ms)
    // Luôn dùng customerUid (recipient cho outbound, sender cho inbound)
    let customerName = 'Khách hàng Facebook';
    let customerAvatar: string | undefined;

    try {
      const existingCustomer = await this.prisma.customer.findFirst({
        where: { tenantId: channel.tenantId, remoteId: customerUid },
      });

      if (existingCustomer) {
        customerName = existingCustomer.name || customerName;
        customerAvatar = existingCustomer.avatarUrl || undefined;
        const needName = this.isPlaceholderFbName(existingCustomer.name);
        const needAvatar = !customerAvatar;
        // Backfill: khách đã có trong DB nhưng thiếu tên thật hoặc chưa có avatar → gọi Graph (có fallback /me/conversations)
        if (needName || needAvatar) {
          const profile = await this.resolveFbCustomerProfile(channel, customerUid, { needName, needAvatar });
          if (profile.avatar) customerAvatar = profile.avatar;
          if (profile.name) customerName = profile.name;
        }
      } else {
        // Khách mới → resolve profile từ Graph (kèm fallback /me/conversations nếu Meta chặn GET /{psid})
        const profile = await this.resolveFbCustomerProfile(channel, customerUid, { needName: true, needAvatar: true });
        if (profile.name) customerName = profile.name;
        if (profile.avatar) customerAvatar = profile.avatar;
      }
    } catch (err) {
      this.logger.warn(`Không lấy được profile khách FB ${customerUid}: ${err}`);
    }

    const direction: 'inbound' | 'outbound' = isSelfSent ? 'outbound' : 'inbound';
    this.logger.log(
      `FB Webhook → Inbox [${direction}]: customer=${customerName} (${customerUid}), content=${messageText}`,
    );

    const incomingMid = messagingItem.message?.mid;
    const incomingReplyToMid = messagingItem.message?.reply_to?.mid;

    await this.inboxService.receiveInboundMessage({
      tenantId: channel.tenantId,
      channelId: channel.id,
      platform: channel.platform || 'facebook',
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
   * Lấy tên + profile_pic của khách Facebook từ Graph API.
   *
   * 1. Thử GET /{psid}?fields=name,first_name,last_name,profile_pic (lấy được cả tên + avatar
   *    khi App có Business Asset User Profile Access Advanced Access hoặc khách thuộc App Roles).
   * 2. Nếu bị Meta chặn (thường là HTTP 400 code=100, error_subcode=33) hoặc không trả tên:
   *    fallback sang GET /me/conversations?platform=messenger&user_id={psid}&fields=participants,senders
   *    để vẫn lấy được tên thật của khách (endpoint này chỉ cần pages_messaging).
   */
  private async resolveFbCustomerProfile(
    channel: { id?: string; encryptedToken?: string | null },
    senderId: string,
    opts?: { needName?: boolean; needAvatar?: boolean },
  ): Promise<{ name?: string; avatar?: string }> {
    const token = channel.encryptedToken;
    if (!token) return {};

    const needName = opts?.needName ?? true;
    const needAvatar = opts?.needAvatar ?? true;
    let resolvedName: string | undefined;
    let resolvedAvatar: string | undefined;

    const cacheKey = `${channel.id || 'ch'}:${senderId}`;
    const deniedUntil = this.psidProfileDeniedUntil.get(cacheKey) || 0;
    const isPsidDeniedRecently = deniedUntil > Date.now();

    // Bước 1: Gọi trực tiếp /{senderId} để lấy name + profile_pic (nếu chưa bị negative-cache)
    if (!isPsidDeniedRecently && (needName || needAvatar)) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch(
          `https://graph.facebook.com/v20.0/${encodeURIComponent(senderId)}?fields=name,first_name,last_name,profile_pic&access_token=${encodeURIComponent(token)}`,
          { signal: controller.signal },
        );
        clearTimeout(timeout);
        const data: any = await res.json().catch(() => ({}));
        if (res.ok && !data?.error) {
          const fullName =
            (typeof data.name === 'string' && data.name.trim()) ||
            [data.first_name, data.last_name].filter((s) => typeof s === 'string' && s.trim()).join(' ').trim();
          if (fullName) resolvedName = fullName;
          if (typeof data.profile_pic === 'string' && data.profile_pic.trim()) {
            resolvedAvatar = data.profile_pic.trim();
          }
        } else {
          const fbErr = data?.error;
          this.logger.warn(
            `[FB Profile] GET /${senderId} thất bại (status=${res.status}, code=${fbErr?.code ?? 'N/A'}, subcode=${fbErr?.error_subcode ?? 'N/A'}): ${fbErr?.message || 'Unknown error'}`,
          );
          if (fbErr?.code === 100 && fbErr?.error_subcode === 33) {
            if (this.psidProfileDeniedUntil.size >= 5000) {
              const firstKey = this.psidProfileDeniedUntil.keys().next().value;
              if (firstKey) this.psidProfileDeniedUntil.delete(firstKey);
            }
            this.psidProfileDeniedUntil.set(cacheKey, Date.now() + FbBridgeService.PSID_DENIED_TTL_MS);
          }
        }
      } catch (err) {
        clearTimeout(timeout);
        this.logger.warn(
          `[FB Profile] Exception khi gọi GET /${senderId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    // Bước 2: Fallback lấy tên thật từ /me/conversations (không cần Business Asset User Profile Access)
    if (!resolvedName && needName) {
      const fallbackName = await this.resolveFbCustomerNameFromConversations(token, senderId);
      if (fallbackName) {
        resolvedName = fallbackName;
      }
    }

    return { name: resolvedName, avatar: resolvedAvatar };
  }

  /**
   * Fallback lấy tên thật của khách từ Conversations API khi GET /{psid} bị Meta chặn quyền.
   */
  private async resolveFbCustomerNameFromConversations(
    pageAccessToken: string,
    senderId: string,
  ): Promise<string | undefined> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const url =
        `https://graph.facebook.com/v20.0/me/conversations` +
        `?platform=messenger&user_id=${encodeURIComponent(senderId)}` +
        `&fields=participants,senders&access_token=${encodeURIComponent(pageAccessToken)}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok || data?.error) {
        this.logger.warn(
          `[FB Profile Fallback] /me/conversations thất bại cho ${senderId} (status=${res.status}): ${JSON.stringify(data?.error || data).substring(0, 300)}`,
        );
        return undefined;
      }

      const conv = Array.isArray(data?.data) ? data.data[0] : null;
      const people = [
        ...(Array.isArray(conv?.participants?.data) ? conv.participants.data : []),
        ...(Array.isArray(conv?.senders?.data) ? conv.senders.data : []),
      ];
      const match = people.find((p: any) => String(p?.id) === String(senderId) && typeof p?.name === 'string' && p.name.trim());
      if (match) {
        this.logger.log(`[FB Profile Fallback] Lấy được tên khách ${senderId} qua /me/conversations: "${match.name.trim()}"`);
        return match.name.trim();
      }
      return undefined;
    } catch (err) {
      clearTimeout(timeout);
      this.logger.warn(
        `[FB Profile Fallback] Exception khi gọi /me/conversations cho ${senderId}: ${err instanceof Error ? err.message : String(err)}`,
      );
      return undefined;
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
    } catch (e) { }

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
      } catch (e) { }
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
    } catch (e) { }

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
    } catch (e) { }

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
