/**
 * ════════════════════════════════════════════════════════════════════════════
 *  STAFF PERMISSIONS REGISTRY & DEFINITIONS (Single Source of Truth)
 * ════════════════════════════════════════════════════════════════════════════
 */

export type PermissionCategory =
  | 'inbox_crm'      // Hộp thoại & CSKH
  | 'sales_tools'    // Bán hàng & Công cụ
  | 'operations'     // Quản lý & Vận hành
  | 'automation_cfg' // Cấu hình & Tự động

export interface PermissionDefinition {
  key: string;
  label: string;
  description: string;
  category: PermissionCategory;
  defaultForStaff: boolean;
  order: number;
}

export const PERMISSION_CATEGORIES: Record<
  PermissionCategory,
  { label: string; description: string; icon: string; order: number }
> = {
  inbox_crm: {
    label: 'Hộp thoại & CSKH',
    description: 'Quyền tiếp nhận, phản hồi tin nhắn và quản lý quan hệ khách hàng',
    icon: 'MessageSquare',
    order: 1,
  },
  sales_tools: {
    label: 'Bán hàng & Công cụ',
    description: 'Quyền sử dụng công cụ hỗ trợ bán hàng, sản phẩm và mẫu phản hồi',
    icon: 'ShoppingBag',
    order: 2,
  },
  operations: {
    label: 'Quản lý & Vận hành',
    description: 'Quyền xem tổng quan, điều phối công việc và báo cáo hiệu suất',
    icon: 'BarChart3',
    order: 3,
  },
  automation_cfg: {
    label: 'Cấu hình & Tự động',
    description: 'Quyền quản trị kênh, AI, chiến dịch gửi tin và nhân sự',
    icon: 'Settings',
    order: 4,
  },
};

export const ALL_PERMISSIONS: PermissionDefinition[] = [
  // ── Nhóm 1: Hộp thoại & CSKH ──
  {
    key: 'inbox',
    label: 'Hộp thư',
    description: 'Xem hội thoại, gửi & nhận tin nhắn khách hàng đa kênh',
    category: 'inbox_crm',
    defaultForStaff: true,
    order: 1,
  },
  {
    key: 'customers',
    label: 'Khách hàng',
    description: 'Xem danh sách khách hàng, cập nhật giai đoạn chuyển đổi (pipeline) và thông tin cá nhân',
    category: 'inbox_crm',
    defaultForStaff: true,
    order: 2,
  },
  {
    key: 'orders',
    label: 'Đơn hàng',
    description: 'Xem danh sách đơn hàng, tạo đơn mới và cập nhật trạng thái giao hàng',
    category: 'inbox_crm',
    defaultForStaff: true,
    order: 3,
  },
  {
    key: 'reminders',
    label: 'Nhắc việc',
    description: 'Tạo và quản lý các lịch hẹn, công việc CRM cần phản hồi',
    category: 'inbox_crm',
    defaultForStaff: true,
    order: 4,
  },
  {
    key: 'tickets',
    label: 'Hỗ trợ & Ticket',
    description: 'Tiếp nhận, xử lý và đóng các phiếu yêu cầu hỗ trợ kỹ thuật/khiếu nại',
    category: 'inbox_crm',
    defaultForStaff: false,
    order: 5,
  },

  // ── Nhóm 2: Bán hàng & Công cụ ──
  {
    key: 'quick_replies',
    label: 'Trả lời nhanh',
    description: 'Sử dụng phím tắt mẫu câu tin nhắn phản hồi nhanh',
    category: 'sales_tools',
    defaultForStaff: true,
    order: 6,
  },
  {
    key: 'products',
    label: 'Danh mục sản phẩm',
    description: 'Tra cứu thông tin, giá cả và tồn kho sản phẩm để tư vấn',
    category: 'sales_tools',
    defaultForStaff: false,
    order: 7,
  },
  {
    key: 'tags',
    label: 'Quản lý nhãn',
    description: 'Tạo mới, chỉnh sửa nhãn phân loại hội thoại và khách hàng',
    category: 'sales_tools',
    defaultForStaff: false,
    order: 8,
  },
  {
    key: 'scan',
    label: 'Scan tài liệu & QR',
    description: 'Sử dụng công cụ nhận diện hình ảnh, OCR văn bản và quét mã',
    category: 'sales_tools',
    defaultForStaff: false,
    order: 9,
  },
  {
    key: 'watermark',
    label: 'Đóng dấu Watermark',
    description: 'Đóng dấu bản quyền lên ảnh sản phẩm và tài liệu',
    category: 'sales_tools',
    defaultForStaff: false,
    order: 10,
  },
  {
    key: 'guides',
    label: 'Hướng dẫn sử dụng',
    description: 'Truy cập thư viện hướng dẫn quy trình làm việc và thao tác',
    category: 'sales_tools',
    defaultForStaff: true,
    order: 11,
  },

  // ── Nhóm 3: Quản lý & Vận hành ──
  {
    key: 'dashboard',
    label: 'Bảng Tổng quan',
    description: 'Xem các chỉ số KPI vận hành, số lượng tin nhắn và biểu đồ tăng trưởng',
    category: 'operations',
    defaultForStaff: false,
    order: 12,
  },
  {
    key: 'tasks',
    label: 'Giao việc',
    description: 'Phân chia hội thoại, theo dõi tiến độ và khối lượng công việc của nhân viên',
    category: 'operations',
    defaultForStaff: false,
    order: 13,
  },
  {
    key: 'reports',
    label: 'Báo cáo & Phân tích',
    description: 'Xem thống kê chuyên sâu, báo cáo năng suất nhân viên và kênh',
    category: 'operations',
    defaultForStaff: false,
    order: 14,
  },
  {
    key: 'trash',
    label: 'Thùng rác',
    description: 'Xem và khôi phục các hội thoại hoặc khách hàng đã xóa',
    category: 'operations',
    defaultForStaff: false,
    order: 15,
  },

  // ── Nhóm 4: Cấu hình & Tự động ──
  {
    key: 'channels',
    label: 'Tài khoản kênh',
    description: 'Xem, kết nối và cấu hình các trang Zalo, Fanpage Facebook, Telegram',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 16,
  },
  {
    key: 'business_hours',
    label: 'Giờ hành chính',
    description: 'Cấu hình thời gian làm việc và thông báo tự động ngoài giờ',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 17,
  },
  {
    key: 'sla',
    label: 'SLA phản hồi',
    description: 'Cấu hình tiêu chuẩn thời gian phản hồi tin nhắn khách hàng',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 18,
  },
  {
    key: 'broadcast',
    label: 'Gửi tin & Tự động',
    description: 'Tạo chiến dịch gửi tin nhắn hàng loạt, kịch bản chăm sóc tự động',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 19,
  },
  {
    key: 'ai',
    label: 'Trợ lý AI',
    description: 'Cấu hình trợ lý ảo AI, kịch bản tư vấn và tính năng tự động',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 20,
  },
  {
    key: 'antiban',
    label: 'Chống khóa tài khoản',
    description: 'Cấu hình hạn mức gửi tin an toàn cho các tài khoản mạng xã hội',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 21,
  },
  {
    key: 'staff',
    label: 'Quản lý nhân viên',
    description: 'Xem danh sách, thêm mới, phân quyền và khóa tài khoản nhân viên',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 22,
  },
  {
    key: 'payment',
    label: 'Gói cước & Thanh toán',
    description: 'Xem thông tin gói dịch vụ, nâng cấp và gia hạn tài khoản',
    category: 'automation_cfg',
    defaultForStaff: false,
    order: 23,
  },
];

