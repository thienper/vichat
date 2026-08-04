import { ApiService } from './api.service';

export interface MetaAppConfig {
  appId: string;
  appSecret: string;
  verifyToken: string;
  webhookUrl: string;
  isConfigured: boolean;
}

export interface ConnectedPage {
  id: string;
  pageName: string;
  pageId: string;
  status: 'connected' | 'disconnected';
  tokenType: string;
  isReceivingMessages: boolean;
}

export interface AutoReplyConfig {
  enabled: boolean;
  pageId: string;
  keywords: string;
  publicReply: string;
  privateReply: string;
}

export class FacebookConfigService {
  static async getAppConfig(): Promise<MetaAppConfig> {
    try {
      return await ApiService.get<MetaAppConfig>('/facebook/app-config');
    } catch {
      return {
        appId: '1689783155471895',
        appSecret: '••••••••••••••••••••••••••••••••',
        verifyToken: 'viechat_verify_2026',
        webhookUrl: `${(process.env.NEXT_PUBLIC_API_URL || 'https://grievously-untwirling-justa.ngrok-free.dev').replace(/\/+$/, '')}/channels/fb-bridge/callback`,
        isConfigured: true,
      };
    }
  }

  static async getConnectedPages(): Promise<ConnectedPage[]> {
    try {
      return await ApiService.get<ConnectedPage[]>('/facebook/pages');
    } catch {
      return [
        {
          id: 'page-1',
          pageName: 'Trang của Thiện',
          pageId: '1251875854666747',
          status: 'connected',
          tokenType: 'Token dài hạn',
          isReceivingMessages: true,
        },
      ];
    }
  }

  static async getAutoReplyConfig(): Promise<AutoReplyConfig> {
    try {
      return await ApiService.get<AutoReplyConfig>('/facebook/auto-reply');
    } catch {
      return {
        enabled: true,
        pageId: 'default',
        keywords: 'inbox,ib',
        publicReply: 'bạn check ibbox nhé :)',
        privateReply: 'Dạ shop gửi thông tin sản phẩm...',
      };
    }
  }
}
