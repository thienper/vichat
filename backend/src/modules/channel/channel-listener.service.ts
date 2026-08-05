import { Injectable, Logger, OnModuleInit, Inject, forwardRef } from '@nestjs/common';
import { Zalo } from 'zca-js';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { NewMessage } from 'telegram/events';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { InboxService } from '../inbox/inbox.service';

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

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.logger.log('Khởi chạy ChannelListenerService: Tự động kết nối bộ lắng nghe tin nhắn...');
    await this.startAllActiveListeners();
    this.startAutoReconnect();
  }

  // ───────────────────────── Public API cho TelegramBridgeService / ChannelService ─────────────────────────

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

  /**
   * Lắng nghe tin nhắn từ Zalo Channel
   */
  async listenZaloChannel(channel: any) {
    try {
      if (!channel.encryptedCookie) return;
      const creds = JSON.parse(channel.encryptedCookie);
      if (!creds || !creds.cookie) return;

      const zalo = new Zalo();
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
            if (msg.isSelf) return; // Bỏ qua tin nhắn do chính tài khoản gửi đi

            const data = msg.data || {};
            const senderUid = String(data.uidFrom || 'zalo_user');
            const senderName = data.dName || 'Khách hàng Zalo';

            // Phân biệt chat nhóm và chat riêng 1-on-1
            const isGroup = !!(
              msg.type === 1 ||
              msg.isGroup ||
              (msg.threadId && msg.threadId !== senderUid)
            );

            const groupId = isGroup ? String(msg.threadId || data.idTo) : undefined;
            const groupTitle = isGroup ? (data.dName || `Nhóm Zalo ${groupId}`) : undefined;

            let text = '';
            let mediaUrl: string | undefined = undefined;

            if (typeof data.content === 'string') {
              text = (data.content === '[File/Hình ảnh]' || data.content === '[Hình ảnh]') ? '' : data.content;
            } else if (data.content && typeof data.content === 'object') {
              const rawTitle = data.content.title || data.content.description || '';
              text = (rawTitle === '[File/Hình ảnh]' || rawTitle === '[Hình ảnh]') ? '' : rawTitle;
              if (data.content.href || data.content.thumb) {
                mediaUrl = data.content.href || data.content.thumb;
              }
            }

            this.logger.log(`Zalo Listener received message (isGroup=${isGroup}): sender=${senderName}, text=${text}, mediaUrl=${mediaUrl}`);

            await this.inboxService.receiveInboundMessage({
              tenantId: channel.tenantId,
              channelId: channel.id,
              platform: 'zalo',
              remoteCustomerUid: senderUid,
              customerName: senderName,
              content: text,
              mediaUrl,
              isGroup,
              groupId,
              groupTitle,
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
        useWSS: false,
      });

      await client.connect();
      this.activeTelegramClients.set(channel.id, client);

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
            let senderName = 'Khách Telegram';

            // Lấy thông tin người gửi với timeout an toàn 3 giây
            try {
              const senderPromise = message.getSender();
              const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
              const sender: any = await Promise.race([senderPromise, timeoutPromise]);
              if (sender) {
                senderName = [sender.firstName, sender.lastName].filter(Boolean).join(' ') || sender.username || senderName;
              }
            } catch (e) {
              // Ignore error fallback senderName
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
            if (isGroup) {
              try {
                const chatPromise = message.getChat();
                const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 3000));
                const chatInfo: any = await Promise.race([chatPromise, timeoutPromise]);
                groupTitle = chatInfo?.title || `Nhóm Telegram ${groupId}`;
              } catch (e) {
                groupTitle = `Nhóm Telegram ${groupId}`;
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
                  const timestamp = Date.now();
                  const key = `telegram/${timestamp}_attachment.jpg`;
                  mediaUrl = await this.r2Service.uploadFile(key, buffer, 'image/jpeg');
                  this.logger.log(`Tải và lưu media Telegram thành công lên R2: ${mediaUrl}`);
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
              content: text,
              mediaUrl,
              isGroup,
              groupId,
              groupTitle,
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
