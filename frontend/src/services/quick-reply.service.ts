import { ApiService } from './api.service';

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface QuickReply {
  id: string;
  shortcut: string;
  title: string;
  content: string;
  scope: string;       // "shop" | "personal"
  channelIds: string[];
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateQuickReplyPayload {
  shortcut: string;
  title: string;
  content: string;
  scope?: string;
  channelIds?: string[];
}

export interface UpdateQuickReplyPayload {
  shortcut?: string;
  title?: string;
  content?: string;
  scope?: string;
  channelIds?: string[];
}

export interface IndustryTemplate {
  id: string;
  categoryId: string;
  shortcut: string;
  title: string;
  content: string;
}

export interface CategoryTemplates {
  id: string;
  name: string;
  iconName: string;
  templates: IndustryTemplate[];
}

// ─── Service ──────────────────────────────────────────────────────────────────

export class QuickReplyService {
  /** Lấy tất cả quick replies từ API */
  static async getQuickReplies(): Promise<QuickReply[]> {
    return ApiService.get<QuickReply[]>('/quick-reply');
  }

  /** Tạo quick reply mới */
  static async createQuickReply(payload: CreateQuickReplyPayload): Promise<QuickReply> {
    return ApiService.post<QuickReply>('/quick-reply', payload);
  }

  /** Cập nhật quick reply theo id */
  static async updateQuickReply(id: string, payload: UpdateQuickReplyPayload): Promise<QuickReply> {
    return ApiService.patch<QuickReply>(`/quick-reply/${id}`, payload);
  }

  /** Xóa quick reply theo id */
  static async deleteQuickReply(id: string): Promise<void> {
    return ApiService.delete<void>(`/quick-reply/${id}`);
  }

  // ─── Static Industry Templates (local — không lưu DB) ──────────────────────

  static getIndustryCategories(): CategoryTemplates[] {
    return [
      {
        id: 'common',
        name: 'Chung — mọi ngành',
        iconName: 'Globe',
        templates: [
          { id: 't-1', categoryId: 'common', shortcut: '/chao', title: 'Chào khách', content: 'Em chào A/C {ten} ạ 😃 Em có thể hỗ trợ gì cho mình ạ?' },
          { id: 't-2', categoryId: 'common', shortcut: '/camon', title: 'Cảm ơn', content: 'Cảm ơn A/C đã quan tâm shop ạ ❤️ Có gì cần hỗ trợ A/C cứ nhắn em nhé.' },
          { id: 't-3', categoryId: 'common', shortcut: '/diachi', title: 'Xin địa chỉ', content: 'A/C cho em xin Tên + SĐT + Địa chỉ nhận hàng để em lên đơn giúp mình ạ.' },
          { id: 't-4', categoryId: 'common', shortcut: '/gia', title: 'Báo giá', content: 'Dạ sản phẩm A/C hỏi bên em đang có ưu đãi ạ. A/C cho em xin mã SP để em báo giá chi tiết nhé.' },
          { id: 't-5', categoryId: 'common', shortcut: '/chot', title: 'Chốt đơn', content: 'Dạ em chốt đơn cho mình nhé: [SP] - SL [...] - [giá]. A/C cho em xin Tên + SĐT + Địa chỉ để em lên đơn ạ.' },
          { id: 't-6', categoryId: 'common', shortcut: '/cod', title: 'Ship COD', content: 'Bên em ship COD toàn quốc 🚚 A/C nhận hàng kiểm tra rồi mới thanh toán, yên tâm nhé ạ.' },
          { id: 't-7', categoryId: 'common', shortcut: '/ck', title: 'Chuyển khoản', content: 'Thông tin chuyển khoản ạ:\n- Ngân hàng: [Tên NH]\n- Số TK: [Số tài khoản]\n- Chủ TK: [Tên chủ TK]\n- Nội dung: {phone} - {ten}\nChuyển xong A/C chụp giúp em biên lai nhé ạ.' },
          { id: 't-8', categoryId: 'common', shortcut: '/ban', title: 'Đang bận', content: 'Em đang hỗ trợ nhiều khách nên phản hồi hơi chậm, A/C thông cảm chờ em chút nhé ạ 🙏' },
          { id: 't-9', categoryId: 'common', shortcut: '/hentn', title: 'Hẹn liên hệ lại', content: 'Dạ hiện ngoài giờ làm việc rồi ạ. Em ghi nhận và sẽ liên hệ lại A/C {ten} sớm nhất nhé. Cảm ơn A/C!' },
        ],
      },
      {
        id: 'retail',
        name: 'Bán lẻ / Shop online',
        iconName: 'ShoppingBag',
        templates: [
          { id: 't-10', categoryId: 'retail', shortcut: '/tonkho', title: 'Kiểm tra hàng', content: 'Dạ A/C đợi em kiểm tra tồn kho chút nhé... Mẫu này còn hàng ạ, A/C chốt em gửi luôn hôm nay nhé!' },
          { id: 't-11', categoryId: 'retail', shortcut: '/freeship', title: 'Miễn phí ship', content: 'Đơn từ [X]đ bên em freeship toàn quốc ạ 🚚 A/C mua thêm cho đủ để được miễn phí ship nhé!' },
          { id: 't-12', categoryId: 'retail', shortcut: '/combo', title: 'Combo ưu đãi', content: 'Mua combo [...] A/C được giá tốt hơn ạ 🎁 Em gửi A/C bảng combo tham khảo nhé.' },
          { id: 't-13', categoryId: 'retail', shortcut: '/feedback', title: 'Xin đánh giá', content: 'Sản phẩm dùng ưng ý A/C đánh giá 5⭐ giúp shop nhé, shop biết ơn A/C nhiều ạ ❤️' },
        ],
      },
      {
        id: 'fashion',
        name: 'Thời trang & Mỹ phẩm',
        iconName: 'Shirt',
        templates: [
          { id: 't-14', categoryId: 'fashion', shortcut: '/size', title: 'Tư vấn size', content: 'A/C cho em xin chiều cao + cân nặng để em tư vấn size chuẩn nhất nhé ạ.' },
          { id: 't-15', categoryId: 'fashion', shortcut: '/mausac', title: 'Bảng màu', content: 'Mẫu này còn các màu: [...]. A/C thích màu nào em gửi ảnh thật cho mình xem nhé.' },
          { id: 't-16', categoryId: 'fashion', shortcut: '/chatlieu', title: 'Chất liệu', content: 'Sản phẩm chất liệu [...], mặc thoáng mát, lên dáng đẹp ạ. A/C yên tâm nhé!' },
          { id: 't-17', categoryId: 'fashion', shortcut: '/doisize', title: 'Đổi size', content: 'Bên em hỗ trợ đổi size trong [X] ngày nếu sản phẩm còn nguyên tem mác ạ 👗' },
          { id: 't-18', categoryId: 'fashion', shortcut: '/huongdan', title: 'Hướng dẫn dùng', content: 'Em gửi A/C cách dùng & bảo quản để sản phẩm bền đẹp lâu nhé ạ.' },
        ],
      },
      {
        id: 'fnb',
        name: 'Nhà hàng / F&B',
        iconName: 'Coffee',
        templates: [
          { id: 't-19', categoryId: 'fnb', shortcut: '/menu', title: 'Gửi menu', content: 'Dạ em gửi A/C menu mới nhất ạ 🍱 A/C chọn món em ghi nhận giúp mình nhé.' },
          { id: 't-20', categoryId: 'fnb', shortcut: '/datban', title: 'Đặt bàn', content: 'A/C cho em xin: số khách + ngày giờ + tên người đặt để em giữ bàn nhé ạ.' },
          { id: 't-21', categoryId: 'fnb', shortcut: '/giaotoan', title: 'Giao tận nơi', content: 'Bên em giao tận nơi trong [X] phút ạ 🛵 A/C cho em xin địa chỉ + món muốn đặt nhé.' },
          { id: 't-22', categoryId: 'fnb', shortcut: '/giamo', title: 'Giờ mở cửa', content: 'Quán phục vụ từ [..h] đến [..h] hằng ngày ạ. Rất mong được đón tiếp A/C 😃' },
        ],
      },
    ];
  }
}
