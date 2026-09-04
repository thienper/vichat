/**
 * ════════════════════════════════════════════════════════════════════════════
 *  PACKAGE FEATURE & QUOTA REGISTRY — SINGLE SOURCE OF TRUTH
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  Mọi feature flag & quota mà hệ thống biết đều phải được khai báo ở đây.
 *
 *  Khi dev muốn thêm tính năng mới:
 *    1. Thêm 1 entry vào QUOTAS (nếu là giới hạn số) hoặc FEATURES (nếu là
 *       bật/tắt hoặc cấp độ).
 *    2. Tại nơi cần enforce, gọi:
 *         - packageFeaturesService.assertQuota(tenantId, 'key')
 *         - packageFeaturesService.assertFeature(tenantId, 'key')
 *         - packageFeaturesService.getFlag(tenantId, 'key')
 *    3. Admin UI sẽ TỰ ĐỘNG render field cho entry mới — KHÔNG cần sửa FE.
 *
 *  Khi xoá: giữ nguyên key trong registry nhưng đổi `deprecated: true` để
 *  Admin UI hiển thị cảnh báo "deprecated" nhưng vẫn đọc được dữ liệu cũ.
 *
 *  ──────────────────────────────────────────────────────────────────────────
 *  Hai loại storage:
 *    - `column`  : lưu ở cột Package (vd. maxStaff, aiMonthlyQuota)
 *                 → render number input, validate bằng Prisma column types
 *    - `json`    : lưu trong Package.featureFlags (JSON)
 *                 → render theo type (boolean | level | number)
 * ════════════════════════════════════════════════════════════════════════════
 */

/** Cột của bảng Package có thể dùng làm quota (number). */
export const QUOTA_COLUMNS = [
  'maxStaff',
  'maxZaloAccounts',
  'maxFacebookAccounts',
  'maxTelegramAccounts',
  'maxTiktokAccounts',
  'aiMonthlyQuota',
] as const;

export type QuotaColumnKey = (typeof QUOTA_COLUMNS)[number];

export type QuotaGroup = 'platform' | 'staff' | 'ai' | 'automation' | 'integration';
export type FeatureGroup =
  | 'core'
  | 'messaging'
  | 'productivity'
  | 'team'
  | 'content'
  | 'growth'
  | 'analytics'
  | 'integration';

export interface QuotaDefinition {
  /** Key trùng tên cột Package (number). */
  key: QuotaColumnKey;
  /** Nhãn hiển thị trong admin UI & trang landing. */
  label: string;
  /** Mô tả dài hơn, hiển thị trong tooltip của admin UI. */
  description: string;
  /** Nhóm để gom field trong admin UI. */
  group: QuotaGroup;
  /** Giá trị mặc định khi tạo gói mới. */
  defaultValue: number;
  /** Giá trị biểu thị "không giới hạn". Thường là -1. */
  unlimitedValue: number;
  /** Giá trị tối thiểu cho phép. Thường 0 (cấm hẳn). */
  min: number;
  /** Hint cho UI ("-1 = không giới hạn"). */
  hint?: string;
  /** Nếu true: hiển thị trong admin UI nhưng không thể chỉnh. */
  readOnly?: boolean;
  /**
   * Các giá trị `Channel.platform` mà quota này đếm. Bỏ trống nếu quota
   * đếm từ nguồn khác (vd. maxStaff đếm từ bảng User, aiMonthlyQuota đếm
   * từ bảng AiUsageLog). Service sẽ tự chọn logic đếm phù hợp.
   *
   *  Ví dụ: maxFacebookAccounts đếm cả 'fb_official' và 'fb_cookie'.
   */
  channelPlatforms?: readonly string[];
}

export type FeatureType = 'boolean' | 'level';

