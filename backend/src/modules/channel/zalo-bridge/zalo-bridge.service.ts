import { Injectable, Logger, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { Zalo, LoginQRCallbackEventType, ThreadType } from 'zca-js';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../../../infra/prisma.service';
import { QrSessionStatus, InitQrSessionResponseDto, QrSessionStatusResponseDto } from '../dto/qr-session.dto';
import { ZaloListenerService } from './zalo-listener.service';
import { RateLimitError, NonRetryableError } from '../../../infra/queue/rate-limit.error';

interface ZaloSession {
  sessionId: string;
  tenantId: string;
  status: QrSessionStatus;
  qrCode?: string;
  channel?: any;
  error?: string;
  expiresAt: number;
  credentials?: {
    cookie: any;
    imei: string;
    userAgent: string;
  };
}

/**
 * Trích xuất kích thước thực tế (width, height) từ Buffer hình ảnh PNG/JPEG/GIF/WEBP
 */
function getImageDimensions(buffer: Buffer): { width: number; height: number } {
  try {
    // PNG
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      if (width > 0 && height > 0) return { width, height };
    }

    // GIF
    if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
      const width = buffer.readUInt16LE(6);
      const height = buffer.readUInt16LE(8);
      if (width > 0 && height > 0) return { width, height };
    }

    // JPEG
    if (buffer[0] === 0xff && buffer[1] === 0xd8) {
      let offset = 2;
      while (offset < buffer.length - 8) {
        const marker = buffer.readUInt16BE(offset);
        if (marker >= 0xffc0 && marker <= 0xffc3) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);
          if (width > 0 && height > 0) return { width, height };
        }
        if ((marker & 0xff00) !== 0xff00) break;
        const length = buffer.readUInt16BE(offset + 2);
        offset += 2 + length;
      }
    }

    // WEBP
    if (
      buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
    ) {
      if (buffer[12] === 0x56 && buffer[13] === 0x50 && buffer[14] === 0x38 && buffer[15] === 0x58) {
        const width = 1 + (buffer[24] | (buffer[25] << 8) | (buffer[26] << 16));
        const height = 1 + (buffer[27] | (buffer[28] << 8) | (buffer[29] << 16));
        if (width > 0 && height > 0) return { width, height };
      }
    }
  } catch (err) {
    // Ignore parse error fallback to standard 16:9
  }
  return { width: 1200, height: 675 };
}

