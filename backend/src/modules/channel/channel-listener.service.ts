import { Injectable, Logger, OnModuleInit, Inject, forwardRef } from '@nestjs/common';
import { Zalo, ThreadType } from 'zca-js';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { NewMessage } from 'telegram/events';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';
import { InboxService } from '../inbox/inbox.service';
import * as QRCode from 'qrcode';

/** Khoảng thời gian kiểm tra kết nối Telegram và tự động reconnect (ms) */
const TELEGRAM_RECONNECT_INTERVAL_MS = 30_000;

@Injectable()
export class ChannelListenerService implements OnModuleInit {
  private readonly logger = new Logger(ChannelListenerService.name);
  private activeTelegramClients = new Map<string, TelegramClient>();
  /** Lưu active Zalo API instance để tái sử dụng (tránh tạo login session mới) */
  private activeZaloApis = new Map<string, any>();
  /** Lưu thông tin channel để hỗ trợ auto-reconnect */
  private telegramChannelMeta = new Map<string, { tenantId: string; name: string; uid: string; encryptedToken: string }>();
  private reconnectTimer: ReturnType<typeof setInterval> | null = null;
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
  private static readonly ECHO_WINDOW_MS = 15_000;

  /**
   * Header JPEG tĩnh để khôi phục stripped thumbnail Telegram thành JPEG đầy đủ.
   * Port 1:1 từ GramJS Utils.ts (gốc tdesktop) — KHÔNG mutate hằng số (copy trước khi patch).
   */
  private static readonly STRIPPED_JPEG_HEADER = Buffer.from(
    'ffd8ffe000104a46494600010100000100010000ffdb004300281c1e231e19282321232d2b28303c64413c37373c7b585d4964918099968f808c8aa0b4e6c3a0aadaad8a8cc8ffcbdaeef5ffffff9bc1fffffffaffe6fdfff8ffdb0043012b2d2d3c353c76414176f8a58ca5f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8f8ffc00011080000000003012200021101031101ffc4001f0000010501010101010100000000000000000102030405060708090a0bffc400b5100002010303020403050504040000017d01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9faffc4001f0100030101010101010101010000000000000102030405060708090a0bffc400b51100020102040403040705040400010277000102031104052131061241510761711322328108144291a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9faffda000c03010002110311003f00',
    'hex',
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    private readonly mediaSign: MediaSignService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
  ) { }