export interface FeatureDefinition {
  /** Key trong Package.featureFlags (JSON). */
  key: string;
  label: string;
  description: string;
  group: FeatureGroup;
  type: FeatureType;
  /**
   * Ý nghĩa phụ thuộc vào `type`:
   *
   *   `type: 'boolean'`
   *     → `defaultValue` = giá trị mặc định khi tạo gói mới (true/false).
   *       Boolean feature không có khái niệm "off sentinel" — true/false đều
   *       là giá trị hợp lệ; `isFeatureOn` trả về đúng giá trị đó.
   *
   *   `type: 'level'`
   *     → `defaultValue` = giá trị "OFF" sentinel. `isFeatureOn` trả về
   *       `false` KHI VÀ CHỈ KHI giá trị hiện tại === defaultValue. Mọi giá
   *       trị khác trong `levels[]` đều được coi là "ON".
   *
   *     ⚠ QUY ƯỚC: khi thêm level feature mới, LUÔN đặt `defaultValue` trỏ
   *     vào level "off" rõ ràng (vd. 'none', 'disabled'). KHÔNG đặt default
   *     vào level "bật một phần" (vd. 'basic') — sẽ khiến `isFeatureOn` ngược
   *     với UX kỳ vọng.
   */
  defaultValue: boolean | string;
  /** Chỉ dùng với type='level': danh sách cấp độ (bao gồm cả level off). */
  levels?: { value: string; label: string; description?: string }[];
  /** Hint để gợi ý cho admin UI. */
  hint?: string;
  /**
   * Nếu true: tính năng LUÔN BẬT cho mọi gói (vd. Hộp thư, Khách hàng, Tags).
   * Admin UI sẽ hiển thị badge "Luôn bật" thay vì checkbox để admin không tắt nhầm.
   * Không ảnh hưởng đến data — vẫn lưu vào featureFlags JSON.
   */
  core?: boolean;
  /** Đường dẫn sidebar tương ứng để admin biết feature này gate menu nào. */
  menuPath?: string;
}

/**
 * ═══ QUOTAS — giới hạn số lượng (cột trong bảng Package) ═══
 *
 * Thứ tự trong mảng = thứ tự hiển thị trong admin UI (nhóm → trong nhóm).
 */
export const QUOTAS: readonly QuotaDefinition[] = [
  // ── Staff ───────────────────────────────────────────────
  {
    key: 'maxStaff',
    label: 'Số nhân viên (Staff Seats)',
    description: 'Số lượng tài khoản nhân viên tối đa được tạo trong shop này.',
    group: 'staff',
    defaultValue: 1,
    unlimitedValue: -1,
    min: -1,
    hint: '0 = không cho phép thêm nhân viên, -1 = không giới hạn',
  },
  // ── Platform connections ────────────────────────────────
  {
    key: 'maxZaloAccounts',
    label: 'Số tài khoản Zalo OA',
    description: 'Số lượng Zalo Official Account tối đa có thể kết nối.',
    group: 'platform',
    defaultValue: 1,
    unlimitedValue: -1,
    min: -1,
    hint: '0 = không hỗ trợ Zalo, -1 = không giới hạn',
    channelPlatforms: ['zalo'],
  },
  {
    key: 'maxFacebookAccounts',
    label: 'Số Fanpage Facebook',
    description: 'Số lượng Fanpage Facebook tối đa có thể kết nối.',
    group: 'platform',
    defaultValue: 0,
    unlimitedValue: -1,
    min: -1,
    hint: '0 = không hỗ trợ Facebook, -1 = không giới hạn',
    channelPlatforms: ['fb_official', 'fb_cookie'],
  },
  {
    key: 'maxTelegramAccounts',
    label: 'Số tài khoản Telegram',
    description: 'Số lượng bot/tài khoản Telegram tối đa có thể kết nối.',
    group: 'platform',
    defaultValue: 0,
    unlimitedValue: -1,
    min: -1,
    hint: '0 = không hỗ trợ Telegram, -1 = không giới hạn',
    channelPlatforms: ['telegram'],
  },
  {
    key: 'maxTiktokAccounts',
    label: 'Số tài khoản TikTok',
    description: 'Số lượng tài khoản TikTok Shop tối đa có thể kết nối.',
    group: 'platform',
    defaultValue: 0,
    unlimitedValue: -1,
    min: -1,
    hint: '0 = không hỗ trợ TikTok, -1 = không giới hạn',
    channelPlatforms: ['tiktok'],
  },
  // ── AI ──────────────────────────────────────────────────
  {
    key: 'aiMonthlyQuota',
    label: 'Quota tin nhắn AI / tháng',
    description:
      'Số lượng tin nhắn AI (Gemini/OpenAI/Claude/DeepSeek) tối đa mỗi tháng. ' +
      'Chỉ áp dụng khi featureFlags.ai = true.',
    group: 'ai',
    defaultValue: 100,
    unlimitedValue: -1,
    min: -1,
    hint: '-1 = không giới hạn. Có hiệu lực khi bật "AI Chatbot".',
    readOnly: false,
  },
] as const;

