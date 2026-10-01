import { Injectable, Logger, Inject, forwardRef, Optional } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import { Zalo, ThreadType } from 'zca-js';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { WEBHOOK_INGEST_QUEUE, WEBHOOK_JOB } from '../../../infra/queue/queue.constants';

/**
 * Helper kiểm tra một URL có phải là file hình ảnh hoặc Zalo CDN ảnh hay không
 */
export function isImageUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;

  const cleanUrl = trimmed.split('?')[0].split('#')[0].toLowerCase();
  if (/\.(jpg|jpeg|png|gif|webp|bmp|heic|heif|svg)$/i.test(cleanUrl)) {
    return true;
  }

  // Nhận diện URL ảnh từ Zalo CDN (zpc.zdn.vn, photo.*.zdn.vn, avatar.*.zdn.vn, v.v.)
  if (
    /zpc\.zdn\.vn/i.test(trimmed) ||
    /photo.*\.zdn\.vn/i.test(trimmed) ||
    /avatar.*\.zdn\.vn/i.test(trimmed)
  ) {
    return true;
  }

  return false;
}

/**
 * Engine của Zalo listener: WebSocket connection (zca-js), echo-detection, parse
 * message-type (sticker/contact/file/location), avatar + group metadata backfill.
 * Di dời nguyên văn từ ChannelListenerService (Stage B) — logic không đổi.
 */
@Injectable()
export class ZaloListenerService {
  private readonly logger = new Logger(ZaloListenerService.name);
  /** Lưu active Zalo API instance để tái sử dụng (tránh tạo login session mới) */
  private activeZaloApis = new Map<string, any>();
  /**
   * Set lưu msgId do VieChat gửi qua Zalo bridge (TTL 60s).
   * Dùng để phân biệt echo VieChat vs tin user gửi từ app Zalo khi isSelf=true.
   */
  private sentZaloMsgIds = new Set<string>();

