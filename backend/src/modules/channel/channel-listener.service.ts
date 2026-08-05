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
        useWSS: false,
      });

      await client.connect();
      await client.getMe().catch(() => {}); // Kích hoạt MTProto update loop nhận tin nhắn Telegram
      this.activeTelegramClients.set(channel.id, client);

      client.addEventHandler((event: any) => {
        // Tách xử lý bất đồng bộ trong background để tránh nghẽn vòng lặp event listener của GramJS
        (async () => {
          try {
            const message = event.message;
            if (!message) return;

            const rawSenderId = message.senderId || message.peerId?.userId || message.fromId?.userId;
            const senderId = rawSenderId ? String(rawSenderId) : 'tele_user';
            
            // Xác định chính xác tin nhắn đến từ Khách hàng (inbound) hay do Chủ kênh gửi (outbound)
            const isSelf = String(senderId) === String(channel.uid);
            const isOutbound = message.out || isSelf;

            let senderName = isOutbound ? channel.name : 'Khách Telegram';

            // Lấy thông tin người gửi nếu là tin nhắn đến từ khách hàng
            if (!isOutbound) {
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

            this.logger.log(`Telegram Listener received message (isOutbound=${isOutbound}, isGroup=${isGroup}): sender=${senderName}, text=${text}, mediaUrl=${mediaUrl}`);

            if (isOutbound) {
              // Lưu tin nhắn outbound gửi từ điện thoại/Telegram app vào VieChat
              await this.inboxService.saveOutboundMessageFromExternalApp({
                tenantId: channel.tenantId,
                channelId: channel.id,
                platform: 'telegram',
                remoteCustomerUid: senderId,
                senderName,
                content: text,
                mediaUrl,
                isGroup,
                groupId,
                groupTitle,
              });
            } else {
              // Lưu tin nhắn inbound gửi từ khách hàng vào VieChat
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
            }
          } catch (e) {
            this.logger.error('Lỗi xử lý tin nhắn Telegram:', e);
          }
        })();
      }, new NewMessage({}));

      this.logger.log(`Đã kích hoạt bộ lắng hệ Telegram cho tài khoản: ${channel.name} (${channel.uid})`);
    } catch (err) {
      this.logger.error(`Lỗi khi khởi tạo bộ lắng nghe Telegram cho ${channel.name}:`, err);
    }
  }
}