/**
 * ═══ FEATURES — bật/tắt & cấp độ (lưu trong featureFlags JSON) ═══
 *
 * Thứ tự trong mảng = thứ tự hiển thị trong admin UI (nhóm → trong nhóm).
 * Mỗi entry map 1-1 với 1 menu item trong sidebar shop (`frontend/src/components/layout/Sidebar.tsx`).
 * Khi thêm menu mới vào sidebar → thêm entry tương ứng vào đây → admin UI tự render toggle.
 */
export const FEATURES: readonly FeatureDefinition[] = [
  // ════════════════════════════════════════════════════════════════════
  //  CORE — LUÔN BẬT, admin không tắt được. Map với menu "Chính" + một số
  //  menu "Quản lý" + "Quản trị" cốt lõi.
  // ════════════════════════════════════════════════════════════════════
  {
    key: 'inbox',
    label: 'Hộp thư đa kênh',
    description: 'Hộp thư hội thoại thống nhất từ Zalo / Facebook / Telegram / TikTok.',
    group: 'core',
    type: 'boolean',
    defaultValue: true,
    core: true,
    menuPath: '/dashboard/inbox',
  },
  {
    key: 'dashboard',
    label: 'Tổng quan',
    description: 'Trang dashboard tổng quan với KPI realtime.',
    group: 'core',
    type: 'boolean',
    defaultValue: true,
    core: true,
    menuPath: '/dashboard',
  },
  {
    key: 'channels',
    label: 'Kết nối kênh bán hàng',
    description:
      'Quản lý tài khoản kênh đã kết nối (Zalo OA, Fanpage, Telegram, TikTok). ' +
      'Số lượng bị giới hạn bởi quota maxZaloAccounts / maxFacebookAccounts / ...',
    group: 'core',
    type: 'boolean',
    defaultValue: true,
    core: true,
    menuPath: '/dashboard/settings/channels',
  },
  {
    key: 'quickReplies',
    label: 'Trả lời nhanh',
    description: 'Mẫu trả lời nhanh cho nhân viên tư vấn.',
    group: 'core',
    type: 'boolean',
    defaultValue: true,
    core: true,
    menuPath: '/dashboard/quick-replies',
  },
  {
    key: 'tags',
    label: 'Nhãn & Phân nhóm khách hàng',
    description: 'Gắn nhãn cho khách hàng để lọc & segment.',
    group: 'core',
    type: 'boolean',
    defaultValue: true,
    core: true,
    menuPath: '/dashboard/tags',
  },
  {
    key: 'customers',
    label: 'Danh sách khách hàng',
    description: 'Xem & quản lý toàn bộ khách hàng đã từng nhắn tin.',
    group: 'core',
    type: 'boolean',
    defaultValue: true,
    core: true,
    menuPath: '/dashboard/customers',
  },

  // ════════════════════════════════════════════════════════════════════
  //  MESSAGING — tính năng tin nhắn & hội thoại nâng cao
  // ════════════════════════════════════════════════════════════════════
  {
    key: 'ai',
    label: 'Trợ lý AI (tự động trả lời)',
    description:
      'Tự động trả lời khách hàng bằng AI (Gemini / OpenAI / Claude / DeepSeek). ' +
      'Khi tắt, các kịch bản AI sẽ không hoạt động và quota AI không được tính.',
    group: 'messaging',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/settings/ai',
  },
  {
    key: 'broadcast',
    label: 'Gửi tin nhắn hàng loạt (Broadcast)',
    description: 'Cho phép shop tạo & gửi chiến dịch Broadcast đến danh sách khách hàng.',
    group: 'messaging',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/broadcast',
  },
  {
    key: 'automation',
    label: 'Automation / Follow-up rules',
    description:
      'Cho phép tạo rule tự động follow-up khi khách im lặng, khách mới, v.v.',
    group: 'messaging',
    type: 'boolean',
    defaultValue: false,
  },
  {
    key: 'businessHours',
    label: 'Giờ hành chính (auto-reply)',
    description:
      'Tự động trả lời "Shop đã hết giờ làm việc" ngoài khung giờ hành chính. ' +
      'Hỗ trợ nhiều khung giờ/ngày trong tuần.',
    group: 'messaging',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/settings/business-hours',
  },

  // ════════════════════════════════════════════════════════════════════
  //  PRODUCTIVITY — nhắc việc, SLA, giao việc
  // ════════════════════════════════════════════════════════════════════
  {
    key: 'reminders',
    label: 'Nhắc việc (Task reminders)',
    description:
      'Hệ thống nhắc việc tự động: nhắc follow-up khách, nhắc deadline đơn hàng, ' +
      'nhắc chăm sóc khách sau bán.',
    group: 'productivity',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/reminders',
  },
  {
    key: 'sla',
    label: 'SLA phản hồi',
    description:
      'Cảnh báo khi staff không trả lời khách quá thời gian quy định. ' +
      'Cấu hình theo kênh và theo ca làm việc.',
    group: 'productivity',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/settings/sla',
  },
  {
    key: 'taskAssignment',
    label: 'Giao việc cho nhân viên',
    description:
      'Phân công hội thoại cho nhân viên cụ thể, hỗ trợ Self-Claim (nhân viên tự ' +
      'nhận) và Manual Assignment (manager chỉ định).',
    group: 'productivity',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/tasks',
  },
  {
    key: 'trash',
    label: 'Thùng rác (Soft-delete & Restore)',
    description:
      'Cho phép soft-delete hội thoại/khách hàng và khôi phục trong vòng 30 ngày.',
    group: 'productivity',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/trash',
  },

  // ════════════════════════════════════════════════════════════════════
  //  TEAM — quản lý nhân viên & CRM pipeline
  // ════════════════════════════════════════════════════════════════════
  {
    key: 'crm',
    label: 'CRM Pipeline',
    description:
      'Bật module CRM: pipeline bán hàng (Mới → Quan tâm → Chốt → Đã mua), ' +
      'theo dõi conversion rate, doanh thu theo giai đoạn.',
    group: 'team',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/customers',
  },
  {
    key: 'advancedStaff',
    label: 'Phân quyền nhân viên nâng cao',
    description:
      'Bật role Manager / Supervisor với quyền xem hội thoại của staff cấp dưới, ' +
      'reassign conversation, audit log chi tiết.',
    group: 'team',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/settings/staff',
  },

  // ════════════════════════════════════════════════════════════════════
  //  CONTENT — sản phẩm, scan, đăng FB/YouTube/Google
  // ════════════════════════════════════════════════════════════════════
  {
    key: 'products',
    label: 'Sản phẩm & Danh mục',
    description:
      'Quản lý catalog sản phẩm, danh mục, hỗ trợ AI matching khi khách hỏi.',
    group: 'content',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/products',
  },
  {
    key: 'inventory',
    label: 'Kho & Đồng bộ đơn hàng',
    description:
      'Đồng bộ sản phẩm & đơn hàng từ sàn TMĐT (Shopee, Lazada, TikTok Shop) ' +
      'về hệ thống.',
    group: 'content',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/settings/orders',
  },
  {
    key: 'scanDocument',
    label: 'Scan tài liệu (OCR)',
    description:
      'Quét và trích xuất văn bản từ hóa đơn, chứng từ, CCCD bằng AI OCR.',
    group: 'content',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/scan',
  },
  {
    key: 'contentStudio',
    label: 'Đăng Facebook (Content Studio)',
    description:
      'Tạo & đăng bài viết lên Fanpage tự động. Cần maxFacebookAccounts > 0.',
    group: 'content',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/content-studio',
  },
  {
    key: 'watermark',
    label: 'Watermark ảnh tự động',
    description:
      'Tự động thêm logo/watermark lên ảnh sản phẩm khi tải lên hoặc gửi khách.',
    group: 'content',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/watermark',
  },
  {
    key: 'googleBusiness',
    label: 'Google Business Profile',
    description:
      'Đăng bài & quản lý review trên Google Business Profile (doanh nghiệp địa phương).',
    group: 'content',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/google-business',
  },
  {
    key: 'youtubeAuto',
    label: 'Đăng YouTube tự động',
    description: 'Upload video & quản lý kênh YouTube từ dashboard.',
    group: 'content',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/youtube',
  },

  // ════════════════════════════════════════════════════════════════════
  //  ANALYTICS — báo cáo
  // ════════════════════════════════════════════════════════════════════
  {
    key: 'analytics',
    label: 'Báo cáo & Phân tích chuyên sâu',
    description:
      'Dashboard chuyên sâu: conversion, response time, doanh thu theo nhân viên ' +
      'và theo kênh.',
    group: 'analytics',
    type: 'boolean',
    defaultValue: false,
    menuPath: '/dashboard/reports',
  },

  // ════════════════════════════════════════════════════════════════════
  //  INTEGRATION — anti-ban + integrations
  // ════════════════════════════════════════════════════════════════════
  {
    key: 'antiban',
    label: 'Chống khóa tài khoản (Anti-ban)',
    description:
      'Mức độ thuật toán chống khóa tài khoản khi gửi broadcast. ' +
      'Basic = giãn cách cố định. Advanced = thích ứng theo lịch sử & health-score.',
    group: 'integration',
    type: 'level',
    defaultValue: 'none',
    menuPath: '/dashboard/settings/anti-ban',
    levels: [
      { value: 'none', label: 'Không dùng', description: 'Không áp dụng anti-ban.' },
      { value: 'basic', label: 'Cơ bản', description: 'Giãn cách tin nhắn cố định.' },
      {
        value: 'advanced',
        label: 'Nâng cao',
        description: 'Adaptive theo health-score, tự giảm tốc độ khi nguy cơ cao.',
      },
    ],
  },
] as const;

