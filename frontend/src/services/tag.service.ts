import { ApiService } from './api.service';

export interface TagItem {
  id: string;
  name: string;
  color: string;
  customerCount: number;
  scope: 'all' | 'specific';
  allowedAccounts?: string[];
}

export interface IndustryTagTemplate {
  id: string;
  industry: string;
  name: string;
  color: string;
}

export class TagService {
  static async getTags(): Promise<TagItem[]> {
    try {
      return await ApiService.get<TagItem[]>('/tag');
    } catch {
      return [
        { id: 'tag-1', name: 'Đã báo giá', color: '#ffc107', customerCount: 2, scope: 'all' },
        { id: 'tag-2', name: 'Đã chốt', color: '#198754', customerCount: 1, scope: 'all' },
        { id: 'tag-3', name: 'Đã liên hệ', color: '#0dcaf0', customerCount: 1, scope: 'all' },
        { id: 'tag-4', name: 'Khách mới', color: '#0d6efd', customerCount: 1, scope: 'all' },
        { id: 'tag-5', name: 'Mất', color: '#dc3545', customerCount: 0, scope: 'all' },
        { id: 'tag-6', name: 'VIP', color: '#6f42c1', customerCount: 1, scope: 'all' },
      ];
    }
  }

  static getIndustryTemplates(): IndustryTagTemplate[] {
    return [
      { id: 'tpl-1', industry: 'Khóa cửa / Thiết bị', name: 'Hỏi giá', color: '#0d6efd' },
      { id: 'tpl-2', industry: 'Khóa cửa / Thiết bị', name: 'Khảo sát tận nơi', color: '#0dcaf0' },
      { id: 'tpl-3', industry: 'Khóa cửa / Thiết bị', name: 'Cần lắp gấp', color: '#dc3545' },
      { id: 'tpl-4', industry: 'Bất động sản', name: 'Cần mua căn hộ', color: '#198754' },
      { id: 'tpl-5', industry: 'Bất động sản', name: 'Đã xem nhà', color: '#ffc107' },
      { id: 'tpl-6', industry: 'Thời trang / Mỹ phẩm', name: 'Đã gửi sample', color: '#d63384' },
    ];
  }

  static async createTag(tag: Partial<TagItem>): Promise<TagItem> {
    try {
      return await ApiService.post<TagItem>('/tag', tag);
    } catch {
      return {
        id: 'tag-' + Date.now(),
        name: tag.name || 'Nhãn mới',
        color: tag.color || '#0d6efd',
        customerCount: 0,
        scope: tag.allowedAccounts && tag.allowedAccounts.length > 0 ? 'specific' : 'all',
        allowedAccounts: tag.allowedAccounts || [],
      };
    }
  }
}
