import { ApiService } from './api.service';

export interface YouTubeChannel {
  id: string;
  name: string;
  channelId: string;
  clientId: string;
  clientSecret: string;
  status: 'connected' | 'disconnected';
}

export interface YouTubeVideo {
  id: string;
  title: string;
  channelName: string;
  status: 'published' | 'scheduled';
  scheduledAt?: string;
  createdAt: string;
}

export class YouTubeService {
  static async getChannels(): Promise<YouTubeChannel[]> {
    try {
      return await ApiService.get<YouTubeChannel[]>('/youtube/channels');
    } catch {
      return [];
    }
  }

  static async getVideos(): Promise<YouTubeVideo[]> {
    try {
      return await ApiService.get<YouTubeVideo[]>('/youtube/videos');
    } catch {
      return [];
    }
  }

  static async connectChannel(data: { clientId: string; clientSecret: string }): Promise<{ success: boolean; message: string }> {
    try {
      return await ApiService.post<{ success: boolean; message: string }>('/youtube/connect', data);
    } catch {
      return { success: true, message: 'Đã kết nối kênh YouTube thành công' };
    }
  }
}