  /**
   * Map lưu các (channelId|threadId|content) → sentAt (ms) cho các tin VieChat vừa gửi
   * qua Zalo bridge. Dùng để skip echo khi zca-js bắn event `message` với cùng content
   * trong vòng ECHO_WINDOW_MS.
   *
   * Lý do thay vì dùng msgId:
   *   - msgId từ zca-js không ổn định qua các version (data.msgId vs data.cliMsgId).
   *   - Có trường hợp msgId bị set nhầm → match false positive khi user thật gửi tin
   *     từ app Zalo có cùng msgId → toàn bộ inbound bị skip hoặc bị gắn nhãn outbound sai.
   *   - Content + thread + 3s window là heuristic đủ tốt: user thật không thể gõ đúng
   *     cùng nội dung trong vòng 3 giây sau khi VieChat gửi.
   */
  private recentViechatSentContent = new Map<string, number>();
  /** Map lưu (channelId|cleanThread) → sentAt (ms) khi VieChat vừa gửi media/ảnh để chặn echo media */
  private recentViechatSentMedia = new Map<string, number>();
  private static readonly ECHO_WINDOW_MS = 15_000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    private readonly mediaSign: MediaSignService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    /**
     * Emit message_status event khi nhận
     * delivered/read receipt từ zca-js. forwardRef tránh circular dep giữa
     * ChannelModule ↔ InboxModule (InboxModule import ChannelModule qua forwardRef).
     */
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
    /**
     * Webhook-ingest queue. Listener enqueue thay vì gọi
     * trực tiếp inboxService.receiveInboundMessage — restart-safe + retry/DLQ.
     * Optional để tương thích BULLMQ_ENABLED=false (caller fallback inline).
     */
    @Optional() @InjectQueue(WEBHOOK_INGEST_QUEUE) private readonly webhookQueue?: Queue,
  ) { }

  /**
   * Check cờ BULLMQ_ENABLED. Khi false → caller dùng
   * legacy inline path (trực tiếp receiveInboundMessage — risk mất message khi restart).
   */
  private get bullmqEnabled(): boolean {
    return this.configService.get<string>('BULLMQ_ENABLED', 'true') === 'true' && !!this.webhookQueue;
  }

  /**
   * Đăng ký msgId của tin VieChat vừa gửi qua Zalo để tránh lưu echo.
   * Bridge gọi method này sau khi api.sendMessage() thành công.
   *
   * @deprecated Dùng {@link markViechatSent} thay thế — match theo content trong 3s
   * window đáng tin cậy hơn match msgId (msgId zca-js không stable qua các version,
   * có trường hợp match nhầm gây false positive khi user thật gửi cùng msgId).
   */
  registerSentZaloMsg(msgId: string | number): void {
    const id = String(msgId);
    this.sentZaloMsgIds.add(id);
    // Tự xóa sau 60s để tránh memory leak
    setTimeout(() => this.sentZaloMsgIds.delete(id), 60_000);
  }

  /**
   * Kiểm tra msgId có phải do VieChat gửi không (để bỏ qua echo).
   *
   * @deprecated Dùng {@link isViechatEchoByContent} thay thế.
   */
  isViechatSentZaloMsg(msgId: string | number): boolean {
    const id = String(msgId);
    if (this.sentZaloMsgIds.has(id)) {
      this.sentZaloMsgIds.delete(id); // consume one-time
      return true;
    }
    return false;
  }

  /**
   * Đánh dấu một tin nhắn vừa được VieChat gửi qua Zalo bridge.
   * Bridge gọi ngay sau khi api.sendMessage() thành công.
   *
   * Echo detection dựa trên (channelId, threadId, content/mediaUrl) trong vòng ECHO_WINDOW_MS.
   */
  markViechatSent(channelId: string, threadId: string, content?: string, mediaUrl?: string): void {
    const cleanThread = String(threadId).replace(/^group_|^user_|^g_/, '');
    if (mediaUrl) {
      const mediaPendingKey = `${channelId}|${cleanThread}`;
      this.recentViechatSentMedia.set(mediaPendingKey, Date.now());
      setTimeout(
        () => this.recentViechatSentMedia.delete(mediaPendingKey),
        ZaloListenerService.ECHO_WINDOW_MS,
      );
    }
    const textKey = (content || '').trim();
    const mediaKey = mediaUrl ? (mediaUrl.split('/').pop()?.split('?')[0] || '') : '';
    const rawKeyText = textKey || mediaKey;
    if (!rawKeyText) return;
    const key = `${channelId}|${cleanThread}|${rawKeyText}`;
    this.recentViechatSentContent.set(key, Date.now());
    setTimeout(
      () => this.recentViechatSentContent.delete(key),
      ZaloListenerService.ECHO_WINDOW_MS,
    );
  }

  /**
   * Kiểm tra xem VieChat có vừa gửi một media attachment (ảnh/file) tới thread này không.
   * Do Zalo Server khi nhận ảnh sẽ đổi tên file sang Zalo CDN hash (vd: l3bbe43bba62f5.jpg),
   * filename sẽ không khớp với filename R2 ban đầu.
   */
  isViechatEchoForMedia(channelId: string, threadId: string | undefined): boolean {
    if (!threadId) return false;
    const cleanThread = String(threadId).replace(/^group_|^user_|^g_/, '');
    const mediaPendingKey = `${channelId}|${cleanThread}`;
    const sentAt = this.recentViechatSentMedia.get(mediaPendingKey);
    if (!sentAt) return false;
    if (Date.now() - sentAt > ZaloListenerService.ECHO_WINDOW_MS) {
      this.recentViechatSentMedia.delete(mediaPendingKey);
      return false;
    }
    // Match — KHÔNG xóa key (giữ cho tới khi setTimeout cleanup)
    return true;
  }

  /**
   * Kiểm tra một message event từ zca-js có phải echo của tin VieChat vừa gửi không.
   * Trả về true nếu match → caller nên skip (return sớm khỏi listener handler).
   */
  isViechatEchoByContent(
    channelId: string,
    threadId: string | undefined,
    content?: string,
    mediaUrl?: string,
  ): boolean {
    if (!threadId) return false;
    const textKey = (content || '').trim();
    const mediaKey = mediaUrl ? (mediaUrl.split('/').pop()?.split('?')[0] || '') : '';
    const rawKeyText = textKey || mediaKey;
    if (!rawKeyText) return false;
    const cleanThread = String(threadId).replace(/^group_|^user_|^g_/, '');
    const key = `${channelId}|${cleanThread}|${rawKeyText}`;
    const sentAt = this.recentViechatSentContent.get(key);
    if (!sentAt) return false;
    if (Date.now() - sentAt > ZaloListenerService.ECHO_WINDOW_MS) {
      // Đã quá window — xóa entry cũ và coi như không phải echo
      this.recentViechatSentContent.delete(key);
      return false;
    }
    // Match — KHÔNG xóa key (giữ cho tới khi setTimeout cleanup).
    // Zalo có thể gửi nhiều echo events cho cùng 1 tin (vd: tin có quote
    // sinh 2+ events) → nếu consume one-time, echo thứ 2 sẽ lọt qua
    // tạo nhân bản tin nhắn liên tục.
    return true;
  }

  /**
   * Lấy active Zalo API instance đang lắng nghe cho channel
   */
  getActiveZaloApi(channelId: string): any | null {
    return this.activeZaloApis.get(channelId) || null;
  }

  /** Dừng bộ lắng nghe Zalo và giải phóng WebSocket session */
  stopZaloListener(channelId: string): void {
    const api = this.activeZaloApis.get(channelId);
    if (api) {
      if (api.listener) {
        try {
          if (typeof api.listener.stop === 'function') {
            api.listener.stop();
          }
          if (typeof api.listener.removeAllListeners === 'function') {
            api.listener.removeAllListeners();
          }
        } catch (err) {
          this.logger.warn(`Lỗi khi dừng Zalo listener ${channelId}:`, err);
        }
      }
      if (typeof api.stopListener === 'function') {
        try {
          api.stopListener();
        } catch (err) {
          this.logger.warn(`Lỗi khi gọi api.stopListener ${channelId}:`, err);
        }
      }
    }
    this.activeZaloApis.delete(channelId);
    this.logger.log(`[Zalo Listener] Đã dừng và giải phóng listener cho channel ${channelId}`);
  }

  // ───────────────────────── Backfill ─────────────────────────

  /**
   * Backfill avatar Zalo qua getUserInfo trên active listener api.
   * Chạy ngầm sau khi listener đã login xong.
   */
  async backfillAvatars(): Promise<void> {
    const customers = await this.prisma.customer.findMany({
      where: { platform: 'zalo', avatarUrl: null, remoteId: { not: null } },
      take: 100,
    });
    if (!customers.length) return;

    let updated = 0;
    for (const c of customers) {
      if (!c.remoteId || !c.channelId) continue;
      const api = this.activeZaloApis.get(c.channelId);
      if (!api || typeof api.getUserInfo !== 'function') continue;
      try {
        const infoRes: any = await Promise.race([
          api.getUserInfo(c.remoteId),
          new Promise((r) => setTimeout(() => r(null), 3000)),
        ]);
        // getUserInfo trả { changed_profiles: {[uid]: User}, unchanged_profiles: {...} }, avatar = User.avatar
        const profile =
          infoRes?.changed_profiles?.[c.remoteId] ||
          infoRes?.unchanged_profiles?.[c.remoteId] ||
          null;
        const avatar = profile?.avatar || null;
        if (avatar) {
          await this.prisma.customer.update({ where: { id: c.id }, data: { avatarUrl: avatar } });
          updated++;
        }
      } catch {
        // bỏ qua từng customer lỗi
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    this.logger.log(`Zalo avatar backfill: ${updated}/${customers.length} khách được cập nhật.`);
  }

  /**
   * Backfill conversation metadata (title + avatar) cho các nhóm Zalo đang có title placeholder
   * (vd: "Nhóm Zalo 5535512210567708717" do bug cũ). Chạy 1 lần sau khi các listener login xong.
   * Skip nếu channel chưa có active API.
   */
  async backfillGroupMetadata(): Promise<void> {
    try {
      // Tìm tất cả conv nhóm Zalo có title dạng placeholder
      const conversations = await this.prisma.conversation.findMany({
        where: {
          platform: 'zalo',
          isGroup: true,
          isDeleted: false,
          title: { startsWith: 'Nhóm Zalo ' },
        },
        take: 100,
      });
      if (!conversations.length) {
        this.logger.log('[Zalo-GROUP-BACKFILL] Không có nhóm nào cần backfill.');
        return;
      }

      let updated = 0;
      let failed = 0;
      for (const conv of conversations) {
        // remoteId format: "group_<groupId>"
        const m = conv.remoteId.match(/^group_(.+)$/);
        if (!m) continue;
        const groupId = m[1];
        const api = this.activeZaloApis.get(conv.channelId);
        if (!api || typeof api.getGroupInfo !== 'function') {
          failed++;
          continue;
        }
        try {
          const infoRes: any = await Promise.race([
            api.getGroupInfo(groupId),
            new Promise((r) => setTimeout(() => r(null), 5000)),
          ]);
          // zca-js getGroupInfo có thể trả nhiều format khác nhau giữa các version:
          // - { gridInfoMap: {[groupId]: {...}} }
          // - { [groupId]: {...} }
          // - { groups: {[groupId]: {...}} }
          // - { data: {[groupId]: {...}} }
          // Thử tất cả để tăng tỉ lệ parse thành công.
          const groupData =
            infoRes?.gridInfoMap?.[groupId] ||
            infoRes?.[groupId] ||
            infoRes?.groups?.[groupId] ||
            infoRes?.data?.[groupId] ||
            (infoRes && typeof infoRes === 'object' && groupId in infoRes ? infoRes[groupId] : null) ||
            null;
          const fetchedName = groupData?.name || groupData?.groupName || groupData?.title;
          const fetchedAvatar = groupData?.fullAvt || groupData?.avt;
          if (fetchedName) {
            await this.prisma.conversation.update({
              where: { id: conv.id },
              data: {
                title: fetchedName,
                ...(fetchedAvatar ? { avatarUrl: fetchedAvatar } : {}),
              },
            });
            updated++;
            this.logger.log(`[Zalo-GROUP-BACKFILL] ✓ ${groupId}: "${fetchedName}"`);
          } else {
            failed++;
            this.logger.warn(`[Zalo-GROUP-BACKFILL] ✗ ${groupId}: getGroupInfo trả về null/không có name`);
          }
        } catch (e: any) {
          failed++;
          this.logger.warn(`[Zalo-GROUP-BACKFILL] ✗ ${groupId} lỗi: ${e?.message || e}`);
        }
        await new Promise((r) => setTimeout(r, 300)); // tránh rate limit
      }
      this.logger.log(`[Zalo-GROUP-BACKFILL] Hoàn tất: ${updated} cập nhật, ${failed} thất bại / ${conversations.length} tổng`);
    } catch (err: any) {
      this.logger.warn(`[Zalo-GROUP-BACKFILL] Lỗi tổng: ${err?.message || err}`);
    }
  }

  /**
   * Xử lý `delivered_messages` event
   * từ zca-js. Public để test trực tiếp (mocks listener registration phức tạp).
   *
   * Idempotent: skip nếu status đã là 'delivered' hoặc 'read' (tránh re-write timestamp
   * + emit duplicate event khi zca-js WS reconnect/resync).
   *
   * Map ngược `data.msgId` → DB Message via `inboxService.findOutboundMessageByRemoteId`.
   * Bỏ qua `seenUids` trong payload (chỉ 'delivered' — 'read' được emit từ `seen_messages`).
   */
  async handleZaloDeliveredReceipts(channel: any, messages: any[]): Promise<void> {
    if (!Array.isArray(messages)) return;
    for (const m of messages) {
      try {
        const msgId = String(m?.data?.msgId || '');
        if (!msgId) continue;
        const msg = await this.inboxService.findOutboundMessageByRemoteId(
          channel.tenantId,
          'zalo',
          msgId,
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
      } catch (receiptErr) {
        this.logger.warn(
          `[Zalo Listener] delivered_messages receipt error: ${receiptErr instanceof Error ? receiptErr.message : receiptErr}`,
        );
      }
    }
  }

  /**
   * Xử lý `seen_messages` event
   * từ zca-js. Public để test trực tiếp.
   *
   * Idempotent: skip nếu status đã là 'read'.
   * Set deliveredAt = now() nếu trước đó chỉ ở 'sent' (chưa có delivered event riêng)
   * để timestamp không null khi UI render.
   */
  async handleZaloSeenReceipts(channel: any, messages: any[]): Promise<void> {
    if (!Array.isArray(messages)) return;
    for (const m of messages) {
      try {
        const msgId = String(m?.data?.msgId || '');
        if (!msgId) continue;
        const msg = await this.inboxService.findOutboundMessageByRemoteId(
          channel.tenantId,
          'zalo',
          msgId,
        );
        if (!msg) continue;
        if (msg.status === 'read') continue;
        const now = new Date();
        await this.prisma.message.update({
          where: { id: msg.id },
          data: {
            status: 'read',
            readAt: now,
            // Nếu trước đó status='sent' (chưa delivered event) thì deliveredAt=null.
            // Set deliveredAt=readAt để query "đã delivered" không bỏ sót.
            deliveredAt: now,
          },
        });
        this.inboxGateway.emitMessageStatus(channel.tenantId, {
          messageId: msg.id,
          conversationId: msg.conversationId,
          status: 'read',
        });
      } catch (receiptErr) {
        this.logger.warn(
          `[Zalo Listener] seen_messages receipt error: ${receiptErr instanceof Error ? receiptErr.message : receiptErr}`,
        );
      }
    }
  }

  /**
   * Lắng nghe tin nhắn từ Zalo Channel
   */
  async listenZaloChannel(channel: any) {
    try {
      if (!channel.encryptedCookie) return;
      const creds = JSON.parse(channel.encryptedCookie);
      if (!creds || !creds.cookie) return;

      // Bật selfListen: true để zca-js không loại bỏ sự kiện WebSocket khi tin nhắn do account tự gửi từ app Zalo
      const zalo = new Zalo({ selfListen: true } as any);
      const api: any = await zalo.login({
        cookie: creds.cookie,
        imei: creds.imei,
        userAgent: creds.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
      });

      if (api && api.listener) {
        // Lưu active Zalo API instance để tái sử dụng cho sendMessage/validateSession
        this.activeZaloApis.set(channel.id, api);

        api.listener.on('message', async (msg: any) => {
          try {
            // Kiểm tra channel còn tồn tại và còn kết nối trong DB không (tránh listener zombie sau khi xóa kênh/ngắt kết nối)
            const activeChannel = await this.prisma.channel.findFirst({
              where: { id: channel.id, isConnected: true },
              select: { id: true, receiveMessages: true, receiveGroupMessages: true },
            });
            if (!activeChannel || !activeChannel.receiveMessages) {
              return;
            }

            const data = msg.data || {};
            const incomingMsgId = String(data.msgId || '');
            const incomingCliMsgId = String(data.cliMsgId || '');
            const isSelf = !!msg.isSelf;

            const textContent = typeof data.content === 'string'
              ? data.content
              : (data.content?.title || data.content?.description || data.content?.fileName || data.content?.href || '');
            const mediaUrlContent = data.content?.href || data.content?.url || data.href || undefined;

            if (isSelf) {
              // Kiểm tra echo của tin VieChat đã gửi — 2 lớp:
              //   1. Content-based (chính): match (channelId, threadId, content) trong 3s gần nhất.
              //      Tin user gõ từ app Zalo gần như không thể trùng content trong 3s.
              //   2. MsgId-based (fallback cho tin media-only không có content text):
              //      check cả data.msgId và data.cliMsgId để bắt mọi trường hợp.
              this.logger.log(`[Zalo-SELF] Echo check: msgId="${incomingMsgId}", cliMsgId="${incomingCliMsgId}", hasContent=${!!textContent}, registeredIds=[${[...this.sentZaloMsgIds].join(',')}]`);
              const isEchoByContent = this.isViechatEchoByContent(
                channel.id,
                String(msg.threadId || ''),
                textContent,
                mediaUrlContent,
              );
              const isEchoByMedia = !isEchoByContent && (Boolean(mediaUrlContent) || isImageUrl(textContent)) && this.isViechatEchoForMedia(
                channel.id,
                String(msg.threadId || ''),
              );
              const isEchoByMsgId = !isEchoByContent && !isEchoByMedia && (
                (incomingMsgId && this.isViechatSentZaloMsg(incomingMsgId)) ||
                (incomingCliMsgId && this.isViechatSentZaloMsg(incomingCliMsgId))
              );
              if (isEchoByContent || isEchoByMedia || isEchoByMsgId) {
                // Echo từ VieChat → đã lưu DB rồi (bởi sendMessage flow), bỏ qua
                this.logger.log(
                  `[Zalo-SELF-ECHO] Bỏ qua echo từ VieChat ` +
                  `(matched by ${isEchoByContent ? 'content' : isEchoByMedia ? 'media' : 'msgId'}, msgId=${incomingMsgId || incomingCliMsgId}, threadId=${msg.threadId})`,
                );
                return;
              }
              // Không phải echo VieChat → user gửi từ Zalo app → capture như outbound
              this.logger.log(`[Zalo-SELF] ✗ Tin do account tự gửi từ Zalo app (msgId=${incomingMsgId}, cliMsgId=${incomingCliMsgId}, threadId=${msg.threadId}), lưu outbound...`);
            } else {
              // Cho nhóm Zalo: zca-js có thể KHÔNG set isSelf=true cho echo group message.
              // Cần kiểm tra echo bổ sung bằng content-based matching để tránh nhân đôi tin nhắn.
              if (this.isViechatEchoByContent(
                channel.id,
                String(msg.threadId || ''),
                textContent,
                mediaUrlContent,
              )) {
                this.logger.log(
                  `[Zalo-GROUP-ECHO] Bỏ qua echo group (isSelf=false nhưng match content/media) — ` +
                  `msgId=${incomingMsgId}, threadId=${msg.threadId}, content="${String(textContent).substring(0, 50)}"`,
                );
                return;
              }
              if ((Boolean(mediaUrlContent) || isImageUrl(textContent)) && this.isViechatEchoForMedia(
                channel.id,
                String(msg.threadId || ''),
              )) {
                this.logger.log(
                  `[Zalo-GROUP-ECHO] Bỏ qua echo group media (isSelf=false nhưng match media sent) — ` +
                  `msgId=${incomingMsgId}, threadId=${msg.threadId}`,
                );
                return;
              }
              // Fallback: kiểm tra bằng msgId cho tin media-only trong group
              if (!textContent && (
                (incomingMsgId && this.isViechatSentZaloMsg(incomingMsgId)) ||
                (incomingCliMsgId && this.isViechatSentZaloMsg(incomingCliMsgId))
              )) {
                this.logger.log(
                  `[Zalo-GROUP-ECHO] Bỏ qua echo group (matched by msgId) — ` +
                  `msgId=${incomingMsgId || incomingCliMsgId}, threadId=${msg.threadId}`,
                );
                return;
              }
            }

            const rawSenderUid = String(data.uidFrom || 'zalo_user');
            // Nếu isSelf: remoteCustomerUid của cuộc hội thoại là threadId/idTo (ID khách). data.uidFrom là UID của chính account.
            const remoteCustomerUid = isSelf ? String(msg.threadId || data.idTo || rawSenderUid) : rawSenderUid;
            // Tên: ưu tiên dName trong payload, fallback qua getUserInfo, cuối cùng dùng UID để phân biệt khách lạ.
            let senderName = (data.dName && String(data.dName).trim()) ? String(data.dName).trim() : '';

            // Phân biệt chat nhóm và chat riêng 1-on-1
            // CHỉ dựa vào các flag explicit từ zca-js (msg.type / msg.isGroup / msg.threadType).
            // KHÔNG dựa vào `msg.threadId !== rawSenderUid` vì:
            //   - Với 1-1 chat, threadId thường là UID của recipient (account owner), KHÁC với sender UID → check này luôn TRUE
            //   - → false positive: mọi tin 1-1 đều bị coi là group → conversation tạo sai, getGroupInfo fail
            const isGroup = !!(
              msg.type === 1 ||
              msg.type === ThreadType.Group ||
              msg.isGroup === true ||
              msg.threadType === ThreadType.Group ||
              msg.threadType === 1
            );

            const groupId = isGroup ? String(msg.threadId || data.idTo) : undefined;

            // Tên nhóm Zalo thật: gọi getGroupInfo thay vì dùng data.dName (= tên người gửi)
            let groupTitle: string | undefined = undefined;
            let groupAvatar: string | undefined = undefined;
            if (isGroup && groupId) {
              try {
                // 1. Lấy existing conv TRƯỚC để biết có cần fetch không + tránh ghi đè valid title bằng fallback
                const existingConv = await this.prisma.conversation.findFirst({
                  where: { tenantId: channel.tenantId, channelId: channel.id, remoteId: `group_${groupId}` },
                  select: { title: true, avatarUrl: true },
                });
                // hasValidTitle: title thật (không phải placeholder fallback)
                const hasValidTitle = !!(existingConv?.title && !existingConv.title.startsWith('Nhóm Zalo '));
                const hasValidAvatar = !!existingConv?.avatarUrl;

                // 2. Chỉ fetch khi THIẾU title thật HOẶC thiếu avatar (giảm API call)
                if (!hasValidTitle || !hasValidAvatar) {
                  const infoRes: any = await Promise.race([
                    api.getGroupInfo(groupId),
                    new Promise((r) => setTimeout(() => r(null), 5000)),
                  ]);

                  // zca-js getGroupInfo có thể trả nhiều format khác nhau giữa các version:
                  // - { gridInfoMap: {[groupId]: {...}} }
                  // - { [groupId]: {...} }
                  // - { groups: {[groupId]: {...}} }
                  // - { data: {[groupId]: {...}} }
                  // Thử tất cả để tăng tỉ lệ parse thành công.
                  const groupData =
                    infoRes?.gridInfoMap?.[groupId] ||
                    infoRes?.[groupId] ||
                    infoRes?.groups?.[groupId] ||
                    infoRes?.data?.[groupId] ||
                    (infoRes && typeof infoRes === 'object' && groupId in infoRes ? infoRes[groupId] : null) ||
                    null;

                  if (!hasValidTitle) {
                    const fetchedName =
                      groupData?.name || groupData?.groupName || groupData?.title || null;
                    if (fetchedName) groupTitle = fetchedName;
                  }
                  if (!hasValidAvatar) {
                    groupAvatar = groupData?.fullAvt || groupData?.avt || undefined;
                  }
                  this.logger.log(
                    `[Zalo-GROUP] getGroupInfo(${groupId}): ` +
                    `title=${groupTitle || '(giữ nguyên/placeholder)'}, ` +
                    `avatar=${groupAvatar ? 'có' : 'không'}, ` +
                    `rawResponse=${infoRes ? JSON.stringify(Object.keys(infoRes)) : 'null'}`,
                  );
                }
                // 3. Nếu đã có title thật trong DB → KHÔNG set groupTitle → inbox.service.ts giữ nguyên title cũ
                // 4. Nếu KHÔNG có title thật và fetch cũng fail → để undefined → inbox.service.ts dùng fallback 'Nhóm Chat ${groupId}' cho conv mới
              } catch (e: any) {
                this.logger.warn(`[Zalo-GROUP] getGroupInfo lỗi nhóm ${groupId}: ${e?.message || e}`);
                // KHÔNG set groupTitle để tránh ghi đè valid title trong DB (nhờ check `groupTitle ? { title } : {}` ở inbox.service.ts)
              }
            }

            let text = '';
            let mediaUrl: string | undefined = undefined;
            let contentType = 'text';
            let metadata: Record<string, any> | undefined = undefined;

            const msgType = String(data.msgType || msg.msgType || data.type || msg.type || '').toLowerCase();
            let rawContent: any = data.content;

            // Auto-parse JSON string nếu Zalo gửi payload dạng Stringified JSON (cho Stickers, Contacts, Files, Locations)
            if (typeof rawContent === 'string' && rawContent.trim().startsWith('{')) {
              try {
                rawContent = JSON.parse(rawContent);
              } catch {
                // Giữ nguyên string nếu không parse được JSON
              }
            }

            if (
              msgType.includes('sticker') ||
              (rawContent && typeof rawContent === 'object' && (rawContent.stickerId || rawContent.id || rawContent.cateId || rawContent.catId))
            ) {
              contentType = 'sticker';
              const stickerId = String(rawContent?.stickerId || rawContent?.id || data.stickerId || '');
              const cateId = String(rawContent?.cateId || rawContent?.catId || data.cateId || '');
              let uploadedR2StickerUrl: string | undefined = undefined;

              // 1. Dùng api.getStickersDetail với number ID để lấy CDN URL chính xác từ Zalo API
              let fetchedApiUrl: string | undefined = undefined;
              const numStickerId = Number(stickerId);
              if (!isNaN(numStickerId) && numStickerId > 0 && api && typeof api.getStickersDetail === 'function') {
                try {
                  const stickerDetails: any = await Promise.race([
                    api.getStickersDetail([numStickerId]),
                    new Promise((r) => setTimeout(() => r(null), 3000)),
                  ]);
                  const detail = Array.isArray(stickerDetails) ? stickerDetails[0] : stickerDetails;
                  fetchedApiUrl = detail?.stickerUrl || detail?.stickerWebpUrl || detail?.stickerSpriteUrl || detail?.url || detail?.uri || detail?.staticUrl;
                  if (fetchedApiUrl) {
                    this.logger.log(`[Zalo Sticker API] Lấy thành công URL sticker từ Zalo API (${numStickerId}): ${fetchedApiUrl}`);
                  }
                } catch (err: any) {
                  this.logger.warn(`Lỗi getStickersDetail(${numStickerId}): ${err?.message || err}`);
                }
              }

              // 2. Thu thập danh sách URL nguyên bản của Zalo để tải về R2
              const candidateUrls = [
                fetchedApiUrl,
                rawContent?.stickerUrl,
                rawContent?.stickerWebpUrl,
                rawContent?.stickerSpriteUrl,
                rawContent?.url,
                rawContent?.spriteUrl,
                rawContent?.href,
                rawContent?.staticUrl,
                data.stickerUrl,
                data.url,
                stickerId ? `https://stc-chat.zdn.vn/stickers/m/${stickerId}.png` : null,
                stickerId && cateId ? `https://stc-chat.zdn.vn/stickers/b/${cateId}/${stickerId}.png` : null,
                stickerId ? `https://stc-chat.zdn.vn/stickers/b/${stickerId}.png` : null,
              ].filter((u): u is string => !!u && typeof u === 'string' && u.startsWith('http'));

              // Thử tải buffer ảnh từ các URL Zalo và upload trực tiếp lên Cloudflare R2
              for (const targetUrl of candidateUrls) {
                try {
                  const imgRes = await fetch(targetUrl, {
                    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
                  });
                  if (imgRes.ok) {
                    const mime = imgRes.headers.get('content-type') || 'image/png';
                    if (mime.includes('image') || mime.includes('octet-stream')) {
                      const arrayBuf = await imgRes.arrayBuffer();
                      const fileBuffer = Buffer.from(arrayBuf);
                      if (fileBuffer.length > 50) {
                        // Date.now() chỉ là fallback khi ID thật sự missing.
                        // Cùng sticker gửi lại → cùng key → R2 dedup.
                        const r2Key = `zalo/stickers/${cateId || 'unknown'}_${stickerId || Date.now()}.png`;
                        const unsignedUrl = await this.r2Service.uploadFile(
                          r2Key,
                          fileBuffer,
                          mime.includes('image') ? mime : 'image/png',
                        );
                        uploadedR2StickerUrl = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
                        this.logger.log(`[Zalo Sticker R2 Success] Đã upload sticker Zalo lên Cloudflare R2: ${uploadedR2StickerUrl}`);
                        break;
                      }
                    }
                  }
                } catch (e: any) {
                  this.logger.warn(`Không thể tải sticker Zalo từ URL ${targetUrl}: ${e?.message || e}`);
                }
              }

              text = '[Sticker Zalo]';
              mediaUrl = uploadedR2StickerUrl || candidateUrls[0] || undefined;
              metadata = { stickerId, cateId, stickerUrl: mediaUrl };
            } else if (
              msgType.includes('photo') ||
              msgType.includes('image') ||
              msgType === '2' ||
              (rawContent && typeof rawContent === 'object' && (
                isImageUrl(rawContent?.href) ||
                isImageUrl(rawContent?.url) ||
                isImageUrl(rawContent?.thumb) ||
                isImageUrl(rawContent?.thumbUrl) ||
                isImageUrl(rawContent?.src)
              )) ||
              (typeof data.content === 'string' && isImageUrl(data.content))
            ) {
              contentType = 'image';
              const imgUrl = (typeof rawContent === 'object'
                ? (rawContent?.href || rawContent?.url || rawContent?.thumb || rawContent?.thumbUrl || rawContent?.src)
                : (typeof data.content === 'string' ? data.content : undefined));
              mediaUrl = imgUrl || undefined;

              // Text caption nếu có (loại bỏ placeholder [Hình ảnh], [File/Hình ảnh] hoặc text trùng với URL)
              const rawTitle = typeof rawContent === 'object' ? (rawContent?.title || rawContent?.description || '') : '';
              if (
                rawTitle &&
                rawTitle !== '[Hình ảnh]' &&
                rawTitle !== '[File/Hình ảnh]' &&
                !isImageUrl(rawTitle) &&
                rawTitle !== mediaUrl
              ) {
                text = rawTitle;
              } else {
                text = '';
              }

              metadata = {
                href: mediaUrl,
                thumb: (typeof rawContent === 'object' ? rawContent?.thumb : undefined) || mediaUrl,
              };
              this.logger.log(`[Zalo Photo] Detected image message: mediaUrl="${mediaUrl}", caption="${text}"`);
            } else if (
              rawContent?.action === 'recommened.link' ||
              rawContent?.action === 'recommend.link' ||
              msgType.includes('link') ||
              msgType.includes('share.link') ||
              (rawContent && typeof rawContent === 'object' &&
                (rawContent.href || (rawContent.url && !rawContent.phone && !rawContent.qrCodeUrl && !rawContent.stickerId && !rawContent.fileSize)) &&
                rawContent.action !== 'recommened.user' &&
                rawContent.action !== 'recommend.user' &&
                !rawContent.phone &&
                !rawContent.phoneNum &&
                !isImageUrl(rawContent.href || rawContent.url)
              )
            ) {
              contentType = 'link';
              const title = rawContent?.title || '';
              const description = rawContent?.description || '';
              const href = rawContent?.href || rawContent?.url || rawContent?.link || '';
              const thumb = rawContent?.thumb || rawContent?.thumbUrl || rawContent?.src || rawContent?.mediaUrl || undefined;

              let fullText = '';
              if (title && description) {
                fullText = `${title}\n${description}`;
              } else if (title) {
                fullText = title;
              } else if (description) {
                fullText = description;
              } else {
                fullText = href;
              }

              if (href && !fullText.includes(href)) {
                fullText = fullText ? `${fullText}\n${href}` : href;
              }

              text = fullText;
              mediaUrl = thumb;
              metadata = {
                href,
                title,
                description,
                thumb,
              };
              this.logger.log(`[Zalo Link/Share] Detected link message: title="${title}", href="${href}", thumb="${thumb ? 'yes' : 'no'}"`);
            } else if (
              msgType.includes('share.contact') ||
              msgType.includes('chat.contact') ||
              (msgType.includes('contact') && !rawContent?.href) ||
              ((msgType === '6' || msgType.includes('recommend')) && (rawContent?.action === 'recommened.user' || rawContent?.action === 'recommend.user')) ||
              (rawContent && typeof rawContent === 'object' && (
                rawContent.action === 'recommened.user' ||
                rawContent.action === 'recommend.user' ||
                ((rawContent.phone || rawContent.phoneNum || rawContent.contactUid || rawContent.qrCodeUrl) && !rawContent.href)
              ))
            ) {
              contentType = 'contact';

              // Zalo gửi danh thiếp có cấu trúc:
              // {
              //   title: "Tên liên hệ",
              //   description: "{\"qrCodeUrl\":\"https://qr-talk.zdn.vn/...\",\"gUid\":\"...\"}",  ← JSON lồng JSON!
              //   thumb: "https://s120.avatar.talk.zdn.vn/...",
              //   params: "3653557723480232189",  ← contactUid
              //   action: "recommened.user"
              // }

              // Parse description (JSON lồng JSON) để lấy qrCodeUrl chính thức
              let descriptionData: any = {};
              if (rawContent?.description && typeof rawContent.description === 'string') {
                try {
                  descriptionData = JSON.parse(rawContent.description);
                } catch {
                  // description không phải JSON, bỏ qua
                }
              }

              const contactName = rawContent?.title || rawContent?.name || rawContent?.dName || rawContent?.displayName || data.dName || 'Danh thiếp';
              const phone = rawContent?.phone || rawContent?.phoneNum || rawContent?.phoneNumber || descriptionData?.phone || '';
              const avatar = rawContent?.thumb || rawContent?.avatar || rawContent?.avatarUrl || rawContent?.avt || undefined;
              const contactRemoteId = String(rawContent?.params || rawContent?.contactUid || rawContent?.userId || rawContent?.uid || descriptionData?.gUid || '');

              // QR Code URL chính thức từ Zalo CDN (qr-talk.zdn.vn)
              const officialZaloQrUrl = descriptionData?.qrCodeUrl || rawContent?.qrCodeUrl || rawContent?.qrCode || rawContent?.qr || '';

              this.logger.log(
                `[Zalo Contact Card] name="${contactName}", phone="${phone}", contactId="${contactRemoteId}", ` +
                `officialQrUrl="${officialZaloQrUrl}", avatar="${avatar ? 'có' : 'không'}"`,
              );

              // Download ảnh QR chính thức từ Zalo CDN và upload lên Cloudflare R2
              let qrCodeUrl: string | undefined = undefined;

              if (officialZaloQrUrl && officialZaloQrUrl.startsWith('http')) {
                try {
                  const imgRes = await fetch(officialZaloQrUrl, {
                    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
                  });
                  if (imgRes.ok) {
                    const mime = imgRes.headers.get('content-type') || 'image/jpeg';
                    const arrayBuf = await imgRes.arrayBuffer();
                    const fileBuffer = Buffer.from(arrayBuf);
                    if (fileBuffer.length > 50) {
                      // Key ổn định theo contactRemoteId — không cần Date.now() lặp lại
                      const r2Key = `zalo/contacts/qr_${contactRemoteId || Date.now()}.png`;
                      const unsignedUrl = await this.r2Service.uploadFile(
                        r2Key,
                        fileBuffer,
                        mime.includes('image') ? mime : 'image/jpeg',
                      );
                      qrCodeUrl = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
                      this.logger.log(`[Zalo Contact Card] ✅ Upload QR chính thức Zalo lên R2 thành công: ${qrCodeUrl}`);
                    }
                  } else {
                    this.logger.warn(`[Zalo Contact Card] Tải QR từ ${officialZaloQrUrl} thất bại: HTTP ${imgRes.status}`);
                  }
                } catch (e: any) {
                  this.logger.warn(`[Zalo Contact Card] Lỗi tải QR từ Zalo CDN: ${e?.message || e}`);
                }
              }

              // Fallback: Nếu không tải được QR từ Zalo CDN, thử api.getQR
              if (!qrCodeUrl && contactRemoteId && api && typeof api.getQR === 'function') {
                try {
                  const qrRes: any = await Promise.race([
                    api.getQR(contactRemoteId),
                    new Promise((r) => setTimeout(() => r(null), 3000)),
                  ]);
                  const fallbackQrUrl = qrRes?.[contactRemoteId] || (typeof qrRes === 'string' ? qrRes : undefined);
                  if (fallbackQrUrl && fallbackQrUrl.startsWith('http')) {
                    const imgRes = await fetch(fallbackQrUrl, {
                      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
                    });
                    if (imgRes.ok) {
                      const mime = imgRes.headers.get('content-type') || 'image/jpeg';
                      const arrayBuf = await imgRes.arrayBuffer();
                      const fileBuffer = Buffer.from(arrayBuf);
                      if (fileBuffer.length > 50) {
                        // Key ổn định theo contactRemoteId (không Date.now())
                        const r2Key = `zalo/contacts/qr_api_${contactRemoteId}.png`;
                        const unsignedUrl = await this.r2Service.uploadFile(r2Key, fileBuffer, mime.includes('image') ? mime : 'image/jpeg');
                        qrCodeUrl = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
                        this.logger.log(`[Zalo Contact Card] ✅ Upload QR từ api.getQR lên R2 thành công: ${qrCodeUrl}`);
                      }
                    }
                  }
                } catch (err: any) {
                  this.logger.warn(`[Zalo Contact Card] Lỗi api.getQR(${contactRemoteId}): ${err?.message || err}`);
                }
              }

              text = `Danh thiếp: ${contactName}${phone ? ' - ' + phone : ''}`;
              metadata = {
                name: contactName,
                phone,
                avatarUrl: avatar,
                remoteId: contactRemoteId,
                qrCodeUrl,
              };
            } else if (
              msgType.includes('file') ||
              msgType.includes('doc') ||
              (rawContent && typeof rawContent === 'object' && (rawContent.fileSize || rawContent.checksum || (rawContent.href && /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip|rar|txt|html|htm|csv)/i.test(rawContent.href))))
            ) {
              contentType = 'file';
              const fileName = rawContent?.title || rawContent?.fileName || rawContent?.name || data.fileName || 'Tài liệu Zalo';
              const fileExt = fileName.split('.').pop()?.toLowerCase() || 'file';
              const fileSize = rawContent?.fileSize || rawContent?.size || data.fileSize || 0;
              mediaUrl = rawContent?.href || rawContent?.url || data.href || undefined;
              text = fileName;
              metadata = { fileName, fileSize, fileExt };
            } else if (
              msgType.includes('location') ||
              (rawContent && typeof rawContent === 'object' && (rawContent.lat || rawContent.latitude))
            ) {
              contentType = 'location';
              const lat = Number(rawContent?.lat || rawContent?.latitude || 0);
              const lon = Number(rawContent?.lon || rawContent?.longitude || 0);
              const address = rawContent?.address || rawContent?.description || rawContent?.title || 'Vị trí được chia sẻ';
              text = address;
              mediaUrl = rawContent?.thumb || rawContent?.href || undefined;
              metadata = { latitude: lat, longitude: lon, address, title: rawContent?.title };
            } else if (typeof data.content === 'string') {
              text = (data.content === '[File/Hình ảnh]' || data.content === '[Hình ảnh]') ? '' : data.content;
            } else if (data.content && typeof data.content === 'object') {
              const rawTitle = data.content.title || data.content.description || '';
              text = (rawTitle === '[File/Hình ảnh]' || rawTitle === '[Hình ảnh]') ? '' : rawTitle;
            }

            this.logger.log(`Zalo Listener received message (isGroup=${isGroup}): sender=${senderName}, text=${text}, mediaUrl=${mediaUrl}`);

            // Resolve avatar + name + SĐT người gửi Zalo (ưu tiên DB; fallback getUserInfo lấy cả 3 trong 1 call)
            let customerAvatar: string | undefined;
            let customerPhone: string | undefined;
            try {
              const existingCustomer = await this.prisma.customer.findFirst({
                where: { tenantId: channel.tenantId, platform: 'zalo', remoteId: rawSenderUid },
              });
              // Skip avatar nếu trùng với channel avatar (dấu hiệu bị corrupt từ bug cũ) → sẽ fetch lại từ getUserInfo
              if (existingCustomer?.avatarUrl && existingCustomer.avatarUrl !== channel.avatarUrl) {
                customerAvatar = existingCustomer.avatarUrl;
              }
              // Backfill tên từ DB nếu chưa có (vd: stranger lần đầu gửi tin, lần 2 trở đi DB đã có tên thật)
              if (!senderName && existingCustomer?.name && existingCustomer.name !== 'Khách hàng' && !existingCustomer.name.startsWith('Khách hàng Zalo')) {
                senderName = existingCustomer.name;
              }
              // Đã có SĐT trong DB rồi thì khỏi cần gọi getUserInfo lại để lấy SĐT.
              if (existingCustomer?.phone) {
                customerPhone = existingCustomer.phone;
              }
            } catch {
              // ignore DB lookup error
            }
            // zca-js KHÔNG có avatar/name/SĐT trong payload message. Phải gọi getUserInfo.
            // Response có thể là 1 trong các format:
            //   - { changed_profiles: {[uid]: User}, unchanged_profiles: {...} }
            //   - { [uid]: User }              ← zalo-bridge.service.ts:435 dùng format này
            //   - { profiles: {[uid]: User} }
            if ((!senderName || !customerAvatar || !customerPhone) && api && typeof api.getUserInfo === 'function' && rawSenderUid !== 'zalo_user') {
              try {
                const infoRes: any = await Promise.race([
                  api.getUserInfo(rawSenderUid),
                  new Promise((r) => setTimeout(() => r(null), 3000)),
                ]);
                const profile =
                  infoRes?.changed_profiles?.[rawSenderUid] ||
                  infoRes?.unchanged_profiles?.[rawSenderUid] ||
                  infoRes?.[rawSenderUid] ||
                  infoRes?.profiles?.[rawSenderUid] ||
                  (infoRes && typeof infoRes === 'object' && rawSenderUid in infoRes ? infoRes[rawSenderUid] : null) ||
                  null;
                if (!senderName) {
                  const fetchedName = profile?.displayName || profile?.zaloName || profile?.name || profile?.username || '';
                  if (fetchedName) senderName = String(fetchedName).trim();
                }
                if (!customerAvatar) {
                  // Thử cả avatar + avatarUrl (một số version zca-js dùng field khác nhau)
                  const fetchedAvt = profile?.avatar || profile?.avatarUrl || infoRes?.avatar;
                  if (fetchedAvt && fetchedAvt !== channel.avatarUrl) {
                    customerAvatar = fetchedAvt;
                  }
                }
                if (!customerPhone) {
                  // Rỗng nếu khách không phải bạn bè hoặc Zalo ẩn SĐT theo cài đặt riêng tư của họ.
                  const fetchedPhone = profile?.phoneNumber || profile?.phone;
                  if (fetchedPhone) customerPhone = String(fetchedPhone).trim();
                }
              } catch {
                // ignore getUserInfo error
              }
            }
            if (!customerAvatar) {
              this.logger.log(`[Zalo avatar] Không lấy được avatar cho senderUid=${rawSenderUid} (có thể không phải bạn bè)`);
            }
            // Fallback cuối cùng: kèm UID để phân biệt các khách lạ khi getUserInfo cũng fail
            if (!senderName) senderName = `Khách Zalo ${rawSenderUid}`;

            // Outbound 1-1 (msg.isSelf=true): cần lookup CUSTOMER (recipient) chứ không phải account owner (sender).
            // Vì rawSenderUid cho outbound = account owner UID, nên việc lookup/getUserInfo ở trên đã sai UID.
            // Phải lookup customer theo remoteCustomerUid (= msg.threadId || data.idTo cho outbound).
            let outboundCustomerName = '';
            let outboundCustomerAvatar: string | undefined;
            let outboundCustomerPhone: string | undefined;
            if (msg.isSelf && !isGroup) {
              try {
                const outboundCust = await this.prisma.customer.findFirst({
                  where: { tenantId: channel.tenantId, platform: 'zalo', remoteId: remoteCustomerUid },
                });
                if (outboundCust?.name) outboundCustomerName = outboundCust.name;
                if (outboundCust?.avatarUrl && outboundCust.avatarUrl !== channel.avatarUrl) {
                  outboundCustomerAvatar = outboundCust.avatarUrl;
                }
                if (outboundCust?.phone) outboundCustomerPhone = outboundCust.phone;
              } catch {
                // ignore
              }

              // Fallback: nếu customer chưa có trong DB (first-time outbound cho stranger), fetch từ getUserInfo
              // dùng remoteCustomerUid (UID của customer) chứ không phải rawSenderUid (UID account owner).
              if ((!outboundCustomerName || !outboundCustomerAvatar || !outboundCustomerPhone) && api && typeof api.getUserInfo === 'function' && remoteCustomerUid && remoteCustomerUid !== 'zalo_user') {
                try {
                  const infoRes: any = await Promise.race([
                    api.getUserInfo(remoteCustomerUid),
                    new Promise((r) => setTimeout(() => r(null), 3000)),
                  ]);
                  const profile =
                    infoRes?.changed_profiles?.[remoteCustomerUid] ||
                    infoRes?.unchanged_profiles?.[remoteCustomerUid] ||
                    infoRes?.[remoteCustomerUid] ||
                    infoRes?.profiles?.[remoteCustomerUid] ||
                    (infoRes && typeof infoRes === 'object' && remoteCustomerUid in infoRes ? infoRes[remoteCustomerUid] : null) ||
                    null;
                  if (!outboundCustomerName) {
                    const fetchedName = profile?.displayName || profile?.zaloName || profile?.name || profile?.username || '';
                    if (fetchedName) outboundCustomerName = String(fetchedName).trim();
                  }
                  if (!outboundCustomerAvatar) {
                    const fetchedAvt = profile?.avatar || profile?.avatarUrl || infoRes?.avatar;
                    if (fetchedAvt && fetchedAvt !== channel.avatarUrl) {
                      outboundCustomerAvatar = fetchedAvt;
                    }
                  }
                  if (!outboundCustomerPhone) {
                    const fetchedPhone = profile?.phoneNumber || profile?.phone;
                    if (fetchedPhone) outboundCustomerPhone = String(fetchedPhone).trim();
                  }
                } catch {
                  // ignore getUserInfo error
                }
              }
              // Final fallback cho outbound: dùng UID để phân biệt
              if (!outboundCustomerName) outboundCustomerName = `Khách Zalo ${remoteCustomerUid}`;
            }

            const preparedPayload = {
              tenantId: channel.tenantId,
              channelId: channel.id,
              platform: 'zalo' as const,
              remoteCustomerUid,
              // Tin isSelf (outbound): customerName/Avatar phản ánh CUSTOMER (recipient) — lookup từ DB theo remoteCustomerUid.
              // Nếu customer chưa có trong DB (first-time outbound), để trống để convTitle dùng fallback UI.
              customerName: msg.isSelf ? outboundCustomerName : senderName,
              customerAvatar: msg.isSelf ? outboundCustomerAvatar : customerAvatar,
              customerPhone: msg.isSelf ? outboundCustomerPhone : customerPhone,
              content: text,
              mediaUrl,
              contentType,
              metadata,
              isGroup,
              groupId,
              groupTitle,
              groupAvatar,
              direction: msg.isSelf ? ('outbound' as const) : ('inbound' as const),
              remoteMessageId: incomingMsgId || incomingCliMsgId || undefined,
              replyToRemoteId: (() => {
                const q = (data as any)?.quote || (msg as any)?.quote;
                if (!q) return undefined;
                // Ưu tiên globalMsgId vì đây là server msgId trên Zalo (khớp với remoteId lưu trong DB Message)
                if (q.globalMsgId && String(q.globalMsgId) !== '0') return String(q.globalMsgId);
                if (q.msgId && String(q.msgId) !== '0') return String(q.msgId);
                if (q.cliMsgId && String(q.cliMsgId) !== '0') return String(q.cliMsgId);
                return undefined;
              })(),
              replyToCliMsgId: (() => {
                const q = (data as any)?.quote || (msg as any)?.quote;
                if (q?.cliMsgId && String(q.cliMsgId) !== '0') return String(q.cliMsgId);
                return undefined;
              })(),
              replyQuoteText: (() => {
                const q = (data as any)?.quote || (msg as any)?.quote;
                if (typeof q?.msg === 'string') return q.msg;
                if (typeof q?.content === 'string') return q.content;
                return undefined;
              })(),
              replyQuoteSender: (() => {
                const q = (data as any)?.quote || (msg as any)?.quote;
                return q?.ownerId ? String(q.ownerId) : q?.fromUid ? String(q.fromUid) : undefined;
              })(),
              // Raw Zalo event data cho tính năng reply/quote — lưu nguyên bản vào metadata
              // để khi gửi reply từ VieChat, pass trực tiếp vào Zalo API (api.sendMessage({quote: ...}))
              // thay vì tự construct lại (Zalo API yêu cầu nguyên bản data từ event gốc).
              zaloQuoteData: data.msgId ? {
                msgId: data.msgId,
                cliMsgId: data.cliMsgId || '',
                uidFrom: data.uidFrom,
                ts: data.ts,
                msgType: data.msgType || 'webchat',
                content: data.content,
                propertyExt: data.propertyExt,
                properties: data.properties,
                ttl: data.ttl || 0,
                zaloId: String(msg.threadId),
                threadType: isGroup ? 1 : 0,
              } : undefined,
            };

            // Enqueue vào webhook-ingest queue. Worker
            // (WebhookProcessor.handleZaloEvent) sẽ gọi inboxService.receiveInboundMessage
            // với payload đã chuẩn bị sẵn. Restart-safe + retry/DLQ thống nhất với FB/IG.
            if (this.bullmqEnabled && this.webhookQueue) {
              try {
                await this.webhookQueue.add(
                  WEBHOOK_JOB.PROCESS_ZALO_EVENT,
                  preparedPayload,
                  {
                    // Deterministic jobId để BullMQ dedup nếu cùng
                    // event bị enqueue 2 lần (zca-js WS reconnect bắn lại event
                    // cũ, server restart giữa enqueue, manual replay). msgId từ
                    // zca-js không stable qua version → fallback cliMsgId → cuối
                    // cùng dùng threadId+ts (last resort, rất hiếm — chỉ khi cả
                    // 2 đều rỗng).
                    jobId: `zalo-in-${channel.id}-${incomingMsgId || incomingCliMsgId || `${msg.threadId}-${Date.now()}`}`,
                  },
                );
              } catch (queueErr: unknown) {
                // Phân biệt 2 loại lỗi:
                // - JobExistsError: dedup thành công (cùng message bị enqueue lần 2)
                //   → skip, KHÔNG fallback (giữ semantics "at-least-once").
                // - Lỗi khác (Redis down, network partition): fallback inline để
                //   không mất message. Trade-off: mất durability ngắn hạn, chấp
                //   nhận được cho short Redis outage.
                const errMsg = queueErr instanceof Error ? queueErr.message : String(queueErr);
                if (queueErr && typeof queueErr === 'object' && 'name' in queueErr && (queueErr as { name: string }).name === 'JobExistsError') {
                  this.logger.debug?.(`[Zalo Listener] Duplicate job skipped (dedup): ${errMsg}`);
                  return;
                }
                this.logger.error(
                  `[Zalo Listener] Queue add failed, falling back to sync: ${errMsg}`,
                );
                await this.inboxService.receiveInboundMessage(preparedPayload);
              }
            } else {
              // Fallback (BULLMQ_ENABLED=false): gọi trực tiếp như cũ — risk mất
              // message khi server restart giữa chừng. Chỉ dùng để rollback nhanh.
              this.logger.warn(
                `[Zalo Listener] BULLMQ_ENABLED=false — gọi receiveInboundMessage sync cho ${preparedPayload.remoteCustomerUid}.`,
              );
              await this.inboxService.receiveInboundMessage(preparedPayload);
            }
          } catch (e) {
            this.logger.error('Lỗi xử lý tin nhắn Zalo đến:', e);
          }
        });

        // ─────────────────── Delivery + Read receipts ───────────────────
        // zca-js phát 2 event riêng:
        //   - 'delivered_messages': người nhận đã nhận (server ack)
        //   - 'seen_messages':      người nhận đã mở/đọc
        // Tách 2 listener (KHÔNG gộp) vì semantic khác nhau — frontend render icon
        // tương ứng. Ignore `seenUids` bên trong `delivered_messages` để tránh
        // double-emit 'read' (seen chỉ từ `seen_messages` event).
        api.listener.on('delivered_messages', async (messages: any[]) => {
          await this.handleZaloDeliveredReceipts(channel, messages);
        });

        api.listener.on('seen_messages', async (messages: any[]) => {
          await this.handleZaloSeenReceipts(channel, messages);
        });

        api.listener.start({ retryOnClose: true });
        this.logger.log(`Đã kích hoạt bộ lắng nghe Zalo cho tài khoản: ${channel.name} (${channel.uid})`);
      }
    } catch (err) {
      this.logger.error(`Lỗi khi khởi tạo bộ lắng nghe Zalo cho ${channel.name}:`, err);
      // Tự động đánh dấu channel disconnected trong DB khi không thể khởi tạo listener (cookie hết hạn / bị thu hồi)
      this.activeZaloApis.delete(channel.id);
      await this.prisma.channel.update({
        where: { id: channel.id },
        data: { isConnected: false },
      }).catch(() => {});
    }
  }
}