  async onModuleInit(): Promise<void> {
    this.logger.log('Khởi chạy ChannelListenerService: Tự động kết nối bộ lắng nghe tin nhắn...');
    await this.startAllActiveListeners();
    this.startAutoReconnect();
    // Backfill avatar + group metadata cho data cũ (chạy ngầm sau khi listener sẵn sàng, không chặn startup)
    this.backfillMissingAvatars().catch((err) =>
      this.logger.warn('Backfill avatar khách cũ gặp lỗi:', err),
    );
    this.backfillZaloGroupMetadata().catch((err) =>
      this.logger.warn('Backfill group metadata Zalo gặp lỗi:', err),
    );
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
   * Echo detection dựa trên (channelId, threadId, content) trong vòng ECHO_WINDOW_MS
   * — chính xác hơn match msgId vì user thật không thể gõ đúng cùng nội dung
   * trong vòng 15 giây sau khi VieChat gửi.
   */
  /**
   * Đánh dấu một tin nhắn vừa được VieChat gửi qua Zalo bridge.
   * Bridge gọi ngay sau khi api.sendMessage() thành công.
   *
   * Echo detection dựa trên (channelId, threadId, content/mediaUrl) trong vòng ECHO_WINDOW_MS.
   */
  markViechatSent(channelId: string, threadId: string, content?: string, mediaUrl?: string): void {
    const textKey = (content || '').trim();
    const mediaKey = mediaUrl ? (mediaUrl.split('/').pop()?.split('?')[0] || '') : '';
    const rawKeyText = textKey || mediaKey;
    if (!rawKeyText) return;
    const cleanThread = String(threadId).replace(/^group_|^user_|^g_/, '');
    const key = `${channelId}|${cleanThread}|${rawKeyText}`;
    this.recentViechatSentContent.set(key, Date.now());
    setTimeout(
      () => this.recentViechatSentContent.delete(key),
      ChannelListenerService.ECHO_WINDOW_MS,
    );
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
    if (Date.now() - sentAt > ChannelListenerService.ECHO_WINDOW_MS) {
      // Đã quá window — xóa entry cũ và coi như không phải echo
      this.recentViechatSentContent.delete(key);
      return false;
    }
    // Match — consume one-time
    this.recentViechatSentContent.delete(key);
    return true;
  }

  /**
   * Lấy active TelegramClient đang lắng nghe cho channel, trả null nếu không có hoặc client đã ngắt kết nối
   */
  getActiveClient(channelId: string): TelegramClient | null {
    const client = this.activeTelegramClients.get(channelId);
    if (!client) return null;
    try {
      if (client.connected) return client;
    } catch {
      // client.connected có thể throw nếu internal state bị hỏng
    }
    return null;
  }

  /**
   * Kiểm tra nhanh xem channel Telegram có listener đang hoạt động hay không
   */
  isClientActive(channelId: string): boolean {
    return this.getActiveClient(channelId) !== null;
  }

  /**
   * Dừng listener Telegram cho channel (khi xóa kênh, disconnect, v.v.)
   */
  async stopTelegramListener(channelId: string): Promise<void> {
    const client = this.activeTelegramClients.get(channelId);
    if (client) {
      try {
        await client.disconnect();
      } catch {
        // Bỏ qua lỗi disconnect
      }
      this.activeTelegramClients.delete(channelId);
      this.telegramChannelMeta.delete(channelId);
      this.logger.log(`Đã dừng listener Telegram cho channel ${channelId}`);
    }
  }

  /**
   * Lấy active Zalo API instance đang lắng nghe cho channel
   */
  getActiveZaloApi(channelId: string): any | null {
    return this.activeZaloApis.get(channelId) || null;
  }

  /**
   * Tải và lắng nghe tất cả các kênh Zalo / Telegram đang có isConnected = true trong DB
   */
  async startAllActiveListeners() {
    try {
      const channels = await this.prisma.channel.findMany({
        where: { isConnected: true },
      });

      this.logger.log(`Tìm thấy ${channels.length} kênh chat đang kết nối để khởi chạy listener.`);

      for (const channel of channels) {
        if (channel.platform === 'zalo' && channel.encryptedCookie) {
          this.listenZaloChannel(channel);
        } else if (channel.platform === 'telegram' && channel.encryptedToken) {
          this.listenTelegramChannel(channel);
        }
      }
    } catch (err) {
      this.logger.error('Lỗi khi khởi chạy bộ lắng nghe kênh:', err);
    }
  }

  /** Dừng bộ lắng nghe Zalo */
  stopZaloListener(channelId: string): void {
    const api = this.activeZaloApis.get(channelId);
    if (api && typeof api.stopListener === 'function') {
      try {
        api.stopListener();
      } catch (err) {
        this.logger.warn(`Lỗi khi dừng Zalo listener ${channelId}:`, err);
      }
    }
    this.activeZaloApis.delete(channelId);
  }

  // ───────────────────────── Backfill Avatar khách cũ ─────────────────────────

  /**
   * Backfill avatar cho các Customer đã có trong DB nhưng thiếu avatarUrl.
   * Chạy ngầm 1 lần sau khi các listener (Zalo/Telegram) đã login xong.
   * An toàn: bỏ qua customer nếu channel chưa có api/client active.
   */
  private async backfillMissingAvatars(): Promise<void> {
    try {
      // Đợi các listener hoàn tất login trước khi dùng api/client
      await new Promise((resolve) => setTimeout(resolve, 5000));

      await this.backfillZaloCustomerAvatars();
      await this.backfillFacebookCustomerAvatars();
      await this.backfillTelegramCustomerAvatars();

      this.logger.log('✓ Backfill avatar khách cũ hoàn tất.');
    } catch (err) {
      this.logger.warn('Lỗi khi backfill avatar khách cũ:', err);
    }
  }

  /** Backfill avatar Zalo qua getUserInfo trên active listener api */
  private async backfillZaloCustomerAvatars(): Promise<void> {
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

  /** Backfill avatar Facebook qua Graph API profile_pic (token của channel) */
  private async backfillFacebookCustomerAvatars(): Promise<void> {
    const customers = await this.prisma.customer.findMany({
      where: { platform: { in: ['facebook', 'fb_official'] }, avatarUrl: null, remoteId: { not: null } },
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
          `https://graph.facebook.com/v20.0/${c.remoteId}?fields=profile_pic&access_token=${token}`,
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
    this.logger.log(`Facebook avatar backfill: ${updated}/${customers.length} khách được cập nhật.`);
  }

  /** Backfill avatar Telegram qua downloadProfilePhoto → upload R2 */
  private async backfillTelegramCustomerAvatars(): Promise<void> {
    const customers = await this.prisma.customer.findMany({
      where: { platform: 'telegram', avatarUrl: null, remoteId: { not: null } },
      take: 50,
    });
    if (!customers.length) {
      this.logger.log(`Telegram avatar backfill: không có khách nào thiếu avatar.`);
      return;
    }

    let updated = 0;
    for (const c of customers) {
      if (!c.remoteId || !c.channelId) continue;
      const client = this.activeTelegramClients.get(c.channelId);
      if (!client) {
        this.logger.warn(`[TG-AVATAR] Backfill: không có listener client cho channel ${c.channelId} (khách ${c.remoteId}).`);
        continue;
      }
      try {
        const photoBuffer = await this.downloadTelegramAvatar(client, BigInt(c.remoteId));
        if (photoBuffer) {
          const key = `telegram/avatar_${c.remoteId}.jpg`;
          const unsignedUrl = await this.r2Service.uploadFile(key, photoBuffer, 'image/jpeg');
          const url = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
          await this.prisma.customer.update({ where: { id: c.id }, data: { avatarUrl: url } });
          updated++;
        } else {
          this.logger.warn(`[TG-AVATAR] Backfill: khách ${c.remoteId} không lấy được avatar (download rác + không có strippedThumb).`);
        }
      } catch (err: any) {
        this.logger.warn(`[TG-AVATAR] Backfill lỗi khách ${c.remoteId}: ${err?.message || err}`);
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    this.logger.log(`Telegram avatar backfill: ${updated}/${customers.length} khách được cập nhật.`);
  }

  /**
   * Backfill conversation metadata (title + avatar) cho các nhóm Zalo đang có title placeholder
   * (vd: "Nhóm Zalo 5535512210567708717" do bug cũ). Chạy 1 lần sau khi các listener login xong.
   * Skip nếu channel chưa có active API.
   */
  private async backfillZaloGroupMetadata(): Promise<void> {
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
          // Thử nhiều format response (xem fix ở listener)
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

  // ───────────────────────── Telegram avatar: helpers đa lớp dự phòng ─────────────────────────

  /** Validate buffer có magic bytes của ảnh hợp lệ (JPEG/PNG/WEBP). Tránh lưu buffer rác. */
  private isValidImageBuffer(buf: any): boolean {
    if (!buf || !Buffer.isBuffer(buf) || buf.length < 8) return false;
    return (
      (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) || // JPEG
      (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) || // PNG
      (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46) // WEBP (RIFF)
    );
  }

  /**
   * Sniff MIME + extension từ magic bytes của buffer. Dùng cho Telegram
   * attachments (trước đây code cứng `image/jpeg` cho mọi loại → browser render sai).
   * Bộ signatures phổ biến cho chat media — KHÔNG phủ toàn bộ RFC.
   */
  private detectBufferMedia(buf: Buffer | null | undefined): { mime: string; ext: string } {
    if (!buf || !Buffer.isBuffer(buf) || buf.length < 12) {
      return { mime: 'application/octet-stream', ext: 'bin' };
    }
    const b = buf;
    // Image
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { mime: 'image/png', ext: 'png' };
    if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return { mime: 'image/gif', ext: 'gif' };
    if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
      return { mime: 'image/webp', ext: 'webp' };
    if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return { mime: 'image/heic', ext: 'heic' }; // HEIC/HEIF — ftyp box at offset 4
    // Video
    if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && b.slice(8, 11).toString() === 'mp4')
      return { mime: 'video/mp4', ext: 'mp4' };
    if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { mime: 'video/webm', ext: 'webm' };
    // Audio
    if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) return { mime: 'audio/mpeg', ext: 'mp3' };
    if (b[0] === 0xff && (b[1] === 0xfb || b[1] === 0xf3 || b[1] === 0xf2)) return { mime: 'audio/mpeg', ext: 'mp3' };
    if (b.slice(0, 4).toString() === 'OggS') return { mime: 'audio/ogg', ext: 'ogg' };
    if (b.slice(0, 4).toString() === 'RIFF' && b[8] === 0x57 && b[9] === 0x41 && b[10] === 0x56 && b[11] === 0x45)
      return { mime: 'audio/wav', ext: 'wav' };
    if (b[0] === 0x4d && b[1] === 0x34 && b[2] === 0x41 && b[3] === 0x20) return { mime: 'audio/mp4', ext: 'm4a' };
    // Document
    if (b.slice(0, 5).toString() === '%PDF-') return { mime: 'application/pdf', ext: 'pdf' };
    if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return { mime: 'application/zip', ext: 'zip' };
    return { mime: 'application/octet-stream', ext: 'bin' };
  }

  private firstHex(buf: any): string {
    if (!buf || !Buffer.isBuffer(buf)) return String(buf);
    return Array.from(buf.slice(0, 8))
      .map((b: number) => b.toString(16).padStart(2, '0'))
      .join(' ');
  }

  /**
   * Khôi phục stripped thumbnail Telegram (UserProfilePhoto.strippedThumb) → JPEG đầy đủ.
   * Port 1:1 từ GramJS Utils.strippedPhotoToJpg. KHÔNG cần download qua transport.
   */
  private strippedPhotoToJpg(stripped: Buffer): Buffer {
    if (!stripped || stripped.length < 3 || stripped[0] !== 1) return stripped;
    const header = Buffer.from(ChannelListenerService.STRIPPED_JPEG_HEADER); // copy để patch không mutate hằng số
    header[164] = stripped[1];
    header[166] = stripped[2];
    return Buffer.concat([header, stripped.slice(3), Buffer.from([0xff, 0xd9])]);
  }

  /**
   * Tải avatar Telegram. Ưu tiên HIGH-RES, fallback low-res (mờ nhưng luôn có):
   *  1) downloadProfilePhoto(entity, undefined, isBig=true) — full-res (640x640). Cần transport OK (useWSS:true).
   *  2) strippedThumb inline JPEG — thumbnail nội tuyến siêu nhỏ (mờ khi phóng to), KHÔNG phụ thuộc transport.
   * isValidImageBuffer luôn kiểm magic bytes → không bao giờ lưu buffer rác MTProto.
   */
  async downloadTelegramAvatar(client: any, entity: any): Promise<Buffer | null> {
    if (!client || !entity) return null;

    const isUserObj = entity && typeof entity === 'object' && (entity.id !== undefined || entity.photo !== undefined);
    const userObj: any = isUserObj ? entity : null;
    const userId: any =
      userObj?.id ?? (typeof entity === 'bigint' || typeof entity === 'number' || typeof entity === 'string' ? entity : null);
    const targetEntity = userObj || userId;

    if (targetEntity == null) return null;

    // ═══ LỚP 1 (PRIMARY): downloadProfilePhoto(isBig) — HIGH-RES ═══
    try {
      const buf: any = await Promise.race([
        client.downloadProfilePhoto(targetEntity, undefined, true),
        new Promise((r) => setTimeout(() => r(null), 6000)),
      ]);
      if (this.isValidImageBuffer(buf)) {
        this.logger.log(`[TG-AVATAR] ✓ downloadProfilePhoto(isBig) HIGH-RES OK, ${buf.length}b.`);
        return buf;
      }
      if (buf && Buffer.isBuffer(buf) && buf.length > 0) {
        this.logger.warn(
          `[TG-AVATAR] downloadProfilePhoto(isBig) RÁC ${buf.length}b, first: ${this.firstHex(buf)} → strippedThumb fallback.`,
        );
      } else {
        this.logger.warn(`[TG-AVATAR] downloadProfilePhoto(isBig) rỗng/timeout → strippedThumb fallback.`);
      }
    } catch (e: any) {
      this.logger.warn(`[TG-AVATAR] downloadProfilePhoto(isBig) lỗi: ${e?.message || e} → strippedThumb fallback.`);
    }

    // ═══ LỚP 2 (FALLBACK): strippedThumb inline JPEG — LOW-RES (luôn có nếu có ảnh) ═══
    try {
      let photo: any = userObj?.photo ?? null;
      if (!photo && userId != null) {
        const fetched: any = await Promise.race([
          client.getEntity(userId),
          new Promise((r) => setTimeout(() => r(null), 5000)),
        ]);
        photo = fetched?.photo;
      }
      const st: any = photo?.strippedThumb;
      this.logger.log(
        `[TG-AVATAR] photo check: hasPhoto=${!!photo}, strippedThumb=${st ? `${st.length}b` : 'none'}.`,
      );
      if (st && Buffer.isBuffer(st) && st.length > 3) {
        const jpg = this.strippedPhotoToJpg(st);
        if (this.isValidImageBuffer(jpg)) {
          this.logger.log(`[TG-AVATAR] ✓ strippedThumb fallback (low-res ${jpg.length}b).`);
          return jpg;
        }
        this.logger.warn(`[TG-AVATAR] strippedThumb decode không hợp lệ, first: ${this.firstHex(jpg)}.`);
      }
    } catch (e: any) {
      this.logger.warn(`[TG-AVATAR] strippedThumb lỗi: ${e?.message || e}.`);
    }

    return null;
  }

  /**
   * Fetch avatar của chính tài khoản Telegram (channel avatar) → upload R2 → lưu channel.avatarUrl.
   * Dùng cho avatar outbound (tin bạn gửi) và account selector.
   * LUÔN re-fetch (không skip khi đã có avatarUrl) vì avatarUrl cũ có thể là buffer rác từ bug
   * downloadProfilePhoto (useWSS:false). strippedThumb là inline nên re-fetch rất rẻ.
   */
  private async fetchAndStoreTelegramChannelAvatar(channel: any, client: any): Promise<void> {
    try {
      const me: any = await Promise.race([
        client.getMe(),
        new Promise((r) => setTimeout(() => r(null), 5000)),
      ]);
      this.logger.log(`[TG-AVATAR] getMe() cho channel "${channel.name}" → có photo: ${me ? !!me.photo : 'no-me'}`);
      if (!me?.photo) {
        this.logger.warn(`[TG-AVATAR] Tài khoản "${channel.name}" chưa đặt ảnh đại diện (me.photo rỗng).`);
        return;
      }
      const buffer = await this.downloadTelegramAvatar(client, me);
      if (buffer) {
        const key = `telegram/channel_avatar_${channel.id}.jpg`;
        const unsignedUrl = await this.r2Service.uploadFile(key, buffer, 'image/jpeg');
        // Sign URL với TTL dài (7 ngày) vì avatar channel ít đổi + browser cache hit
        const url = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
        await this.prisma.channel.update({ where: { id: channel.id }, data: { avatarUrl: url } });
        this.logger.log(`[TG-AVATAR] Đã lưu avatar Telegram channel "${channel.name}": ${url}`);
      } else {
        this.logger.warn(`[TG-AVATAR] Không tải được avatar channel "${channel.name}" (download rác + không có strippedThumb).`);
      }
    } catch (err: any) {
      this.logger.warn(`[TG-AVATAR] Lỗi fetch avatar Telegram channel ${channel.id}: ${err?.message || err}`);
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
            const data = msg.data || {};
            const incomingMsgId = String(data.msgId || '');
            const incomingCliMsgId = String(data.cliMsgId || '');
            const isSelf = !!msg.isSelf;

            if (isSelf) {
              // Kiểm tra echo của tin VieChat đã gửi — 2 lớp:
              //   1. Content-based (chính): match (channelId, threadId, content) trong 3s gần nhất.
              //      Tin user gõ từ app Zalo gần như không thể trùng content trong 3s.
              //   2. MsgId-based (fallback cho tin media-only không có content text):
              //      check cả data.msgId và data.cliMsgId để bắt mọi trường hợp.
              const textContent = typeof data.content === 'string'
                ? data.content
                : (data.content?.title || data.content?.description || data.content?.fileName || data.content?.href || '');
              const mediaUrlContent = data.content?.href || data.content?.url || data.href || undefined;

              this.logger.log(`[Zalo-SELF] Echo check: msgId="${incomingMsgId}", cliMsgId="${incomingCliMsgId}", hasContent=${!!textContent}, registeredIds=[${[...this.sentZaloMsgIds].join(',')}]`);
              const isEchoByContent = this.isViechatEchoByContent(
                channel.id,
                String(msg.threadId || ''),
                textContent,
                mediaUrlContent,
              );
              const isEchoByMsgId = !isEchoByContent && (
                (incomingMsgId && this.isViechatSentZaloMsg(incomingMsgId)) ||
                (incomingCliMsgId && this.isViechatSentZaloMsg(incomingCliMsgId))
              );
              if (isEchoByContent || isEchoByMsgId) {
                // Echo từ VieChat → đã lưu DB rồi (bởi sendMessage flow), bỏ qua
                this.logger.log(
                  `[Zalo-SELF-ECHO] Bỏ qua echo từ VieChat ` +
                  `(matched by ${isEchoByContent ? 'content/media' : 'msgId'}, msgId=${incomingMsgId || incomingCliMsgId}, threadId=${msg.threadId})`,
                );
                return;
              }
              // Không phải echo VieChat → user gửi từ Zalo app → capture như outbound
              this.logger.log(`[Zalo-SELF] ✗ Tin do account tự gửi từ Zalo app (msgId=${incomingMsgId}, cliMsgId=${incomingCliMsgId}, threadId=${msg.threadId}), lưu outbound...`);
            } else {
              // Cho nhóm Zalo: zca-js có thể KHÔNG set isSelf=true cho echo group message.
              // Cần kiểm tra echo bổ sung bằng content-based matching để tránh nhân đôi tin nhắn.
              const textContent = typeof data.content === 'string'
                ? data.content
                : (data.content?.title || data.content?.description || data.content?.fileName || data.content?.href || '');
              const mediaUrlContent = data.content?.href || data.content?.url || data.href || undefined;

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
                        // P1 fix: Date.now() chỉ là fallback khi ID thật sự missing.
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
              msgType.includes('contact') ||
              msgType.includes('recommend') ||
              msgType.includes('share.contact') ||
              msgType === '6' ||
              (rawContent && typeof rawContent === 'object' && (rawContent.phone || rawContent.phoneNum || rawContent.userId || rawContent.uid || rawContent.contactUid || rawContent.action === 'recommened.user'))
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
                      // P1 fix: key ổn định theo contactRemoteId — không cần Date.now() lặp lại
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
                        // P1 fix: key ổn định theo contactRemoteId (không Date.now())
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
              if (data.content?.startsWith('http') && /\.(jpg|png|gif|webp|jpeg)/i.test(data.content)) {
                contentType = 'image';
                mediaUrl = data.content;
              }
            } else if (data.content && typeof data.content === 'object') {
              const rawTitle = data.content.title || data.content.description || '';
              text = (rawTitle === '[File/Hình ảnh]' || rawTitle === '[Hình ảnh]') ? '' : rawTitle;
              if (data.content.href || data.content.thumb) {
                mediaUrl = data.content.href || data.content.thumb;
                if (mediaUrl && /\.(jpg|png|gif|webp|jpeg)/i.test(mediaUrl)) {
                  contentType = 'image';
                }
              }
            }

            this.logger.log(`Zalo Listener received message (isGroup=${isGroup}): sender=${senderName}, text=${text}, mediaUrl=${mediaUrl}`);

            // Resolve avatar + name người gửi Zalo (ưu tiên DB; fallback getUserInfo lấy cả 2 trong 1 call)
            let customerAvatar: string | undefined;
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
            } catch {
              // ignore DB lookup error
            }
            // zca-js KHÔNG có avatar/name trong payload message. Phải gọi getUserInfo.
            // Response có thể là 1 trong các format:
            //   - { changed_profiles: {[uid]: User}, unchanged_profiles: {...} }
            //   - { [uid]: User }              ← zalo-bridge.service.ts:435 dùng format này
            //   - { profiles: {[uid]: User} }
            if ((!senderName || !customerAvatar) && api && typeof api.getUserInfo === 'function' && rawSenderUid !== 'zalo_user') {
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
            if (msg.isSelf && !isGroup) {
              try {
                const outboundCust = await this.prisma.customer.findFirst({
                  where: { tenantId: channel.tenantId, platform: 'zalo', remoteId: remoteCustomerUid },
                });
                if (outboundCust?.name) outboundCustomerName = outboundCust.name;
                if (outboundCust?.avatarUrl && outboundCust.avatarUrl !== channel.avatarUrl) {
                  outboundCustomerAvatar = outboundCust.avatarUrl;
                }
              } catch {
                // ignore
              }

              // Fallback: nếu customer chưa có trong DB (first-time outbound cho stranger), fetch từ getUserInfo
              // dùng remoteCustomerUid (UID của customer) chứ không phải rawSenderUid (UID account owner).
              if ((!outboundCustomerName || !outboundCustomerAvatar) && api && typeof api.getUserInfo === 'function' && remoteCustomerUid && remoteCustomerUid !== 'zalo_user') {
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
                } catch {
                  // ignore getUserInfo error
                }
              }
              // Final fallback cho outbound: dùng UID để phân biệt
              if (!outboundCustomerName) outboundCustomerName = `Khách Zalo ${remoteCustomerUid}`;
            }

            await this.inboxService.receiveInboundMessage({
              tenantId: channel.tenantId,
              channelId: channel.id,
              platform: 'zalo',
              remoteCustomerUid,
              // Tin isSelf (outbound): customerName/Avatar phản ánh CUSTOMER (recipient) — lookup từ DB theo remoteCustomerUid.
              // Nếu customer chưa có trong DB (first-time outbound), để trống để convTitle dùng fallback UI.
              customerName: msg.isSelf ? outboundCustomerName : senderName,
              customerAvatar: msg.isSelf ? outboundCustomerAvatar : customerAvatar,
              content: text,
              mediaUrl,
              contentType,
              metadata,
              isGroup,
              groupId,
              groupTitle,
              groupAvatar,
              direction: msg.isSelf ? 'outbound' : 'inbound',
            });
          } catch (e) {
            this.logger.error('Lỗi xử lý tin nhắn Zalo đến:', e);
          }
        });

        api.listener.start({ retryOnClose: true });
        this.logger.log(`Đã kích hoạt bộ lắng nghe Zalo cho tài khoản: ${channel.name} (${channel.uid})`);
      }
    } catch (err) {
      this.logger.error(`Lỗi khi khởi tạo bộ lắng nghe Zalo cho ${channel.name}:`, err);
    }
  }

