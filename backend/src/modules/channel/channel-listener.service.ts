import { Injectable, Logger, OnModuleInit, Inject, forwardRef } from '@nestjs/common';
import { Zalo } from 'zca-js';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { NewMessage } from 'telegram/events';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { InboxService } from '../inbox/inbox.service';

@Injectable()
export class ChannelListenerService implements OnModuleInit {
  private readonly logger = new Logger(ChannelListenerService.name);
  private activeTelegramClients = new Map<string, TelegramClient>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
  ) {}

  async onModuleInit() {
    this.logger.log('Khởi chạy ChannelListenerService: Tự động kết nối bộ lắng nghe tin nhắn...');
    await this.startAllActiveListeners();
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
  async listenTelegramChannel(channel: any) {
    try {
      if (!channel.encryptedToken) return;

      if (this.activeTelegramClients.has(channel.id)) {
        return;
      }

      const apiId = Number(process.env.TELEGRAM_API_ID || '4');
      const apiHash = process.env.TELEGRAM_API_HASH || '014b35b6184100b085b0d0572f9b5103';
      const stringSession = new StringSession(channel.encryptedToken);

      const client = new TelegramClient(stringSession, apiId, apiHash, {
        connectionRetries: 5,
      });

      await client.connect();
      this.activeTelegramClients.set(channel.id, client);

      client.addEventHandler(async (event: any) => {
        try {
          const message = event.message;
          if (!message || message.out) return; // Bỏ qua tin nhắn do bản thân gửi

          const sender = await message.getSender().catch(() => null);
          const senderId = String(message.senderId || message.peerId?.userId || sender?.id || 'tele_user');
          const senderName = [sender?.firstName, sender?.lastName].filter(Boolean).join(' ') || sender?.username || 'Khách Telegram';
          const text = message.text || message.message || '';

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

          const chatInfo = isGroup ? await message.getChat().catch(() => null) : null;
          const groupTitle = isGroup ? (chatInfo?.title || `Nhóm Telegram ${groupId}`) : undefined;

          let mediaUrl: string | undefined = undefined;

          // Nếu tin nhắn Telegram có đính kèm ảnh / file
          if (message.media) {
            try {
              const buffer = await client.downloadMedia(message.media).catch(() => null);
              if (buffer) {
                const timestamp = Date.now();
                const key = `telegram/${timestamp}_attachment.jpg`;
                mediaUrl = await this.r2Service.uploadFile(key, buffer as Buffer, 'image/jpeg');
              }
            } catch (mediaErr) {
              this.logger.warn('Lỗi tải media Telegram:', mediaErr);
            }
          }

          this.logger.log(`Telegram Listener received message (isGroup=${isGroup}): sender=${senderName}, text=${text}`);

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
      }, new NewMessage({}));

      this.logger.log(`Đã kích hoạt bộ lắng nghe Telegram cho tài khoản: ${channel.name} (${channel.uid})`);
    } catch (err) {
      this.logger.error(`Lỗi khi khởi tạo bộ lắng nghe Telegram cho ${channel.name}:`, err);
    }
  }
}
