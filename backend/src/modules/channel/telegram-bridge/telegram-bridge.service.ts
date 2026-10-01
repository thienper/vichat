import { Injectable, Logger, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import * as QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';
import { QrSessionStatus, InitQrSessionResponseDto, QrSessionStatusResponseDto } from '../dto/qr-session.dto';
import { TelegramListenerService } from './telegram-listener.service';
import { RateLimitError, NonRetryableError } from '../../../infra/queue/rate-limit.error';

interface TelegramSession {
  sessionId: string;
  tenantId: string;
  status: QrSessionStatus;
  qrCode?: string;
  channel?: any;
  error?: string;
  expiresAt: number;
}

@Injectable()
export class TelegramBridgeService {
  private readonly logger = new Logger(TelegramBridgeService.name);
  private sessions = new Map<string, TelegramSession>();

  // Dùng Telegram Official App Credentials (api_id = 4 / api_hash) hỗ trợ auth.ExportLoginToken QR code
  private readonly apiId = Number(process.env.TELEGRAM_API_ID || '4');
  private readonly apiHash = process.env.TELEGRAM_API_HASH || '014b35b6184100b085b0d0572f9b5103';

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    private readonly mediaSign: MediaSignService,
    @Inject(forwardRef(() => TelegramListenerService))
    private readonly telegramListenerService: TelegramListenerService,
  ) {}

  /**
   * Khởi tạo phiên quét mã QR Telegram bằng GramJS (telegram package)
   */
  async startQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    const sessionId = uuidv4();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 phút

    const session: TelegramSession = {
      sessionId,
      tenantId,
      status: QrSessionStatus.INITIALIZING,
      expiresAt,
    };
    this.sessions.set(sessionId, session);

    const stringSession = new StringSession('');
    const client = new TelegramClient(stringSession, this.apiId, this.apiHash, {
      connectionRetries: 5,
      useWSS: true, // đồng bộ với listener — để downloadProfilePhoto tải avatar high-res không bị rác
    });

    // Chạy login Telegram QR ở background
    (async () => {
      try {
        await client.connect();

        const user = await client.signInUserWithQrCode(
          { apiId: this.apiId, apiHash: this.apiHash },
          {
            qrCode: async ({ token }) => {
              const tokenBase64Url = token
                .toString('base64')
                .replace(/\+/g, '-')
                .replace(/\//g, '_')
                .replace(/=+$/, '');
              const tgUrl = `tg://login?token=${tokenBase64Url}`;
              const qrDataUrl = await QRCode.toDataURL(tgUrl, { width: 280, margin: 2 });

              session.qrCode = qrDataUrl;
              if (session.status === QrSessionStatus.INITIALIZING) {
                session.status = QrSessionStatus.WAITING_SCAN;
              }
              this.logger.log(`Telegram QR Generated for session ${sessionId}`);
            },
            onError: (err: Error) => {
              this.logger.error(`Telegram QR callback error for session ${sessionId}:`, err);
              session.status = QrSessionStatus.FAILED;
              session.error = err?.message || 'Lỗi quét QR Telegram';
            },
          },
        );

        if (user) {
          session.status = QrSessionStatus.CONNECTING;
          await this.handleLoginSuccess(sessionId, tenantId, client, user);
        }
      } catch (err: any) {
        this.logger.error(`Telegram QR login failed for session ${sessionId}:`, err);
        if (session.status !== QrSessionStatus.CONNECTED) {
          session.status = QrSessionStatus.FAILED;
          session.error = err?.message || 'Quá trình đăng nhập Telegram thất bại';
        }
      }
    })();

    // Chờ tối đa 6 giây để nhận được QR code ban đầu
    let waited = 0;
    while (waited < 6000 && !session.qrCode && session.status === QrSessionStatus.INITIALIZING) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      waited += 300;
    }

    return {
      sessionId,
      qrCode: session.qrCode || '',
      status: session.status,
      expiresIn: 300,
    };
  }

  /**
   * Phân loại lỗi từ GramJS → RateLimitError | NonRetryableError | null.
   * Trả về null cho unknown error → caller giữ fallback behavior hiện tại
   * (vd: media null nhưng text bên dưới vẫn gửi được).
   *
   * GramJS error format phổ biến:
   * - `FLOOD_WAIT_<seconds>` — Telegram rate limit (seconds trong message +
   *   `err.seconds` do GramJS set). Throw RateLimitError để worker delay retry.
   * - `PEER_FLOOD`, `USER_DEACTIVATED`, `USER_IS_BLOCKED`, `PEER_ID_INVALID` —
   *   user-side error → không retry với target đó. NonRetryableError.
   * - `AUTH_KEY_INVALID`, `AUTH_KEY_UNREGISTERED`, `SESSION_REVOKED` — auth
   *   fail → mark channel disconnected. NonRetryableError(httpStatus=401).
   * - `PHOTO_INVALID`, `MEDIA_EMPTY`, `FILE_REFERENCE_*` — media sai format
   *   → retry sẽ fail lại như nhau. NonRetryableError.
   */
  private classifyTelegramError(err: any): RateLimitError | NonRetryableError | null {
    if (!err) return null;
    const msg = String(err?.message ?? err?.errorMessage ?? err ?? '');
    const seconds = Number(err?.seconds ?? 0);

    if (/FLOOD_WAIT/i.test(msg)) {
      // GramJS set err.seconds cho FloodWaitError (TS class riêng); fallback parse
      // từ message regex vì một số error chỉ expose raw string.
      const explicitSeconds = seconds > 0 ? seconds : (Number((msg.match(/FLOOD_WAIT_(\d+)/i) ?? [])[1]) || 60);
      return new RateLimitError(`Telegram flood wait (${explicitSeconds}s): ${msg}`, explicitSeconds);
    }
    if (/PEER_FLOOD|USER_DEACTIVATED|USER_IS_BLOCKED|PEER_ID_INVALID|CHAT_NOT_FOUND/i.test(msg)) {
      return new NonRetryableError(`Telegram user error: ${msg}`, 400);
    }
    if (/AUTH_KEY_INVALID|AUTH_KEY_UNREGISTERED|SESSION_REVOKED/i.test(msg)) {
      return new NonRetryableError(`Telegram auth error: ${msg}`, 401);
    }
    if (/PHOTO_INVALID|VIDEO_INVALID|FILE_REFERENCE_|MEDIA_EMPTY|MEDIA_INVALID/i.test(msg)) {
      return new NonRetryableError(`Telegram media error: ${msg}`, 400);
    }
    return null;
  }

  /**
   * Lấy trạng thái phiên quét QR Telegram
   */
  getSessionStatus(sessionId: string): QrSessionStatusResponseDto {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên đăng nhập Telegram');
    }

    if (Date.now() > session.expiresAt && session.status !== QrSessionStatus.CONNECTED) {
      session.status = QrSessionStatus.EXPIRED;
    }

    return {
      sessionId: session.sessionId,
      status: session.status,
      qrCode: session.qrCode,
      channel: session.channel,
      message: session.error,
    };
  }

  /**
   * Kiểm tra phiên Telegram có còn hợp lệ hay đã bị đăng xuất.
   * Ưu tiên kiểm tra qua active listener client để tránh tạo session xung đột.
   */
  async validateSession(sessionString: string, channelId?: string): Promise<boolean> {
    try {
      if (!sessionString) return false;

      // Ưu tiên kiểm tra active listener client (không tạo connection mới)
      if (channelId) {
        const activeClient = this.telegramListenerService.getActiveClient(channelId);
        if (activeClient) {
          return true; // Client đang connected và lắng nghe → session hợp lệ
        }
      }

      // Fallback: tạo client tạm để kiểm tra (chỉ khi chưa có active listener)
      const stringSession = new StringSession(sessionString);
      const client = new TelegramClient(stringSession, this.apiId, this.apiHash, {
        connectionRetries: 1,
      });

      await client.connect();
      const isAuthorized = await client.isUserAuthorized();
      await client.disconnect().catch(() => {});
      return isAuthorized;
    } catch (err) {
      this.logger.warn('Telegram session invalid / expired:', err);
      return false;
    }
  }

  /**
   * Gửi tin nhắn / hình ảnh / file tới người dùng/kênh Telegram.
   * Tái sử dụng active listener client để tránh xung đột session (nguyên nhân gốc lỗi mất nhận tin nhắn).
   * Trả về { success, remoteId } với remoteId = Message.id từ GramJS
   * response (cast về string). Dùng cho revokeMessage nếu thêm TelegramChannelBridge
   * .revokeMessage sau này.
   */
  async sendMessage(
    sessionString: string,
    peerId: string,
    content?: string,
    mediaUrl?: string,
    channelId?: string,
    replyToRemoteId?: string,
  ): Promise<{ success: boolean; remoteId?: string }> {
    try {
      if (!sessionString) return { success: false };

      // Ưu tiên tái sử dụng active listener client (KHÔNG tạo client mới)
      let client: TelegramClient | null = null;
      let isReusedClient = false;

      if (channelId) {
        client = this.telegramListenerService.getActiveClient(channelId);
        if (client) {
          isReusedClient = true;
          this.logger.log(`Tái sử dụng active listener client để gửi tin nhắn Telegram (channel=${channelId})`);
        }
      }

      // Fallback: tạo client tạm nếu chưa có listener (vd: channel vừa tạo)
      if (!client) {
        this.logger.warn(`Không tìm thấy active listener client cho channel ${channelId}, tạo client tạm để gửi...`);
        const stringSession = new StringSession(sessionString);
        client = new TelegramClient(stringSession, this.apiId, this.apiHash, {
          connectionRetries: 3,
        });
        await client.connect();
      }

      // Xác định peerId thực gửi: strip prefix group_/user_ và resolve entity đúng loại
      const isGroup = peerId.startsWith('group_');
      const cleanId = peerId.replace(/^(group_|user_)/, '');
      // GramJS nhận entity: với supergroup/channel dùng BigInt; với chat group thông thường dùng số âm (-id).
      // Tuy nhiên sendMessage với peerId là chuỗi số GramJS tự resolve được qua InputPeer cache.
      const resolvedPeer = cleanId;

      const replyToMsgId = replyToRemoteId ? parseInt(replyToRemoteId, 10) : undefined;
      const replyOptions = replyToMsgId && !isNaN(replyToMsgId) ? { replyTo: replyToMsgId } : {};

      this.logger.log(`[TG-SEND] peerId="${peerId}" → cleanId="${cleanId}" isGroup=${isGroup} replyTo=${replyToMsgId ?? 'none'}`);

      let lastMessageId: string | undefined;

      if (mediaUrl) {
        // Gửi ảnh media
        // Throw classified errors để outer catch propagate tới
        // OutboundProcessor. Unknown → giữ null (current behavior) cho UX cũ.
        const mediaMsg = await client.sendFile(resolvedPeer, { file: mediaUrl, caption: content || '', ...replyOptions }).catch((err) => {
          this.logger.warn(`[TG-SEND] sendFile error: ${err?.message || err}`);
          const classified = this.classifyTelegramError(err);
          if (classified) throw classified;
          return null;
        });
        if (mediaMsg && mediaMsg.id != null) lastMessageId = String(mediaMsg.id);

        // Nếu có văn bản đi kèm, luôn gửi thêm tin nhắn văn bản độc lập để đảm bảo Telegram luôn nhận đủ 100% nội dung sản phẩm
        if (content && content.trim()) {
          const textMsg = await client.sendMessage(resolvedPeer, { message: content, ...replyOptions }).catch((err) => {
            this.logger.warn(`[TG-SEND] sendMessage content error: ${err?.message || err}`);
            const classified = this.classifyTelegramError(err);
            if (classified) throw classified;
            return null;
          });
          // Ưu tiên text message ID (user đọc cái này trước).
          if (textMsg && textMsg.id != null) lastMessageId = String(textMsg.id);
        }
      } else if (content) {
        const textMsg = await client.sendMessage(resolvedPeer, { message: content, ...replyOptions });
        if (textMsg && textMsg.id != null) lastMessageId = String(textMsg.id);
      }

      // CHỈ disconnect nếu là client tạm (không phải listener client)
      if (!isReusedClient) {
        await client.disconnect().catch(() => {});
      }

      return { success: true, remoteId: lastMessageId };
    } catch (err) {
      // Classified errors (RateLimitError / NonRetryableError) đã bubble
      // từ inner .catch. Propagate nguyên xi để OutboundProcessor phân loại retry.
      // Unknown errors → log + rethrow để worker retry exponential backoff.
      if (err instanceof RateLimitError) {
        this.logger.warn(`[TG-SEND] Propagating rate-limit to OutboundProcessor: ${err.message}`);
        throw err;
      }
      if (err instanceof NonRetryableError) {
        this.logger.warn(`[TG-SEND] Propagating non-retryable to OutboundProcessor: ${err.message}`);
        // Auth errors → mark channel disconnected (caller xử lý thêm UI reconnect).
        if (channelId && err.httpStatus === 401) {
          await this.prisma.channel.update({
            where: { id: channelId },
            data: { isConnected: false },
          }).catch(() => {});
        }
        throw err;
      }
      this.logger.error(`Failed to send Telegram message to ${peerId}:`, err);
      throw err;
    }
  }

  /**
   * Xử lý khi Telegram đăng nhập thành công -> lưu session & thông tin tài khoản vào DB
   */
  private async handleLoginSuccess(
    sessionId: string,
    tenantId: string,
    client: TelegramClient,
    user: any,
  ) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    try {
      const sessionString = client.session.save() as unknown as string;
      const me: any = await client.getMe().catch(() => user);

      const uid = String(me?.id || user?.id || `tele_${Date.now()}`);
      const firstName = me?.firstName || user?.firstName || '';
      const lastName = me?.lastName || user?.lastName || '';
      const username = me?.username || user?.username || '';
      const phone = me?.phone || user?.phone || '';

      const fullName = [firstName, lastName].filter(Boolean).join(' ');
      const name = fullName || (username ? `@${username}` : phone) || 'Tài khoản Telegram';

      // ── Chặn liên kết trùng: nếu tài khoản Telegram này đã được liên kết và
      // đang isConnected trong tenant → từ chối, không ghi đè session cũ.
      const existingChannel = await this.prisma.channel.findFirst({
        where: { tenantId, platform: 'telegram', uid, isConnected: true },
        select: { id: true, name: true },
      });
      if (existingChannel) {
        this.logger.warn(
          `[TG-LINK] Tài khoản Telegram "${name}" (uid=${uid}) đã được liên kết (channel="${existingChannel.name}", id=${existingChannel.id}). Từ chối liên kết trùng.`,
        );
        session.status = QrSessionStatus.FAILED;
        session.error = `Tài khoản Telegram "${name}" đã được liên kết trước đó bởi kênh "${existingChannel.name}". Vui lòng ngắt kết nối kênh cũ trước khi liên kết lại.`;
        await client.disconnect().catch(() => {});
        return;
      }

      // Lưu/Cập nhật kênh Telegram vào DB
      const channel = await this.prisma.channel.upsert({
        where: {
          tenantId_platform_uid: {
            tenantId,
            platform: 'telegram',
            uid,
          },
        },
        update: {
          name,
          encryptedToken: sessionString,
          isConnected: true,
          updatedAt: new Date(),
        },
        create: {
          tenantId,
          platform: 'telegram',
          uid,
          name,
          encryptedToken: sessionString,
          isConnected: true,
        },
      });

      session.status = QrSessionStatus.CONNECTED;
      session.channel = channel;
      this.logger.log(`Telegram channel connected successfully: ${name} (${uid})`);

      // Luôn (lấy lại) avatar tại login — client đang authenticated, cache entity đầy đủ, đáng tin cậy nhất.
      // Dùng strippedThumb nên nhanh + không phụ thuộc transport. LUÔN chạy để overwrite avatar rác cũ.
      this.persistTelegramChannelAvatar(client, channel.id, name).catch((err) =>
        this.logger.warn(`persistTelegramChannelAvatar lỗi: ${err?.message || err}`),
      );

      // Tự động bật bộ lắng nghe tin nhắn cho kênh vừa kết nối thành công
      this.telegramListenerService.listenTelegramChannel(channel).catch((err) => {
        this.logger.error(`Lỗi khi khởi chạy listener cho kênh Telegram ${name}:`, err);
      });
    } catch (err) {
      this.logger.error(`Error saving Telegram channel for session ${sessionId}:`, err);
      session.status = QrSessionStatus.FAILED;
      session.error = 'Không thể lưu thông tin kênh Telegram vào cơ sở dữ liệu';
    }
  }

  /**
   * Tải avatar của chính tài khoản Telegram (channel avatar) tại thời điểm login → upload R2
   * → lưu channel.avatarUrl. Dùng cho avatar outbound + account selector.
   * Log chi tiết từng bước (tiền tố [TG-AVATAR][login]) để dễ chẩn đoán.
   */
  private async persistTelegramChannelAvatar(
    client: TelegramClient,
    channelId: string,
    channelName: string,
  ): Promise<void> {
    try {
      const me: any = await Promise.race([
        client.getMe(),
        new Promise((r) => setTimeout(() => r(null), 5000)),
      ]);
      this.logger.log(`[TG-AVATAR][login] getMe() cho "${channelName}" → có photo: ${me ? !!me.photo : 'no-me'}`);
      if (!me?.photo) {
        this.logger.warn(`[TG-AVATAR][login] Tài khoản "${channelName}" chưa đặt ảnh đại diện (me.photo rỗng).`);
        return;
      }
      // Dùng helper chung đa lớp dự phòng (downloadProfilePhoto + strippedThumb) của TelegramListenerService.
      const buffer = await this.telegramListenerService.downloadTelegramAvatar(client, me);
      if (buffer) {
        const key = `telegram/channel_avatar_${channelId}.jpg`;
        const unsignedUrl = await this.r2Service.uploadFile(key, buffer, 'image/jpeg');
        // Sign URL với TTL dài (7 ngày) vì avatar channel ít đổi + browser cache
        const url = this.mediaSign.signUrl(unsignedUrl, 7 * 24 * 3600);
        await this.prisma.channel.update({ where: { id: channelId }, data: { avatarUrl: url } });
        this.logger.log(`[TG-AVATAR][login] Đã lưu avatar channel "${channelName}": ${url}`);
      } else {
        this.logger.warn(`[TG-AVATAR][login] Không tải được avatar channel "${channelName}" (download rác + không có strippedThumb).`);
      }
    } catch (err: any) {
      this.logger.warn(`[TG-AVATAR][login] Lỗi fetch avatar channel "${channelName}": ${err?.message || err}`);
    }
  }
}