/** Lookup nhanh theo key — fail-fast nếu key không tồn tại trong registry. */
export const QUOTA_BY_KEY: Record<string, QuotaDefinition> = Object.fromEntries(
  QUOTAS.map((q) => [q.key, q]),
);
export const FEATURE_BY_KEY: Record<string, FeatureDefinition> = Object.fromEntries(
  FEATURES.map((f) => [f.key, f]),
);

/** Nhóm để admin UI gom field — i18n label tiếng Việt. */
export const QUOTA_GROUP_LABELS: Record<QuotaGroup, string> = {
  platform: 'Kết nối kênh bán hàng',
  staff: 'Nhân sự',
  ai: 'Trợ lý AI',
  automation: 'Tự động hoá',
  integration: 'Tích hợp & Anti-ban',
};

export const FEATURE_GROUP_LABELS: Record<FeatureGroup, string> = {
  core: 'Tính năng cốt lõi (luôn bật)',
  messaging: 'Tin nhắn & Hội thoại',
  productivity: 'Nhắc việc & Vận hành',
  team: 'Nhân viên & CRM',
  content: 'Sản phẩm & Nội dung',
  growth: 'Tăng trưởng & Bán hàng',
  analytics: 'Báo cáo & Phân tích',
  integration: 'Tích hợp & Anti-ban',
};

/**
 * Helper: xác định feature có "bật" hay không.
 *
 *  - boolean: trả về `Boolean(flags[key])` — true nghĩa là bật.
 *  - level:   trả về `flags[key] !== def.defaultValue` — chỉ giá trị khác
 *             default (off-sentinel) mới là "bật".
 *
 *  Lưu ý: nếu `flags[key]` undefined → return false (fail-safe — không nên
 *  tin tưởng bất kỳ flag nào không có trong data).
 */
export function isFeatureOn(
  flags: Record<string, unknown> | null | undefined,
  def: FeatureDefinition,
): boolean {
  const v = flags?.[def.key];
  if (v === undefined || v === null) return false;
  if (def.type === 'boolean') return Boolean(v);
  // level: "bật" = khác defaultValue (off-sentinel).
  // Ví dụ antiban: defaultValue='none' → 'basic' và 'advanced' đều = bật.
  return String(v) !== String(def.defaultValue);
}