@Injectable()
export class ZaloBridgeService {
  private readonly logger = new Logger(ZaloBridgeService.name);
  private sessions = new Map<string, ZaloSession>();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => ZaloListenerService))
    private readonly zaloListenerService: ZaloListenerService,
  ) {}

  /**
   * Phân loại lỗi Zalo trả về từ zca-js → RateLimitError | NonRetryableError | null.
   * Trả về null cho unknown error → caller giữ fallback behavior hiện tại.
   *
   * Reference zca-js error codes (đã xác minh qua thực tế):
   * - error_code = -201: gửi quá nhiều tin / quota — rate limit.
   * - error_code = -801: spam detection — rate limit.
   * - error_code = -100: chưa đăng nhập / session invalid.
   * - error_code = -118: user not found / bị block — không retry với target đó.
   *
   * Một số lỗi có thể ném ở dạng string (vd: "ZaloServerError: ...") nên cũng
   * match bằng regex cho chắc.
   */
  private classifyZaloError(err: any): RateLimitError | NonRetryableError | null {
    if (!err) return null;
    const code = Number(err?.error_code ?? err?.data?.error_code ?? err?.code ?? 0);
    const msg = String(err?.message ?? err?.data?.message ?? err ?? '');

    if (code === -201 || code === -801 || /quota|spam|đang gửi quá nhanh|quá nhiều|too many/i.test(msg)) {
      // Zalo rate limit — không có Retry-After header chuẩn, default 60s.
      return new RateLimitError(`Zalo rate limit (code=${code}): ${msg}`, 60);
    }
    if (code === -100 || /not logged in|session expired|invalid cookie|unauthorized|chưa đăng nhập/i.test(msg)) {
      return new NonRetryableError(`Zalo auth expired (code=${code}): ${msg}`, 401);
    }
    if (code === -118 || /user not found|blocked|friended|not_friend|not found/i.test(msg)) {
      return new NonRetryableError(`Zalo user error (code=${code}): ${msg}`, 400);
    }
    return null;
  }

  /**
   * Lấy active Zalo API instance cho channelId (dùng cho revoke/undo)
   */
  getActiveApi(channelId: string): any | null {
    return this.zaloListenerService.getActiveZaloApi(channelId);
  }

  /**
   * Gửi hiệu ứng đang nhập tin nhắn (Typing Indicator) trực tiếp ra Zalo thực tế
   */
  async sendTyping(channelId: string, threadId: string): Promise<boolean> {
    try {
      const api = this.getActiveApi(channelId);
      if (!api || typeof api.sendTypingEvent !== 'function') return false;

      const isGroup = threadId.startsWith('group_');
      const cleanThreadId = threadId.replace(/^group_|^user_/, '');
      const threadType = isGroup ? ThreadType.Group : ThreadType.User;

      await api.sendTypingEvent(cleanThreadId, threadType);
      this.logger.log(`[Zalo Typing] Sent real typing indicator to thread ${cleanThreadId} (group=${isGroup}) on channel ${channelId}`);
      return true;
    } catch (err: any) {
      this.logger.warn(`[Zalo Typing] Failed to send typing indicator to ${threadId}: ${err?.message || err}`);
      return false;
    }
  }

  /**
   * Khởi tạo phiên quét mã QR Zalo bằng zca-js
   */
  async startQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    const sessionId = uuidv4();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 phút

    const session: ZaloSession = {
      sessionId,
      tenantId,
      status: QrSessionStatus.INITIALIZING,
      expiresAt,
    };
    this.sessions.set(sessionId, session);

    const zalo = new Zalo({ selfListen: true } as any);

    // Chạy loginQR ở background
    zalo
      .loginQR(
        {
          userAgent:
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
        },
        (evt) => {
          this.handleQrCallback(sessionId, evt);
        },
      )
      .then(async (api) => {
        await this.handleLoginSuccess(sessionId, tenantId, api);
      })
      .catch((err) => {
        this.logger.error(`Zalo QR login failed for session ${sessionId}:`, err);
        const current = this.sessions.get(sessionId);
        if (current && current.status !== QrSessionStatus.CONNECTED) {
          current.status = QrSessionStatus.FAILED;
          current.error = err?.message || 'Quá trình đăng nhập Zalo thất bại';
        }
      });

    // Chờ tối đa 6 giây để nhận được QR code ban đầu từ callback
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
   * Lấy trạng thái phiên quét QR Zalo
   */
  getSessionStatus(sessionId: string): QrSessionStatusResponseDto {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new NotFoundException('Không tìm thấy phiên đăng nhập Zalo');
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
   * Kiểm tra phiên đăng nhập Zalo lưu trong DB còn hiệu lực hay không.
   * Ưu tiên kiểm tra qua active listener API để tránh tạo session xung đột.
   */
  async validateSession(encryptedCookie: string, channelId?: string): Promise<boolean> {
    try {
      if (!encryptedCookie) return false;

      // Ưu tiên kiểm tra active listener API (không tạo login session mới)
      if (channelId) {
        const activeApi = this.zaloListenerService.getActiveZaloApi(channelId);
        if (activeApi) {
          return true; // Listener đang hoạt động → session hợp lệ
        }
      }

      // Fallback: tạo login session mới để kiểm tra (chỉ khi chưa có listener)
      const creds = JSON.parse(encryptedCookie);
      if (!creds || !creds.cookie) return false;

      const zalo = new Zalo({ selfListen: true } as any);
      const api = await zalo.login({
        cookie: creds.cookie,
        imei: creds.imei,
        userAgent: creds.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
      });

      if (api && typeof (api as any).fetchAccountInfo === 'function') {
        const info = await (api as any).fetchAccountInfo().catch(() => null);
        return !!(info?.profile || info);
      }
      return true;
    } catch (err) {
      this.logger.warn('Zalo session invalid / expired:', err);
      return false;
    }
  }

  /**
   * Gửi tin nhắn / hình ảnh / đính kèm tới người dùng Zalo.
   * Tái sử dụng active listener API để tránh xung đột session (giống Telegram fix).
   * Trả về { success, remoteId } với remoteId = msgId từ Zalo response
   * — dùng cho revokeMessage (ZaloChannelBridge.revokeMessage gọi api.undo).
   */
  async sendMessage(
    encryptedCookie: string,
    threadId: string,
    content?: string,
    mediaUrl?: string,
    channelId?: string,
    replyToRemoteId?: string,
    replyToDetails?: { content?: string; senderUid?: string; ts?: number },
    zaloQuoteData?: Record<string, any>,
  ): Promise<{ success: boolean; remoteId?: string }> {
    try {
      if (!encryptedCookie) return { success: false };
      const creds = JSON.parse(encryptedCookie);
      if (!creds || !creds.cookie) return { success: false };

      // Ưu tiên tái sử dụng active Zalo API từ listener
      let api: any = null;
      if (channelId) {
        api = this.zaloListenerService.getActiveZaloApi(channelId);
        if (api) {
          this.logger.log(`Tái sử dụng active Zalo API để gửi tin nhắn (channel=${channelId})`);
        }
      }

      // Fallback: tạo login session mới nếu chưa có listener
      if (!api) {
        this.logger.warn(`Không tìm thấy active Zalo API cho channel ${channelId}, tạo session mới...`);
        const zalo = new Zalo({ selfListen: true } as any);
        api = await zalo.login({
          cookie: creds.cookie,
          imei: creds.imei,
          userAgent: creds.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
        });
      }

      if (!api) {
        return { success: false };
      }

      const isGroup = threadId.startsWith('group_') || threadId.startsWith('g_');
      const cleanThreadId = threadId.replace(/^group_|^user_|^g_/, '');
      const threadType = isGroup ? ThreadType.Group : ThreadType.User;
      let lastMsgId: string | undefined;

      // Ưu tiên raw zaloQuoteData đã lưu nguyên bản từ event gốc (giống TELE_ZALO_TOOL).
      // Zalo API yêu cầu quote object chứa đầy đủ field nguyên bản (content dạng raw,
      // propertyExt, properties...) — tự construct lại sẽ thiếu field và API reject.
      let quoteParam: Record<string, any> | undefined;
      if (zaloQuoteData && zaloQuoteData.cliMsgId) {
        quoteParam = zaloQuoteData;
        this.logger.log(`[Zalo-QUOTE] Using stored raw zaloQuoteData for thread=${cleanThreadId}: msgId=${quoteParam.msgId}, cliMsgId=${quoteParam.cliMsgId}, uidFrom=${quoteParam.uidFrom}`);
      } else if (replyToRemoteId) {
        // Fallback: construct thủ công (cho tin nhắn cũ chưa có stored data)
        quoteParam = {
          msgId: replyToRemoteId,
          cliMsgId: replyToRemoteId,
          content: replyToDetails?.content || '',
          uidFrom: replyToDetails?.senderUid || cleanThreadId,
          ts: replyToDetails?.ts || Date.now(),
          msgType: 'chat.message',
          ttl: 0,
        };
        this.logger.log(`[Zalo-QUOTE] Fallback manual quote for thread=${cleanThreadId}: msgId=${quoteParam.msgId}, uidFrom=${quoteParam.uidFrom}`);
      }

      if (mediaUrl) {
        this.logger.log(`Preparing media attachment for Zalo (Thread: ${cleanThreadId}): ${mediaUrl}`);
        let attachmentSource: any = mediaUrl;

        try {
          const res = await fetch(mediaUrl);
          if (res.ok) {
            const arrayBuf = await res.arrayBuffer();
            const buffer = Buffer.from(arrayBuf);
            const urlPath = new URL(mediaUrl).pathname;
            let fileName = urlPath.split('/').pop() || `image_${Date.now()}.jpg`;
            if (!fileName.includes('.')) fileName = `${fileName}.jpg`;

            const { width, height } = getImageDimensions(buffer);

            attachmentSource = {
              data: buffer,
              filename: fileName,
              metadata: {
                totalSize: buffer.length,
                width,
                height,
              },
            };
            this.logger.log(`Parsed real image size for Zalo: ${width}x${height}px (${buffer.length} bytes)`);
          }
        } catch (fetchErr) {
          this.logger.warn(`Failed to fetch mediaUrl buffer, falling back to raw URL:`, fetchErr);
        }

        // Classify error trước khi fallback.
        // - RateLimitError → rethrow → outer catch propagate → OutboundProcessor delays.
        // - NonRetryableError → rethrow → fail ngay → DLQ (vd cookie expired, user blocked).
        // - Unknown → giữ fallback text-only (không break UX).
        const sendRes = await api.sendMessage(
          {
            msg: content || '',
            attachments: [attachmentSource],
            ...(quoteParam ? { quote: quoteParam } : {}),
          },
          cleanThreadId,
          threadType,
        ).catch(async (e: any) => {
          this.logger.error(`Zalo sendMessage with attachment error:`, e);
          const classified = this.classifyZaloError(e);
          if (classified) {
            // Bubble classified error lên outer catch để propagate nguyên xi.
            throw classified;
          }
          // Chỉ retry không quote khi Zalo trả error code 114 (quote invalid/expired)
          // — giống TELE_ZALO_TOOL. Retry mù gây gửi trùng nếu lần 1 đã send thành công.
          if (quoteParam && e?.code === 114) {
            this.logger.warn(`[Zalo] code 114 with quote, retrying attachment without quote`);
            const retryRes = await api.sendMessage(
              {
                msg: content || '',
                attachments: [attachmentSource],
              },
              cleanThreadId,
              threadType,
            ).catch(() => null);
            if (retryRes) return retryRes;
          }
          // Unknown → fallback text-only (giữ UX cũ).
          if (content && typeof api.sendMessage === 'function') {
            return await api.sendMessage({ msg: content }, cleanThreadId, threadType).catch(() => null);
          }
          return null;
        });
        // Register msgId & cliMsgId để listener bỏ qua echo VieChat (fallback cho tin media-only)
        const idsToRegister = [
          sendRes?.data?.msgId,
          sendRes?.data?.cliMsgId,
          sendRes?.message?.msgId,
          sendRes?.msgId,
          sendRes?.cliMsgId,
        ].filter(Boolean);
        lastMsgId = idsToRegister[0] != null ? String(idsToRegister[0]) : undefined;

        if (channelId && idsToRegister.length > 0) {
          idsToRegister.forEach((id) => this.zaloListenerService.registerSentZaloMsg(id));
          this.logger.log(`[Zalo-ECHO-GUARD] Registered ${idsToRegister.length} IDs for echo suppression (attachment): ${JSON.stringify(idsToRegister)}`);
        } else {
          this.logger.warn(`[Zalo-ECHO-GUARD] No msgId found in attachment sendRes: ${JSON.stringify(sendRes)}`);
        }
        // Mark content/mediaUrl để listener bỏ qua echo VieChat (chính — đáng tin cậy hơn msgId)
        if (channelId) {
          this.zaloListenerService.markViechatSent(channelId, cleanThreadId, content, mediaUrl);
        }
      } else if (content && typeof api.sendMessage === 'function') {
        let sendRes: any = null;
        try {
          sendRes = await api.sendMessage(
            {
              msg: content,
              ...(quoteParam ? { quote: quoteParam } : {}),
            },
            cleanThreadId,
            threadType,
          );
        } catch (quoteErr: any) {
          // Chỉ retry không quote khi Zalo trả error code 114 (quote data invalid/expired).
          // Giống TELE_ZALO_TOOL: `.catch(err => { if (err.code === 114 && msgOptions.quote) ... })`
          // QUAN TRỌNG: không retry mù vì lần gửi đầu có thể đã thành công (tin nhắn đã đến Zalo)
          // nhưng response bị lỗi parse → retry sẽ gửi trùng.
          if (quoteParam && quoteErr?.code === 114) {
            this.logger.warn(`[Zalo] code 114 with quote, retrying text without quote`);
            sendRes = await api.sendMessage({ msg: content }, cleanThreadId, threadType);
          } else {
            throw quoteErr;
          }
        }
        this.logger.log(`[Zalo-SEND-DEBUG] Text sendRes keys: ${sendRes ? JSON.stringify(Object.keys(sendRes)) : 'null'}, full: ${JSON.stringify(sendRes)?.substring(0, 500)}`);
        // Register msgId & cliMsgId để listener bỏ qua echo VieChat (fallback cho tin media-only)
        const idsToRegister = [
          sendRes?.data?.msgId,
          sendRes?.data?.cliMsgId,
          sendRes?.message?.msgId,
          sendRes?.msgId,
          sendRes?.cliMsgId,
        ].filter(Boolean);
        lastMsgId = idsToRegister[0] != null ? String(idsToRegister[0]) : undefined;

        if (channelId && idsToRegister.length > 0) {
          idsToRegister.forEach((id) => this.zaloListenerService.registerSentZaloMsg(id));
          this.logger.log(`[Zalo-ECHO-GUARD] Registered ${idsToRegister.length} IDs for echo suppression (text): ${JSON.stringify(idsToRegister)}`);
        } else {
          this.logger.warn(`[Zalo-ECHO-GUARD] No msgId found in text sendRes: ${JSON.stringify(sendRes)}`);
        }
        // Mark content để listener bỏ qua echo VieChat (chính — đáng tin cậy hơn msgId)
        if (channelId && content) {
          this.zaloListenerService.markViechatSent(channelId, cleanThreadId, content);
        }
      }

      return { success: true, remoteId: lastMsgId != null ? String(lastMsgId) : undefined };
    } catch (err: any) {
      // Classified errors (RateLimitError / NonRetryableError) đã được
      // bubble từ inner .catch. Propagate nguyên xi để OutboundProcessor phân loại
      // retry policy. Chỉ wrap thành BadRequestException cho error chưa classify
      // (thường là bug / unexpected) — backward compatible với UX cũ (UI show
      // lỗi disconnected cho user thao tác thủ công).
      if (err instanceof RateLimitError) {
        this.logger.warn(`[Zalo] Propagating rate-limit to OutboundProcessor: ${err.message}`);
        throw err;
      }
      if (err instanceof NonRetryableError) {
        // Auth/session expired → mark channel disconnected để user re-link.
        this.logger.warn(`[Zalo] Propagating non-retryable to OutboundProcessor: ${err.message}`);
        if (channelId) {
          await this.prisma.channel.update({
            where: { id: channelId },
            data: { isConnected: false },
          }).catch(() => {});
        }
        throw err;
      }
      this.logger.error(`Failed to send Zalo message to ${threadId}:`, err);
      if (channelId) {
        await this.prisma.channel.update({
          where: { id: channelId },
          data: { isConnected: false },
        }).catch(() => {});
      }
      throw new BadRequestException(
        'Tài khoản Zalo đã bị ngắt kết nối hoặc hết hạn phiên làm việc. Vui lòng kết nối lại tài khoản Zalo trong phần Cài đặt.'
      );
    }
  }

  /**
   * Lấy danh sách bạn bè Zalo
   */
  async getFriends(encryptedCookie: string): Promise<any[]> {
    try {
      if (!encryptedCookie) return [];
      const creds = JSON.parse(encryptedCookie);
      if (!creds || !creds.cookie) return [];

      const zalo = new Zalo({ selfListen: true } as any);
      const api: any = await zalo.login({
        cookie: creds.cookie,
        imei: creds.imei,
        userAgent: creds.userAgent || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
      });

      if (api && typeof api.getAllFriends === 'function') {
        const friends = await api.getAllFriends().catch(() => []);
        return (Array.isArray(friends) ? friends : []).map((f: any) => ({
          userId: f.userId || f.id || String(f.uid || ''),
          displayName: f.displayName || f.zaloName || f.name || 'Bạn Zalo',
          avatar: f.avatar || f.avatarUrl || null,
          phone: f.phoneNumber || f.phone || null,
        }));
      }
      return [];
    } catch (err) {
      this.logger.error('Error fetching Zalo friends:', err);
      return [];
    }
  }

  /**
   * Xử lý callback sự kiện Zalo QR
   */
  private handleQrCallback(sessionId: string, evt: any) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    switch (evt.type) {
      case LoginQRCallbackEventType.QRCodeGenerated: {
        const rawImage = evt.data?.image;
        if (rawImage) {
          session.qrCode = rawImage.startsWith('data:image')
            ? rawImage
            : `data:image/png;base64,${rawImage}`;
        }
        session.status = QrSessionStatus.WAITING_SCAN;
        this.logger.log(`Zalo QR Generated for session ${sessionId}`);
        break;
      }
      case LoginQRCallbackEventType.QRCodeScanned: {
        session.status = QrSessionStatus.SCANNED;
        this.logger.log(`Zalo QR Scanned for session ${sessionId}`);
        break;
      }
      case LoginQRCallbackEventType.QRCodeExpired: {
        session.status = QrSessionStatus.EXPIRED;
        this.logger.warn(`Zalo QR Expired for session ${sessionId}`);
        break;
      }
      case LoginQRCallbackEventType.QRCodeDeclined: {
        session.status = QrSessionStatus.DECLINED;
        this.logger.warn(`Zalo QR Declined for session ${sessionId}`);
        break;
      }
      case LoginQRCallbackEventType.GotLoginInfo: {
        session.status = QrSessionStatus.CONNECTING;
        if (evt.data) {
          session.credentials = {
            cookie: evt.data.cookie,
            imei: evt.data.imei,
            userAgent: evt.data.userAgent,
          };
        }
        this.logger.log(`Zalo GotLoginInfo for session ${sessionId}`);
        break;
      }
    }
  }

  /**
   * Xử lý khi Zalo login thành công -> lấy profile chuẩn và lưu vào Prisma DB
   */
  private async handleLoginSuccess(sessionId: string, tenantId: string, api: any) {
    const session = this.sessions.get(sessionId);
    if (!session) return;

    try {
      let uid = '';
      let name = '';
      let avatarUrl: string | null = null;

      if (api && typeof api.getOwnId === 'function') {
        try {
          const ownId = api.getOwnId();
          if (ownId) uid = String(ownId);
        } catch (e) {
          this.logger.warn('api.getOwnId() throw error:', e);
        }
      }

      if (api && typeof api.fetchAccountInfo === 'function') {
        try {
          const res = await api.fetchAccountInfo();
          const profile = res?.profile || res;
          if (profile) {
            if (profile.userId) uid = String(profile.userId);
            name = profile.displayName || profile.zaloName || profile.username || name;
            avatarUrl = profile.avatar || profile.bgavatar || profile.cover || avatarUrl;
          }
        } catch (e) {
          this.logger.warn('api.fetchAccountInfo() throw error:', e);
        }
      }

      if (!name && uid && api && typeof api.getUserInfo === 'function') {
        try {
          const userRes = await api.getUserInfo(uid);
          const u = userRes?.[uid] || userRes;
          if (u) {
            name = u.displayName || u.zaloName || u.name || name;
            if (!avatarUrl) avatarUrl = u.avatar || u.avatarUrl || null;
          }
        } catch (e) {
          this.logger.warn('api.getUserInfo() throw error:', e);
        }
      }

      if (!uid) uid = `zalo_${Date.now()}`;
      if (!name) name = 'Tài khoản Zalo';

      const encryptedCookie = session.credentials ? JSON.stringify(session.credentials) : null;

      // Xóa các kênh Zalo chưa có tên/UID chuẩn cũ nếu có
      await this.prisma.channel.deleteMany({
        where: {
          tenantId,
          platform: 'zalo',
          uid: { startsWith: 'zalo_' },
        },
      }).catch(() => {});

      // Upsert thông tin chuẩn vào DB
      const channel = await this.prisma.channel.upsert({
        where: {
          tenantId_platform_uid: {
            tenantId,
            platform: 'zalo',
            uid: String(uid),
          },
        },
        update: {
          name,
          avatarUrl,
          encryptedCookie: encryptedCookie || undefined,
          isConnected: true,
          updatedAt: new Date(),
        },
        create: {
          tenantId,
          platform: 'zalo',
          uid: String(uid),
          name,
          avatarUrl,
          encryptedCookie,
          isConnected: true,
        },
      });

      session.status = QrSessionStatus.CONNECTED;
      session.channel = channel;
      this.logger.log(`Zalo channel connected with REAL info: ${name} (UID: ${uid}), Avatar: ${avatarUrl}`);

      // Tự động bật bộ lắng nghe tin nhắn cho kênh vừa kết nối thành công
      this.zaloListenerService.listenZaloChannel(channel).catch((err) => {
        this.logger.error(`Lỗi khi khởi chạy listener cho kênh Zalo ${name}:`, err);
      });
    } catch (err) {
      this.logger.error(`Error saving Zalo channel for session ${sessionId}:`, err);
      session.status = QrSessionStatus.FAILED;
      session.error = 'Không thể lưu thông tin kênh Zalo vào cơ sở dữ liệu';
    }
  }
}
