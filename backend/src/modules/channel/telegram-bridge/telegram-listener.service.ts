import { Injectable, Logger, OnModuleInit, Inject, forwardRef, Optional } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import { TelegramClient, Api } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { NewMessage, Raw } from 'telegram/events';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { InboxService } from '../../inbox/inbox.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { WEBHOOK_INGEST_QUEUE, WEBHOOK_JOB } from '../../../infra/queue/queue.constants';

/** Khoảng thời gian kiểm tra kết nối Telegram và tự động reconnect (ms) */
const TELEGRAM_RECONNECT_INTERVAL_MS = 30_000;

/**
 * Engine của Telegram listener: GramJS client connection, auto-reconnect, avatar
 * download đa lớp dự phòng, media MIME sniffing. Di dời nguyên văn từ
 * ChannelListenerService (Stage B) — logic không đổi.
 */
@Injectable()
export class TelegramListenerService implements OnModuleInit {
  private readonly logger = new Logger(TelegramListenerService.name);
  private activeTelegramClients = new Map<string, TelegramClient>();
  /** Lưu thông tin channel để hỗ trợ auto-reconnect */
  private telegramChannelMeta = new Map<string, { tenantId: string; name: string; uid: string; encryptedToken: string }>();
  private reconnectTimer: ReturnType<typeof setInterval> | null = null;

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
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    /**
     * Emit message_status 'read' khi nhận
     * UpdateReadHistoryOutbox (PM) hoặc UpdateReadChannelOutbox (group) từ Telegram.
     * forwardRef tránh circular dep ChannelModule ↔ InboxModule.
     */
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
    /**
     * Webhook-ingest queue. Listener enqueue thay vì gọi
     * trực tiếp inboxService.receiveInboundMessage — restart-safe + retry/DLQ.
     */
    @Optional() @InjectQueue(WEBHOOK_INGEST_QUEUE) private readonly webhookQueue?: Queue,
  ) { }

  /**
   * BULLMQ_ENABLED=false → gọi sync (legacy fallback).
   */
  private get bullmqEnabled(): boolean {
    return this.configService.get<string>('BULLMQ_ENABLED', 'true') === 'true' && !!this.webhookQueue;
  }

  onModuleInit(): void {
    this.startAutoReconnect();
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
   * Xử lý read receipt từ Telegram
   * (UpdateReadHistoryOutbox cho PM, UpdateReadChannelOutbox cho group).
   *
   * Map `maxId` (Telegram message id) → DB Message row → update status='read'
   * + readAt + deliveredAt timestamps → emit WS `message_status`.
   *
   * 'sent' đã imply 'delivered' cho Telegram (GramJS sendMessage ack = đã tới
   * Telegram server), nên đây là chuyển trạng thái từ 'sent' (hoặc 'delivered'
   * nếu trước đó có handler) lên 'read' — KHÔNG có 'delivered' event riêng.
   *
   * Idempotent: skip nếu status đã là 'read'.
   */
  async handleTelegramReadReceipt(channel: any, remoteId: string): Promise<void> {
    if (!remoteId) return;
    try {
      const msg = await this.inboxService.findOutboundMessageByRemoteId(
        channel.tenantId,
        'telegram',
        remoteId,
      );
      if (!msg) return;
      if (msg.status === 'read') return;
      const now = new Date();
      await this.prisma.message.update({
        where: { id: msg.id },
        data: {
          status: 'read',
          readAt: now,
          // Set deliveredAt = readAt nếu trước đó chỉ ở 'sent' để query
          // "đã delivered" không bỏ sót.
          deliveredAt: now,
        },
      });
      this.inboxGateway.emitMessageStatus(channel.tenantId, {
        messageId: msg.id,
        conversationId: msg.conversationId,
        status: 'read',
      });
    } catch (err) {
      this.logger.warn(
        `[Telegram Listener] handleTelegramReadReceipt error (remoteId=${remoteId}): ${err instanceof Error ? err.message : err}`,
      );
    }
  }

  /**
   * Dừng listener Telegram cho channel và đăng xuất phiên (khi xóa kênh, disconnect, v.v.)
   */
  async stopTelegramListener(channelId: string): Promise<void> {
    const client = this.activeTelegramClients.get(channelId);
    if (client) {
      try {
        // Gọi logOut trên Telegram server để hủy session string
        if (typeof (client as any).logOut === 'function') {
          await (client as any).logOut().catch(() => {});
        }
      } catch {
        // ignore logout error
      }
      try {
        await client.disconnect();
      } catch {
        // Bỏ qua lỗi disconnect
      }
      this.activeTelegramClients.delete(channelId);
      this.telegramChannelMeta.delete(channelId);
      this.logger.log(`Đã dừng và đăng xuất listener Telegram cho channel ${channelId}`);
    }
  }

  // ───────────────────────── Backfill Avatar khách cũ ─────────────────────────

  /** Backfill avatar Telegram qua downloadProfilePhoto → upload R2 */
  async backfillAvatars(): Promise<void> {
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
    const header = Buffer.from(TelegramListenerService.STRIPPED_JPEG_HEADER); // copy để patch không mutate hằng số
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
            if (!message) return;

            // Kiểm tra channel còn tồn tại và còn kết nối trong DB không (tránh listener zombie)
            const activeChannel = await this.prisma.channel.findFirst({
              where: { id: channel.id, isConnected: true },
              select: { id: true, receiveMessages: true },
            });
            if (!activeChannel || !activeChannel.receiveMessages) {
              return;
            }

            const isSelf = !!message.out;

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

            // Nếu là chat riêng 1-1 mà user tự gửi cho chính mình ("Saved Messages" trên Telegram) → bỏ qua
            if (!isGroup && isSelf) {
              const targetUserId = String(message.peerId?.userId || message.chatId || '');
              if (targetUserId === String(channel.uid)) {
                return;
              }
            }

            // Xác định remoteCustomerUid và thông tin customer:
            // - Khi isSelf=false (inbound): khách là người gửi (senderId)
            // - Khi isSelf=true (outbound 1-1): khách là người nhận (message.peerId.userId / message.chatId)
            // - Khi isSelf=true (outbound nhóm): remoteCustomerUid là channel.uid
            let remoteCustomerUid = '';
            let customerName = '';
            let customerAvatar: string | undefined;

            if (isSelf) {
              if (isGroup) {
                remoteCustomerUid = String(channel.uid);
                customerName = channel.name;
                customerAvatar = channel.avatarUrl || undefined;
              } else {
                remoteCustomerUid = String(message.peerId?.userId || message.chatId || 'tele_user');

                // 1. Check DB customer trước
                try {
                  const existingCustomer = await this.prisma.customer.findFirst({
                    where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: remoteCustomerUid },
                  });
                  if (existingCustomer?.name && !existingCustomer.name.startsWith('Khách Telegram')) {
                    customerName = existingCustomer.name;
                  }
                  if (existingCustomer?.avatarUrl) {
                    customerAvatar = existingCustomer.avatarUrl;
                  }
                } catch {
                  // ignore DB lookup error
                }

                // 2. Fallback: lấy thông tin người nhận từ Telegram
                if ((!customerName || !customerAvatar) && remoteCustomerUid && /^\d+$/.test(remoteCustomerUid)) {
                  try {
                    const peer = message.peerId || BigInt(remoteCustomerUid);
                    const entityPromise = client.getEntity(peer);
                    const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
                    const entity: any = await Promise.race([entityPromise, timeoutPromise]);
                    if (entity) {
                      if (!customerName) {
                        const fullName = [entity.firstName, entity.lastName].filter(Boolean).join(' ').trim();
                        customerName = fullName || entity.username || '';
                      }
                      if (!customerAvatar) {
                        const photoBuffer = await this.downloadTelegramAvatar(client, entity);
                        if (photoBuffer) {
                          const key = `telegram/avatar_${remoteCustomerUid}.jpg`;
                          const unsignedUrl = await this.r2Service.uploadFile(key, photoBuffer, 'image/jpeg');
                          customerAvatar = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
                          try {
                            await this.prisma.customer.updateMany({
                              where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: remoteCustomerUid },
                              data: { avatarUrl: customerAvatar },
                            });
                          } catch {}
                        }
                      }
                    }
                  } catch {
                    // ignore getEntity error
                  }
                }
                if (!customerName) customerName = `Khách Telegram ${remoteCustomerUid}`;
              }
            } else {
              // Inbound: người gửi là khách
              remoteCustomerUid = String(message.senderId || message.peerId?.userId || 'tele_user');
              let sender: any = null;

              // Lấy thông tin người gửi với timeout an toàn 3 giây
              try {
                const senderPromise = message.getSender();
                const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
                sender = await Promise.race([senderPromise, timeoutPromise]);
                if (sender) {
                  const fullName = [sender.firstName, sender.lastName].filter(Boolean).join(' ').trim();
                  customerName = fullName || sender.username || '';
                }
              } catch (e) {
                // Ignore error fallback senderName
              }

              // Backfill tên từ DB nếu sender chưa có firstName/lastName/username
              if (!customerName && remoteCustomerUid) {
                try {
                  const existingCustomer = await this.prisma.customer.findFirst({
                    where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: remoteCustomerUid },
                  });
                  if (existingCustomer?.name && !existingCustomer.name.startsWith('Khách Telegram')) {
                    customerName = existingCustomer.name;
                  }
                } catch {
                  // ignore DB lookup error
                }
              }
              if (!customerName) customerName = `Khách Telegram ${remoteCustomerUid}`;

              // Resolve avatar người gửi Telegram
              try {
                const existingCustomer = await this.prisma.customer.findFirst({
                  where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: remoteCustomerUid },
                });
                if (existingCustomer?.avatarUrl) customerAvatar = existingCustomer.avatarUrl;
              } catch {
                // ignore DB lookup error
              }
              if (!customerAvatar && remoteCustomerUid && /^\d+$/.test(remoteCustomerUid)) {
                try {
                  const photoBuffer = await this.downloadTelegramAvatar(client, sender || BigInt(remoteCustomerUid));
                  if (photoBuffer) {
                    const key = `telegram/avatar_${remoteCustomerUid}.jpg`;
                    const unsignedUrl = await this.r2Service.uploadFile(key, photoBuffer, 'image/jpeg');
                    customerAvatar = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
                    this.logger.log(`[TG-AVATAR] Đã lưu avatar sender ${remoteCustomerUid}: ${customerAvatar}`);

                    try {
                      await this.prisma.customer.updateMany({
                        where: { tenantId: channel.tenantId, platform: 'telegram', remoteId: remoteCustomerUid },
                        data: { avatarUrl: customerAvatar },
                      });
                    } catch {
                      // ignore
                    }
                  }
                } catch (avatarErr: any) {
                  this.logger.warn(`[TG-AVATAR] Lỗi xử lý avatar sender ${remoteCustomerUid}: ${avatarErr?.message || avatarErr}`);
                }
              }
            }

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

            const direction: 'inbound' | 'outbound' = isSelf ? 'outbound' : 'inbound';
            this.logger.log(`Telegram Listener [${direction}] (isGroup=${isGroup}): customer=${customerName}, text=${text}, mediaUrl=${mediaUrl}`);

            // Enqueue prepared payload vào webhook-ingest queue.
            // Worker (WebhookProcessor.handleTelegramEvent) sẽ gọi
            // inboxService.receiveInboundMessage với payload đã chuẩn bị.
            const tgReplyToRemoteId = (message as any)?.replyTo?.replyToMsgId
              ? String((message as any).replyTo.replyToMsgId)
              : (message as any)?.replyToMsgId
                ? String((message as any).replyToMsgId)
                : undefined;

            const mainPayload = {
              tenantId: channel.tenantId,
              channelId: channel.id,
              platform: 'telegram' as const,
              remoteCustomerUid,
              customerName,
              customerAvatar,
              content: text,
              mediaUrl,
              isGroup,
              groupId,
              groupTitle,
              groupAvatar: groupAvatarUrl,
              direction,
              remoteMessageId: message.id != null ? String(message.id) : undefined,
              replyToRemoteId: tgReplyToRemoteId,
            };

            if (this.bullmqEnabled && this.webhookQueue) {
              try {
                await this.webhookQueue.add(
                  WEBHOOK_JOB.PROCESS_TG_EVENT,
                  mainPayload,
                  {
                    // Deterministic jobId từ GramJS message.id (stable
                    // per-platform, không thay đổi qua các version như Zalo).
                    // Dedup nếu cùng event bị enqueue 2 lần (GramJS resync, server
                    // restart giữa enqueue, manual replay).
                    jobId: `tg-in-${channel.id}-${message.id ?? 'no-id'}`,
                  },
                );
              } catch (queueErr: unknown) {
                // Phân biệt JobExistsError (dedup thành công → skip)
                // vs lỗi queue (Redis down → fallback inline để không mất message).
                const errMsg = queueErr instanceof Error ? queueErr.message : String(queueErr);
                if (queueErr && typeof queueErr === 'object' && 'name' in queueErr && (queueErr as { name: string }).name === 'JobExistsError') {
                  this.logger.debug?.(`[Telegram Listener] Duplicate job skipped (dedup): ${errMsg}`);
                  return;
                }
                this.logger.error(
                  `[Telegram Listener] Queue add failed, falling back to sync: ${errMsg}`,
                );
                await this.inboxService.receiveInboundMessage(mainPayload);
              }
            } else {
              // Fallback (BULLMQ_ENABLED=false): gọi sync — risk mất message khi restart.
              this.logger.warn(
                `[Telegram Listener] BULLMQ_ENABLED=false — gọi receiveInboundMessage sync cho ${mainPayload.remoteCustomerUid}.`,
              );
              await this.inboxService.receiveInboundMessage(mainPayload);
            }

            // ── Mirror conversation: nếu sender cũng có channel Telegram trong
            // cùng tenant (chỉ chat riêng 1-1, không group) → tạo outbound
            // conversation dưới kênh sender để cả 2 bên đều thấy cuộc trò chuyện.
            // Chỉ chạy khi inbound (!isSelf).
            if (!isGroup && !isSelf && remoteCustomerUid && /^\d+$/.test(remoteCustomerUid)) {
              try {
                const senderChannel = await this.prisma.channel.findFirst({
                  where: {
                    tenantId: channel.tenantId,
                    platform: 'telegram',
                    uid: remoteCustomerUid,
                    isConnected: true,
                    id: { not: channel.id },
                  },
                  select: { id: true, uid: true, name: true },
                });
                if (senderChannel) {
                  this.logger.log(
                    `[TG-MIRROR] Sender "${customerName}" cũng có channel "${senderChannel.name}" trong tenant → tạo outbound mirror.`,
                  );
                  const mirrorPayload = {
                    tenantId: channel.tenantId,
                    channelId: senderChannel.id,
                    platform: 'telegram' as const,
                    remoteCustomerUid: channel.uid,
                    customerName: channel.name,
                    content: text,
                    mediaUrl,
                    direction: 'outbound' as const,
                  };
                  if (this.bullmqEnabled && this.webhookQueue) {
                    try {
                      await this.webhookQueue.add(
                        WEBHOOK_JOB.PROCESS_TG_EVENT,
                        mirrorPayload,
                        {
                          // Mirror dùng senderChannel.id (khác channel —
                          // gắn vào channel của staff, không phải customer channel)
                          // + cùng message.id. jobId riêng biệt với main để 2 worker
                          // job có thể chạy độc lập.
                          jobId: `tg-in-mirror-${senderChannel.id}-${message.id ?? 'no-id'}`,
                        },
                      );
                    } catch (queueErr: unknown) {
                      // Xem comment ở main handler trên.
                      const errMsg = queueErr instanceof Error ? queueErr.message : String(queueErr);
                      if (queueErr && typeof queueErr === 'object' && 'name' in queueErr && (queueErr as { name: string }).name === 'JobExistsError') {
                        this.logger.debug?.(`[Telegram Listener] Mirror duplicate job skipped: ${errMsg}`);
                        return;
                      }
                      this.logger.error(
                        `[Telegram Listener] Mirror queue add failed, falling back to sync: ${errMsg}`,
                      );
                      await this.inboxService.receiveInboundMessage(mirrorPayload);
                    }
                  } else {
                    await this.inboxService.receiveInboundMessage(mirrorPayload);
                  }
                }
              } catch (mirrorErr: unknown) {
                const errMsg = mirrorErr instanceof Error ? mirrorErr.message : String(mirrorErr);
                this.logger.warn(`[TG-MIRROR] Lỗi tạo mirror conversation: ${errMsg}`);
              }
            }
          } catch (e) {
            this.logger.error('Lỗi xử lý tin nhắn Telegram đến:', e);
          }
        })();
      }, new NewMessage({}));

      // ─────────────────── Telegram read receipts ───────────────────
      // GramJS event:
      //   - UpdateReadHistoryOutbox: ai đó đọc tin mình gửi trong PM (peer = userId).
      //   - UpdateReadChannelOutbox: ai đó đọc tin mình gửi trong group/channel.
      // 'sent' đã imply 'delivered' cho TG (GramJS sendMessage ack = đã tới TG server),
      // nên chỉ wire 'read'. UpdateReadHistoryInbox / UpdateReadChannelInbox bỏ qua
      // vì đó là "mình đọc inbox" (FE-driven), không phải receipt từ người khác.
      client.addEventHandler(async (update: any) => {
        try {
          let maxId: number | undefined;
          if (update instanceof Api.UpdateReadHistoryOutbox) {
            maxId = update.maxId;
          } else if (update instanceof Api.UpdateReadChannelOutbox) {
            maxId = update.maxId;
          } else {
            return;
          }
          if (maxId == null) return;
          await this.handleTelegramReadReceipt(channel, String(maxId));
        } catch (err) {
          this.logger.warn(
            `[Telegram Listener] read receipt error: ${err instanceof Error ? err.message : err}`,
          );
        }
      }, new Raw({}));

      this.logger.log(`Đã kích hoạt bộ lắng nghe Telegram cho tài khoản: ${channel.name} (${channel.uid})`);
    } catch (err) {
      this.logger.error(`Lỗi khi khởi tạo bộ lắng nghe Telegram cho ${channel.name}:`, err);
      // Cleanup client hỏng khỏi map và đánh dấu disconnected trong DB
      this.activeTelegramClients.delete(channel.id);
      this.telegramChannelMeta.delete(channel.id);
      await this.prisma.channel.update({
        where: { id: channel.id },
        data: { isConnected: false },
      }).catch(() => {});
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