export const ALL_PERMISSION_KEYS = ALL_PERMISSIONS.map((p) => p.key);

/**
 * Trả về danh sách quyền mặc định cho từng vai trò khi chưa được tùy chỉnh riêng
 */
export function getDefaultPermissions(roleName?: string): string[] {
  const role = (roleName || '').toLowerCase().replace(/[-_]/g, '');

  // Chủ doanh nghiệp / Admin: Toàn quyền
  if (role.includes('admin') || role === 'orgadmin') {
    return ALL_PERMISSION_KEYS;
  }

  // Quản lý: Có tất cả các quyền ngoại trừ thanh toán gói cước (payment chỉ dành cho Chủ DN)
  if (role.includes('manager')) {
    return ALL_PERMISSION_KEYS.filter((key) => key !== 'payment');
  }

  // Nhân viên tiêu chuẩn (staff): Chỉ có các quyền nghiệp vụ trực chat & đơn hàng
  return ALL_PERMISSIONS.filter((p) => p.defaultForStaff).map((p) => p.key);
}

/**
 * Tính toán danh sách quyền có hiệu lực (Effective Permissions):
 * - orgadmin luôn là ALL_PERMISSION_KEYS
 * - Nếu user có mảng `customPermissions` không rỗng -> dùng `customPermissions`
 * - Nếu `customPermissions` rỗng -> dùng `getDefaultPermissions(role)`
 */
export function getEffectivePermissions(
  roleName?: string,
  customPermissions?: string[] | null,
): string[] {
  const role = (roleName || '').toLowerCase().replace(/[-_]/g, '');
  if (role.includes('admin') || role === 'orgadmin') {
    return ALL_PERMISSION_KEYS;
  }

  if (customPermissions && Array.isArray(customPermissions) && customPermissions.length > 0) {
    // Lọc lại chỉ giữ các key hợp lệ trong hệ thống
    const validSet = new Set(ALL_PERMISSION_KEYS);
    return customPermissions.filter((k) => validSet.has(k));
  }

  return getDefaultPermissions(roleName);
}