  /**
   * Lắng nghe tin nhắn từ Telegram Channel
   */
  async listenTelegramChannel(channel: any): Promise<void> {
    try {
      if (!channel.encryptedToken) return;

      // Nếu đã có client đang connected thì không tạo lại
      const existingClient = this.activeTelegramClients.get(channel.id);
      if (existingClient) {
        try {
          if (existingClient.connected) {
            this.logger.log(`Telegram listener cho ${channel.name} đã active, bỏ qua.`);
            return;
          }
        } catch {
          // client.connected throw → client bị hỏng, xóa và tạo lại
        }
        // Client cũ đã chết → cleanup trước khi tạo mới
        this.activeTelegramClients.delete(channel.id);
        try { await existingClient.disconnect(); } catch { /* ignore */ }
      }

      const apiId = Number(process.env.TELEGRAM_API_ID || '4');
      const apiHash = process.env.TELEGRAM_API_HASH || '014b35b6184100b085b0d0572f9b5103';
      const stringSession = new StringSession(channel.encryptedToken);

      const client = new TelegramClient(stringSession, apiId, apiHash, {
        connectionRetries: 5,
        useWSS: true, // WSS (443) — GramJS khuyến nghị; fix file download (downloadProfilePhoto trả rác MTProto nếu useWSS:false)
      });

      await client.connect();
      this.activeTelegramClients.set(channel.id, client);

      // Fetch avatar của chính tài khoản Telegram (channel avatar) nếu chưa có — dùng cho outbound + account selector
      this.fetchAndStoreTelegramChannelAvatar(channel, client).catch((err) =>
        this.logger.warn(`Không lấy được avatar Telegram channel ${channel.id}:`, err),
      );

      // Lưu metadata để hỗ trợ auto-reconnect
      this.telegramChannelMeta.set(channel.id, {
        tenantId: channel.tenantId,
        name: channel.name,
        uid: channel.uid,
        encryptedToken: channel.encryptedToken,
      });

      client.addEventHandler((event: any) => {
        // Tách xử lý bất đồng bộ trong background để tránh nghẽn vòng lặp event listener của GramJS (tránh Error: TIMEOUT)
        (async () => {
          try {
            const message = event.message;
            if (!message || message.out) return; // Bỏ qua tin nhắn do bản thân gửi

            const senderId = String(message.senderId || message.peerId?.userId || 'tele_user');
            // Tên: ưu tiên firstName+lastName → username → DB backfill → fallback có senderId
            let senderName = '';
            let sender: any = null;

            // Lấy thông tin người gửi với timeout an toàn 3 giây
            try {
              const senderPromise = message.getSender();
              const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
              sender = await Promise.race([senderPromise, timeoutPromise]);
              if (sender) {
                const fullName = [sender.firstName, sender.lastName].filter(Boolean).join(' ').trim();
                senderName = fullName || sender.username || '';
              }
            } catch (e) {
              // Ignore error fallback senderName
            }

            // Backfill tên từ DB nếu sender chưa có firstName/lastName/username
            if (!senderName && senderId) {
              try {
                const existingCustomer = await this.prisma.customer.findFirst({
                  where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: senderId },
                });
                if (existingCustomer?.name && !existingCustomer.name.startsWith('Khách Telegram')) {
                  senderName = existingCustomer.name;
                }
              } catch {
                // ignore DB lookup error
              }
            }
            // Fallback cuối cùng: kèm senderId để phân biệt các khách lạ
            if (!senderName) senderName = `Khách Telegram ${senderId}`;

            // Resolve avatar người gửi Telegram (ưu tiên DB để tránh download lặp, fallback download profile photo → upload R2)
            let customerAvatar: string | undefined;
            try {
              const existingCustomer = await this.prisma.customer.findFirst({
                where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: senderId },
              });
              if (existingCustomer?.avatarUrl) customerAvatar = existingCustomer.avatarUrl;
            } catch {
              // ignore DB lookup error
            }
            if (!customerAvatar && senderId && /^\d+$/.test(senderId)) {
              try {
                // Truyền object User `sender` (có .photo.strippedThumb) — helper tự dùng ID cho
                // downloadProfilePhoto và tự lấy strippedThumb; đa lớp dự phòng.
                const photoBuffer = await this.downloadTelegramAvatar(client, sender || BigInt(senderId));
                if (photoBuffer) {
                  // Dùng key cố định (không có timestamp) → cùng sender luôn overwrite 1 file duy nhất
                  const key = `telegram/avatar_${senderId}.jpg`;
                  const unsignedUrl = await this.r2Service.uploadFile(key, photoBuffer, 'image/jpeg');
                  customerAvatar = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
                  this.logger.log(`[TG-AVATAR] Đã lưu avatar sender ${senderId}: ${customerAvatar}`);

                  // Lưu avatarUrl vào customer DB ngay để các message sau không upload lại
                  try {
                    await this.prisma.customer.updateMany({
                      where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: senderId },
                      data: { avatarUrl: customerAvatar },
                    });
                  } catch {
                    // ignore: customer chưa tồn tại thì sẽ được tạo sau với avatarUrl
                  }
                } else {
                  this.logger.warn(`[TG-AVATAR] sender ${senderId}: không lấy được avatar (download rác + không có strippedThumb).`);
                }
              } catch (avatarErr: any) {
                this.logger.warn(`[TG-AVATAR] Lỗi xử lý avatar sender ${senderId}: ${avatarErr?.message || avatarErr}`);
              }
            }

            // Phân biệt chat nhóm và chat riêng Telegram
            const isGroup = !!(
              message.isGroup ||
              message.isChannel ||
              message.peerId?.chatId ||
              message.peerId?.channelId
            );
            const groupId = isGroup
              ? String(message.peerId?.chatId || message.peerId?.channelId || message.chatId)
              : undefined;

            let groupTitle: string | undefined = undefined;
            let groupAvatarUrl: string | undefined = undefined;
            if (isGroup) {
              let chatInfo: any = null;
              try {
                const chatPromise = message.getChat();
                const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
                chatInfo = await Promise.race([chatPromise, timeoutPromise]);
                groupTitle = chatInfo?.title || `Nhóm Telegram ${groupId}`;
              } catch (e) {
                groupTitle = `Nhóm Telegram ${groupId}`;
              }

              // Chỉ fetch avatar nhóm khi conversation chưa có (tránh download mỗi tin nhắn nhóm)
              if (chatInfo) {
                try {
                  const existingConv = await this.prisma.conversation.findFirst({
                    where: { tenantId: channel.tenantId, channelId: channel.id, remoteId: `group_${groupId}` },
                    select: { avatarUrl: true },
                  });
                  if (!existingConv?.avatarUrl) {
                    const buf = await this.downloadTelegramAvatar(client, chatInfo);
                    if (buf) {
                      const key = `telegram/group_avatar_${groupId}.jpg`;
                      const unsignedUrl = await this.r2Service.uploadFile(key, buf, 'image/jpeg');
                      groupAvatarUrl = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
                      this.logger.log(`[TG-GROUP-AVATAR] Đã tải avatar nhóm "${groupTitle}": ${groupAvatarUrl}`);
                    }
                  }
                } catch (avatarErr: any) {
                  this.logger.warn(`[TG-GROUP-AVATAR] Lỗi tải avatar nhóm ${groupId}: ${avatarErr?.message || avatarErr}`);
                }
              }
            }

            const text = message.text || message.message || '';
            let mediaUrl: string | undefined = undefined;

            // Nếu tin nhắn Telegram có đính kèm ảnh / file media
            if (message.media) {
              try {
                this.logger.log(`Đang tải file đính kèm từ Telegram...`);
                const downloadPromise = client.downloadMedia(message.media, {});
                const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 10000));
                const buffer: any = await Promise.race([downloadPromise, timeoutPromise]);

                if (buffer && Buffer.isBuffer(buffer)) {
                  // P1 fix: Telegram trả media nhiều loại (image/video/audio/document)
                  // mà code cũ luôn gắn `image/jpeg` + extension `.jpg` → browser tải về
                  // filename sai. Sniff magic bytes qua `detectBuffer` để chọn MIME + extension.
                  const { mime, ext } = this.detectBufferMedia(buffer);
                  const timestamp = Date.now();
                  const key = `telegram/${timestamp}_attachment.${ext}`;
                  const unsignedUrl = await this.r2Service.uploadFile(key, buffer, mime);
                  mediaUrl = this.mediaSign.signUrl(unsignedUrl);
                  this.logger.log(
                    `Tải và lưu media Telegram thành công lên R2: ${mediaUrl} (mime=${mime}, ext=${ext})`,
                  );
                } else {
                  this.logger.warn(`Tải media Telegram quá thời gian (timeout) hoặc buffer rỗng.`);
                }
              } catch (mediaErr) {
                this.logger.warn('Lỗi tải media Telegram:', mediaErr);
              }
            }

            this.logger.log(`Telegram Listener received message (isGroup=${isGroup}): sender=${senderName}, text=${text}, mediaUrl=${mediaUrl}`);

            await this.inboxService.receiveInboundMessage({
              tenantId: channel.tenantId,
              channelId: channel.id,
              platform: 'telegram',
              remoteCustomerUid: senderId,
              customerName: senderName,
              customerAvatar,
              content: text,
              mediaUrl,
              isGroup,
              groupId,
              groupTitle,
              groupAvatar: groupAvatarUrl,
            });
          } catch (e) {
            this.logger.error('Lỗi xử lý tin nhắn Telegram đến:', e);
          }
        })();
      }, new NewMessage({}));

      this.logger.log(`Đã kích hoạt bộ lắng nghe Telegram cho tài khoản: ${channel.name} (${channel.uid})`);
    } catch (err) {
      this.logger.error(`Lỗi khi khởi tạo bộ lắng nghe Telegram cho ${channel.name}:`, err);
      // Cleanup client hỏng khỏi map
      this.activeTelegramClients.delete(channel.id);
    }
  }

  // ───────────────────────── Auto-Reconnect ─────────────────────────

  /**
   * Khởi chạy bộ kiểm tra định kỳ: nếu client Telegram bị ngắt kết nối, tự động reconnect
   */
  private startAutoReconnect(): void {
    this.reconnectTimer = setInterval(async () => {
      for (const [channelId, client] of this.activeTelegramClients.entries()) {
        try {
          if (client.connected) continue;
        } catch {
          // client.connected throw → coi như mất kết nối
        }

        const meta = this.telegramChannelMeta.get(channelId);
        if (!meta) {
          this.activeTelegramClients.delete(channelId);
          continue;
        }

        this.logger.warn(`Telegram listener cho ${meta.name} (${meta.uid}) bị mất kết nối. Đang tự động reconnect...`);

        // Xóa client cũ trước khi tạo mới
        this.activeTelegramClients.delete(channelId);
        try { await client.disconnect(); } catch { /* ignore */ }

        // Tải lại channel từ DB để đảm bảo session mới nhất
        try {
          const freshChannel = await this.prisma.channel.findFirst({
            where: { id: channelId, isConnected: true },
          });
          if (freshChannel && freshChannel.encryptedToken) {
            await this.listenTelegramChannel(freshChannel);
            this.logger.log(`Auto-reconnect thành công cho ${meta.name}`);
          } else {
            this.telegramChannelMeta.delete(channelId);
            this.logger.warn(`Channel ${meta.name} không còn connected trong DB, bỏ qua reconnect.`);
          }
        } catch (reconnectErr) {
          this.logger.error(`Auto-reconnect thất bại cho ${meta.name}:`, reconnectErr);
        }
      }
    }, TELEGRAM_RECONNECT_INTERVAL_MS);
  }
}
