/**
 * Nội dung trang "Hướng dẫn sử dụng" — được đối chiếu với mã nguồn thực tế
 * (đường dẫn trang, tên tab, trạng thái đơn, biến quick-reply, phân quyền...).
 * Chỉ mô tả tính năng ĐÃ CÓ trong ViChat; khi thêm/đổi tính năng hãy cập nhật tại đây.
 */

export type GuideGroup = 'intro' | 'usage';
export type GuideIconKey =
  | 'sparkles' | 'target' | 'layers' | 'users' | 'rocket' | 'login' | 'dashboard' | 'link'
  | 'inbox' | 'bot' | 'order' | 'package' | 'customer' | 'task' | 'zap' | 'tag' | 'bell'
  | 'send' | 'chart' | 'timer' | 'shield' | 'staff' | 'award' | 'ticket' | 'trash' | 'phone' | 'tool';

export interface GuideArticle {
  id: string;
  group: GuideGroup;
  title: string;
  summary: string;
  icon: GuideIconKey;
  /** Trang liên quan trong app (nút "Mở trang") */
  href?: string;
  /** Khóa quyền (permissions.constant.ts) cần có để thấy mục này */
  permissionKey?: string;
  /** Chỉ chủ doanh nghiệp (orgadmin) thấy */
  ownerOnly?: boolean;
  /** Các bước thực hiện — người dùng có thể tick hoàn thành */
  steps?: string[];
  tips?: string[];
  warnings?: string[];
  keywords: string[];
}

export interface FaqItem {
  id: string;
  q: string;
  a: string;
  keywords: string[];
}

export type ChangelogTag = 'NEW' | 'IMPROVE' | 'FIX';

export interface ChangelogItem {
  id: string;
  date: string; // YYYY-MM-DD
  tag: ChangelogTag;
  title: string;
  description: string;
  href?: string;
  ownerOnly?: boolean;
}

export const CHANGELOG: ChangelogItem[] = [
  {
    id: 'staff-performance',
    date: '2026-10-22',
    tag: 'NEW',
    title: 'Hiệu suất nhân viên & tính công hoa hồng',
    description:
      'Trang dành riêng cho chủ doanh nghiệp: xem nhân viên đang chăm sóc khách nào (hôm nay / 7 ngày / tháng này / tùy chọn), khách nào đã ra đơn, tự tính hoa hồng theo % và xuất CSV/Excel. Có trang chi tiết từng nhân viên với bộ lọc, sắp xếp, phân trang.',
    href: '/dashboard/staff-performance',
    ownerOnly: true,
  },
  {
    id: 'ai-key-test',
    date: '2026-10-14',
    tag: 'FIX',
    title: 'Kiểm tra API key Claude / OpenAI chính xác hơn',
    description:
      'Sửa lỗi khi bấm kiểm tra API key của Claude và OpenAI (sai header) và hiển thị thông báo lỗi rõ ràng hơn để bạn biết key sai hay hết hạn mức.',
    href: '/dashboard/settings/ai',
  },
  {
    id: 'language-detect',
    date: '2026-10-02',
    tag: 'IMPROVE',
    title: 'Tự nhận diện ngôn ngữ của khách',
    description:
      'Hệ thống tự phát hiện ngôn ngữ khách đang dùng khi có tin nhắn đến, cập nhật realtime. Chỉ khách nước ngoài mới được dịch; tin tiếng Việt giữ nguyên.',
    href: '/dashboard/inbox',
  },
  {
    id: 'cross-platform-reply',
    date: '2026-10-01',
    tag: 'NEW',
    title: 'Trả lời (reply) tin nhắn trên nhiều nền tảng',
    description:
      'Chức năng trả lời trích dẫn một tin nhắn hoạt động trên nhiều nền tảng, bao gồm cả Facebook (đã sửa cấu trúc reply_to của Meta Graph API).',
    href: '/dashboard/inbox',
  },
  {
    id: 'translation',
    date: '2026-09-22',
    tag: 'NEW',
    title: 'Dịch tin nhắn đa ngôn ngữ (DeepL)',
    description:
      'Tin nhắn của khách nước ngoài được dịch tự động; tin gửi đi có thể gửi bản gốc hoặc bản dịch. Việc dịch chạy nền nên không làm chậm khung chat.',
    href: '/dashboard/inbox',
  },
  {
    id: 'push-notification',
    date: '2026-09-18',
    tag: 'IMPROVE',
    title: 'Thông báo đẩy (PWA) ổn định hơn',
    description:
      'Sửa lỗi thông báo không hiện khi ứng dụng chạy nền trên Android, gửi thông báo song song và có timeout nên không còn tải chậm; cải thiện biểu tượng trên iOS.',
    href: '/dashboard/install',
  },
  {
    id: 'inbox-polish',
    date: '2026-09-18',
    tag: 'FIX',
    title: 'Hộp thư: tự xóa huy hiệu chưa đọc, thẻ xem trước liên kết',
    description:
      'Hội thoại đang mở tự xóa số tin chưa đọc; tin nhắn chứa liên kết hiển thị thẻ xem trước đẹp hơn; sửa lỗi bố cục file đính kèm tràn khung và giao diện tối của Hộp thư.',
    href: '/dashboard/inbox',
  },
];

export const GUIDE_ARTICLES: GuideArticle[] = [
  // ───────────── GIỚI THIỆU ─────────────
  {
    id: 'what-it-solves',
    group: 'intro',
    title: 'Phần mềm giải quyết gì',
    summary:
      'ViChat gom tin nhắn Zalo, Facebook, Instagram, Telegram về một hộp thư chung, có Trợ lý AI tư vấn và chốt đơn, giúp chủ shop và đội tư vấn không bỏ sót khách.',
    icon: 'target',
    steps: [
      'Tin nhắn từ mọi kênh đã kết nối hiện chung một Hộp thư — không phải mở từng app.',
      'Trợ lý AI trả lời khách theo giọng văn và kiến thức sản phẩm bạn nạp vào.',
      'Nhân viên tạo đơn ngay trong khung chat; chủ shop theo dõi đơn, doanh thu và hiệu suất từng người.',
    ],
    keywords: ['giới thiệu', 'tổng quan', 'omnichannel', 'đa kênh', 'crm'],
  },
  {
    id: 'key-features',
    group: 'intro',
    title: 'Tính năng nổi bật',
    summary: 'Những module chính của ViChat.',
    icon: 'layers',
    steps: [
      'Hộp thư hợp nhất: lọc theo Của tôi / Tất cả / Chưa ai nhận / Chưa đọc / Ghim / Nhóm.',
      'Trợ lý AI: chọn model Gemini, OpenAI hoặc Claude; nạp cơ sở tri thức, tính cách, kịch bản.',
      'Đơn hàng: phân biệt đơn do AI chốt và đơn do nhân viên tạo.',
      'Khách hàng 360°: nhãn, ghi chú, nhóm khách, gộp hồ sơ trùng, phân công nhân viên.',
      'Gửi tin hàng loạt, chăm sóc tự động, chúc mừng sinh nhật.',
      'Chống khóa Zalo, SLA phản hồi, giờ hành chính, nhắc việc & lịch hẹn.',
      'Phân quyền Chủ doanh nghiệp / Quản lý / Nhân viên và theo dõi hiệu suất nhân viên.',
    ],
    keywords: ['tính năng', 'module', 'chức năng'],
  },
  {
    id: 'differences',
    group: 'intro',
    title: 'Điểm khác biệt',
    summary: 'Vì sao ViChat phù hợp với shop bán hàng trên mạng xã hội tại Việt Nam.',
    icon: 'sparkles',
    steps: [
      'Tối ưu cho tiếng Việt: AI xưng hô theo cấu hình, mẫu trả lời nhanh có biến {ten}, {phone}, {nv}, {ngay}, {gio}.',
      'Chốt đơn ngay trong khung chat — đơn gắn với hội thoại và khách để tính công nhân viên.',
      'Có lớp bảo vệ tài khoản Zalo: giới hạn tin/ngày, giãn cách ngẫu nhiên, spin-text, giờ nghỉ ban đêm.',
      'Phân quyền chi tiết theo từng chức năng và từng kênh cho nhân viên.',
    ],
    keywords: ['khác biệt', 'ưu điểm', 'so sánh'],
  },
  {
    id: 'target-users',
    group: 'intro',
    title: 'Dành cho ai',
    summary: 'Ba vai trò trong hệ thống và quyền mặc định của từng vai trò.',
    icon: 'users',
    steps: [
      'Chủ doanh nghiệp (ORGADMIN): toàn quyền — thanh toán, nhân sự, cấu hình, hiệu suất nhân viên.',
      'Quản lý (MANAGER): quản lý khách hàng, đơn hàng, giao việc, báo cáo; không thấy Gói cước & thanh toán và trang Hiệu suất nhân viên.',
      'Nhân viên (STAFF): xử lý hội thoại, tư vấn, tạo đơn, làm nhiệm vụ được giao; chỉ thấy các mục được cấp quyền.',
    ],
    tips: ['Chủ doanh nghiệp có thể bật/tắt từng quyền cho từng nhân viên trong Quản lý nhân viên.'],
    keywords: ['vai trò', 'phân quyền', 'rbac', 'orgadmin', 'manager', 'staff'],
  },
  {
    id: 'quick-start',
    group: 'intro',
    title: 'Bắt đầu trong 5 phút',
    summary: 'Các bước tối thiểu để nhận tin nhắn đầu tiên và để AI hỗ trợ bạn.',
    icon: 'rocket',
    steps: [
      'Vào Tài khoản kênh và kết nối ít nhất một kênh (Zalo, Facebook, Telegram hoặc Instagram).',
      'Vào Sản phẩm và thêm vài sản phẩm (hoặc nhập hàng loạt từ Excel/CSV).',
      'Vào Trợ lý AI, chọn model, nhập khóa API và nạp cơ sở tri thức của shop.',
      'Mở Hộp thư, thử nhắn vào kênh vừa kết nối và kiểm tra tin có về không.',
      'Mời nhân viên tại Nhân viên và phân quyền cho từng người.',
    ],
    href: '/dashboard/settings/channels',
    keywords: ['bắt đầu', 'hướng dẫn nhanh', 'onboarding', 'cài đặt ban đầu'],
  },

  // ───────────── HƯỚNG DẪN SỬ DỤNG ─────────────
  {
    id: 'login-interface',
    group: 'usage',
    title: '1. Đăng nhập & giao diện',
    summary: 'Đăng nhập, đổi giao diện sáng/tối, thu gọn thanh bên và cài ứng dụng về điện thoại.',
    icon: 'login',
    href: '/dashboard/install',
    steps: [
      'Đăng nhập bằng Email và Mật khẩu ở trang /login (có tùy chọn ghi nhớ đăng nhập).',
      'Bấm biểu tượng mặt trăng/mặt trời ở góc phải thanh trên để chuyển giao diện Sáng/Tối — lựa chọn được ghi nhớ.',
      'Bấm nút thu gọn trên thanh bên để mở rộng vùng làm việc (tablet tự thu gọn mặc định).',
      'Muốn dùng như app trên điện thoại: mở trang Cài đặt ứng dụng và làm theo hướng dẫn cho iOS/Android/máy tính.',
    ],
    tips: ['Quên mật khẩu: bấm "Quên mật khẩu" ở trang đăng nhập để nhận liên kết đặt lại qua Email.'],
    keywords: ['đăng nhập', 'giao diện', 'dark mode', 'tối', 'pwa', 'cài app', 'mật khẩu'],
  },
  {
    id: 'dashboard-guide',
    group: 'usage',
    title: '2. Tổng quan',
    summary: 'Trung tâm chỉ huy: số liệu trong ngày và hàng đợi khách cần trả lời.',
    icon: 'dashboard',
    href: '/dashboard',
    permissionKey: 'dashboard',
    steps: [
      'Đọc thẻ chào mừng để biết số hội thoại đang tồn đọng.',
      'Xem thanh trạng thái kênh để biết kênh nào đang kết nối hay mất kết nối.',
      'Theo dõi các thẻ KPI: kênh kết nối, tổng khách, tổng hội thoại, tin nhắn hôm nay, tin chưa đọc, khách mới, lịch hẹn cần xử lý.',
      'Đổi biểu đồ xu hướng tin nhắn đến/đi theo 7, 14 hoặc 30 ngày.',
      'Xử lý danh sách "cần phản hồi ngay" — bấm vào khách để mở hội thoại.',
    ],
    keywords: ['dashboard', 'kpi', 'biểu đồ', 'thống kê'],
  },
  {
    id: 'channels-guide',
    group: 'usage',
    title: '3. Liên kết kênh (Zalo · Facebook · Telegram · Instagram)',
    summary: 'Kết nối các tài khoản mạng xã hội để nhận tin vào Hộp thư.',
    icon: 'link',
    href: '/dashboard/settings/channels',
    permissionKey: 'channels',
    steps: [
      'Vào Tài khoản kênh. Trang có 3 tab: Kênh, Facebook, Instagram.',
      'Zalo cá nhân: bấm thêm kênh, quét mã QR bằng ứng dụng Zalo trên điện thoại và xác nhận đăng nhập.',
      'Telegram: làm theo cửa sổ hướng dẫn (dùng Bot Token tạo từ BotFather).',
      'Facebook Fanpage: kết nối Fanpage ở tab Facebook; có nút sao chép Callback URL Webhook khi cấu hình app Meta.',
      'Instagram Business: tab Instagram tự dò tài khoản Instagram Business gắn với các Fanpage đã kết nối, hoặc kết nối trực tiếp tài khoản Business/Creator.',
      'Bật/tắt đồng bộ hoặc xóa kết nối khi không dùng nữa.',
    ],
    tips: ['Kênh hiển thị trạng thái Đã kết nối / Mất kết nối — Zalo mất kết nối thì quét lại QR.'],
    warnings: ['Xóa kênh sẽ ngừng nhận tin từ kênh đó; hãy chắc chắn trước khi xóa.'],
    keywords: ['zalo', 'facebook', 'telegram', 'instagram', 'kênh', 'qr', 'webhook', 'fanpage', 'kết nối'],
  },
  {
    id: 'inbox-guide',
    group: 'usage',
    title: '4. Hộp thư',
    summary: 'Nhận và trả lời tin nhắn khách hàng từ mọi kênh trong một màn hình.',
    icon: 'inbox',
    href: '/dashboard/inbox',
    permissionKey: 'inbox',
    steps: [
      'Cột trái là danh sách hội thoại; chọn tab Của tôi, Tất cả, Chưa ai nhận, Chưa đọc, Ghim hoặc Nhóm.',
      'Lọc theo kênh hoặc nhãn, hoặc tìm theo tên, SĐT, nội dung tin gần nhất.',
      'Bấm một hội thoại để chat: gửi văn bản, ảnh, video, tài liệu, nhãn dán; trả lời trích dẫn và chuyển tiếp tin.',
      'Gõ "/" trong ô soạn tin để chèn nhanh mẫu trả lời đã tạo.',
      'Cột phải là hồ sơ khách: sửa thông tin, gắn nhãn, ghi chú nội bộ, phân công nhân viên, xem lịch sử đơn.',
      'Bấm "Hoàn tất" khi đã xử lý xong; bật/tắt AI riêng cho từng hội thoại nếu cần.',
    ],
    tips: [
      'Có thể đặt lịch hẹn giờ gửi tin, ghim tin quan trọng, tắt thông báo riêng từng hội thoại.',
      'Khách nước ngoài: tin được dịch tự động; bạn chọn gửi bản gốc hoặc bản dịch.',
    ],
    keywords: ['hộp thư', 'inbox', 'chat', 'hội thoại', 'tin nhắn', 'trả lời', 'ghim'],
  },
  {
    id: 'ai-assistant',
    group: 'usage',
    title: '5. Trợ lý AI',
    summary: 'Cấu hình AI tư vấn và chốt đơn thay bạn.',
    icon: 'bot',
    href: '/dashboard/settings/ai',
    permissionKey: 'ai',
    steps: [
      'Vào Trợ lý AI → tab "Cấu hình chung & Model": chọn model (Gemini, OpenAI hoặc Claude), nhập API key và bấm kiểm tra.',
      'Tab "Bảng giá & Dự báo chi phí": ước tính chi phí AI theo lượng tin nhắn.',
      'Tab "Dữ liệu Sản phẩm (AI Grounding)": đồng bộ sản phẩm để AI hiểu catalog và tư vấn đúng.',
      'Tab "Tài liệu & Tri thức (Knowledge Base)": tải tài liệu về chính sách đổi trả, vận chuyển, thông tin doanh nghiệp.',
      'Tab "Persona & Giọng văn" và "Kịch bản & Luật loại trừ": quy định giọng điệu và cách xử lý từng tình huống.',
      'Tab "Thử chat & Tool Inspector": hỏi thử AI và xem AI đã gọi công cụ nào trước khi bật chạy thật.',
      'Bật AI cho từng kênh hoặc từng hội thoại; AI chốt đơn sẽ hiện nhãn "AI chốt đơn" trong danh sách đơn.',
    ],
    tips: ['Bấm kiểm tra API key để biết key đúng hay sai trước khi bật AI.'],
    keywords: ['ai', 'gemini', 'openai', 'claude', 'tri thức', 'persona', 'chatbot', 'api key'],
  },
  {
    id: 'order-chat',
    group: 'usage',
    title: '6. Lên đơn từ chat & quản lý đơn hàng',
    summary: 'Tạo đơn ngay trong khung chat và theo dõi vòng đời đơn.',
    icon: 'order',
    href: '/dashboard/orders',
    permissionKey: 'orders',
    steps: [
      'Trong Hộp thư, bấm nút tạo đơn ở khung chat, chọn sản phẩm, số lượng, phí vận chuyển, giảm giá, hình thức thanh toán.',
      'Đơn mới có trạng thái Chờ tiếp nhận (PENDING).',
      'Vào Đơn hàng để cập nhật: Đang xử lý → Đang giao → Hoàn thành, hoặc Đã hủy.',
      'Lọc theo trạng thái, nguồn (AI chốt / Nhân viên) hoặc kênh; bấm vào đơn để mở lại hội thoại tương ứng.',
    ],
    tips: [
      'Doanh thu tính công cho nhân viên chỉ tính các đơn không bị hủy; hoa hồng tính trên đơn đã hoàn thành.',
    ],
    keywords: ['đơn hàng', 'chốt đơn', 'tạo đơn', 'doanh thu', 'pending', 'vận chuyển'],
  },
  {
    id: 'products-guide',
    group: 'usage',
    title: '7. Sản phẩm & kho tri thức cho AI',
    summary: 'Quản lý danh mục sản phẩm để tạo đơn nhanh và để AI tư vấn chính xác.',
    icon: 'package',
    href: '/dashboard/products',
    permissionKey: 'products',
    steps: [
      'Thêm sản phẩm: tên, mã SKU, giá bán, giá niêm yết, nhóm, hình ảnh (tải lên hoặc dán URL).',
      'Thêm các thuộc tính tùy chỉnh như màu sắc, kích thước, chất liệu.',
      'Nhập hàng loạt từ file Excel/CSV bằng nút Nhập sản phẩm (có file mẫu để tải về).',
      'Đồng bộ vector AI để Trợ lý AI tìm kiếm theo ngữ nghĩa.',
      'Chuyển giữa chế độ lưới và bảng để xem phù hợp.',
    ],
    keywords: ['sản phẩm', 'sku', 'import', 'excel', 'csv', 'catalog', 'kho'],
  },
  {
    id: 'customers-guide',
    group: 'usage',
    title: '8. Khách hàng',
    summary: 'Danh bạ khách hàng gom từ mọi kênh, kèm nhãn, nhóm và gộp hồ sơ.',
    icon: 'customer',
    href: '/dashboard/customers',
    permissionKey: 'customers',
    steps: [
      'Xem danh sách khách: tên, SĐT, kênh, nhãn, nhân viên phụ trách, ngày tạo.',
      'Mở chi tiết khách để sửa thông tin, thêm ghi chú nội bộ và xem lịch sử đơn.',
      'Chọn nhiều khách để gắn nhãn hàng loạt hoặc gán nhân viên.',
      'Tạo Nhóm khách hàng để phân khúc đối tượng.',
      'Gộp hồ sơ khi một người nhắn từ nhiều kênh (Zalo, Facebook, SĐT) thành một hồ sơ thống nhất.',
    ],
    keywords: ['khách hàng', 'crm', 'gộp', 'merge', 'nhóm khách', 'ghi chú'],
  },
  {
    id: 'tasks-guide',
    group: 'usage',
    title: '9. Giao việc (theo dõi khách đã giao)',
    summary: 'Quản lý theo dõi khách đã phân cho từng nhân viên và nhân viên đã xem hay chưa.',
    icon: 'task',
    href: '/dashboard/tasks',
    permissionKey: 'tasks',
    steps: [
      'Gán khách hàng cho nhân viên ở trang Khách hàng hoặc trong hồ sơ khách ở Hộp thư.',
      'Nhân viên nhận thông báo; khi nhân viên mở hồ sơ khách, trạng thái chuyển thành Đã xem.',
      'Vào Giao việc để xem tổng khách đã giao, số khách nhân viên chưa mở xem và danh sách theo từng nhân viên.',
    ],
    tips: ['Trang này dành cho Quản lý / Chủ doanh nghiệp; nhân viên không xem được.'],
    keywords: ['giao việc', 'phân công', 'đã xem', 'chưa xem'],
  },
  {
    id: 'quick-replies-guide',
    group: 'usage',
    title: '10. Trả lời nhanh, Nhãn, Nhắc việc & Lịch hẹn',
    summary: 'Các công cụ giúp trả lời nhanh, phân loại khách và không quên việc.',
    icon: 'zap',
    href: '/dashboard/quick-replies',
    permissionKey: 'quick_replies',
    steps: [
      'Trả lời nhanh: tạo mẫu câu, đặt phím tắt bắt đầu bằng "/" (ví dụ /chao) và phân vào thư mục.',
      'Trong mẫu có thể dùng biến {ten}, {phone}, {nv}, {ngay}, {gio} — hệ thống tự thay bằng dữ liệu thật khi gửi.',
      'Nhãn: tạo nhóm nhãn và nhãn có màu, giới hạn phạm vi theo kênh, sắp xếp, lưu trữ hoặc khôi phục.',
      'Nhắc việc: tạo việc cần làm, gán ưu tiên và hạn; lọc theo Chưa làm / Đang làm / Đã xong; hệ thống cảnh báo việc quá hạn và đến hạn hôm nay.',
    ],
    keywords: ['trả lời nhanh', 'phím tắt', 'nhãn', 'tag', 'nhắc việc', 'lịch hẹn', 'biến'],
  },
  {
    id: 'broadcast-guide',
    group: 'usage',
    title: '11. Gửi tin hàng loạt & Tự động hóa',
    summary: 'Chiến dịch gửi tin, chăm sóc theo kịch bản và chúc mừng sinh nhật.',
    icon: 'send',
    href: '/dashboard/broadcast',
    permissionKey: 'broadcast',
    steps: [
      'Tạo chiến dịch theo 4 bước: chọn kênh → lọc đối tượng theo nhãn/kênh → soạn nội dung và ảnh → lên lịch gửi.',
      'Theo dõi tiến độ: tổng gửi, thành công, thất bại.',
      'Chăm sóc tiếp theo (Follow-up): cấu hình chuỗi tin nhắn tự động sau khi khách tương tác hoặc mua hàng.',
      'Sinh nhật: chọn mẫu lời chúc, bật gửi tự động theo giờ bạn đặt.',
    ],
    warnings: ['Gửi hàng loạt qua Zalo cá nhân nên bật Chống khóa tài khoản để tránh bị khóa.'],
    keywords: ['broadcast', 'gửi hàng loạt', 'chiến dịch', 'follow-up', 'sinh nhật', 'tự động'],
  },
  {
    id: 'reports-guide',
    group: 'usage',
    title: '12. Báo cáo',
    summary: 'Số liệu hiệu suất vận hành và chăm sóc khách hàng.',
    icon: 'chart',
    href: '/dashboard/reports',
    permissionKey: 'reports',
    steps: [
      'Chọn khoảng thời gian: 7 ngày, 30 ngày hoặc tùy chọn ngày bắt đầu/kết thúc.',
      'Xem KPI: tin khách gửi đến, tin đã gửi đi (tách AI và nhân viên), khách chưa phản hồi, khách mới.',
      'Xem biểu đồ phân bổ tin nhắn theo kênh và bảng xếp hạng nhân viên.',
    ],
    keywords: ['báo cáo', 'thống kê', 'leaderboard', 'hiệu suất'],
  },
  {
    id: 'ops-settings',
    group: 'usage',
    title: '13. SLA, Giờ hành chính & Chống khóa Zalo',
    summary: 'Các cài đặt vận hành để giữ chất lượng phản hồi và bảo vệ tài khoản.',
    icon: 'timer',
    href: '/dashboard/settings/sla',
    permissionKey: 'sla',
    steps: [
      'SLA phản hồi: bật theo dõi và chọn ngưỡng phản hồi đầu tiên (5, 15, 30 hoặc 60 phút); hội thoại chạm ngưỡng sẽ được cảnh báo.',
      'Giờ hành chính: đặt giờ mở/đóng từng ngày trong tuần, ngày nghỉ lễ và tin nhắn tự động ngoài giờ.',
      'Chống khóa tài khoản: đặt giới hạn tin gửi tối đa/ngày, giãn cách giữa các tin, spin-text và khung giờ nghỉ.',
    ],
    keywords: ['sla', 'giờ làm việc', 'ngoài giờ', 'chống khóa', 'anti ban', 'spin'],
  },
  {
    id: 'staff-guide',
    group: 'usage',
    title: '14. Nhân viên & phân quyền',
    summary: 'Mời nhân viên, đặt vai trò, cấp quyền theo chức năng và theo kênh.',
    icon: 'staff',
    href: '/dashboard/settings/staff',
    permissionKey: 'staff',
    steps: [
      'Bấm mời nhân viên, nhập email — nhân viên nhận liên kết kích hoạt tài khoản.',
      'Chọn vai trò Quản lý hoặc Nhân viên.',
      'Bật/tắt từng quyền (Hộp thư, Khách hàng, Đơn hàng, Báo cáo...) cho từng người.',
      'Giới hạn các kênh nhân viên được truy cập.',
      'Khóa tạm thời, mở khóa hoặc đặt lại mật khẩu khi cần.',
    ],
    tips: ['Số nhân viên tối đa phụ thuộc gói cước — thanh hạn ngạch hiển thị ngay trên trang.'],
    keywords: ['nhân viên', 'phân quyền', 'mời', 'kích hoạt', 'quota', 'mật khẩu'],
  },
  {
    id: 'staff-performance-guide',
    group: 'usage',
    title: '15. Hiệu suất nhân viên & tính hoa hồng',
    summary: 'Chủ doanh nghiệp theo dõi nhân viên chăm sóc khách nào và khách nào đã ra đơn.',
    icon: 'award',
    href: '/dashboard/staff-performance',
    ownerOnly: true,
    steps: [
      'Chọn khoảng thời gian: Hôm nay, 7 ngày, Tháng này hoặc Tùy chọn.',
      'Nhập tỷ lệ hoa hồng (%) — hệ thống lưu lại cho lần sau.',
      'Xem bảng từng nhân viên: khách chăm sóc, khách ra đơn, tỷ lệ chốt, số đơn, doanh thu, doanh thu hoàn thành, hoa hồng.',
      'Bấm vào một nhân viên để xem bảng khách họ đã chăm sóc; dùng ô tìm kiếm, bộ lọc ra đơn/kênh/nguồn đơn và sắp xếp.',
      'Bấm "Mở chat" để xem lại cuộc trò chuyện của khách đó.',
      'Cuối tháng bấm Xuất Excel hoặc CSV để chốt công.',
    ],
    tips: [
      'Đơn do nhân viên tự tạo tính cho người tạo; đơn AI chốt hoặc do quản lý tạo hộ tính cho nhân viên đang phụ trách hội thoại.',
      'Đơn đã hủy không được tính; hoa hồng tính trên doanh thu đơn hoàn thành.',
    ],
    keywords: ['hiệu suất', 'hoa hồng', 'tính công', 'thưởng', 'doanh thu', 'xuất excel'],
  },
  {
    id: 'tickets-guide',
    group: 'usage',
    title: '16. Hỗ trợ & Ticket',
    summary: 'Liên hệ đội kỹ thuật ViChat ngay trong ứng dụng.',
    icon: 'ticket',
    href: '/dashboard/tickets',
    permissionKey: 'tickets',
    steps: [
      'Bấm tạo ticket, chọn danh mục và mức ưu tiên (Thấp, Bình thường, Cao, Khẩn cấp).',
      'Mô tả sự cố và đính kèm ảnh minh họa.',
      'Trao đổi realtime với đội hỗ trợ trong khung chat của ticket.',
      'Đánh giá chất lượng và đóng ticket khi đã được giải quyết.',
    ],
    keywords: ['ticket', 'hỗ trợ', 'sự cố', 'liên hệ'],
  },
  {
    id: 'trash-watermark',
    group: 'usage',
    title: '17. Thùng rác & Watermark',
    summary: 'Khôi phục dữ liệu đã xóa và đóng dấu logo hàng loạt lên ảnh sản phẩm.',
    icon: 'trash',
    href: '/dashboard/trash',
    permissionKey: 'trash',
    steps: [
      'Thùng rác: xem hội thoại/khách đã xóa tạm, khôi phục hoặc xóa vĩnh viễn để giải phóng dung lượng.',
      'Watermark: tải ảnh và logo, chọn vị trí, kích thước, độ mờ rồi xử lý hàng loạt và tải về file ZIP.',
    ],
    warnings: ['Xóa vĩnh viễn trong Thùng rác không thể khôi phục.'],
    keywords: ['thùng rác', 'khôi phục', 'watermark', 'logo', 'ảnh'],
  },
  {
    id: 'notifications-guide',
    group: 'usage',
    title: '18. Thông báo & cài đặt cá nhân',
    summary: 'Nhận thông báo tin mới và quản lý hồ sơ cá nhân.',
    icon: 'bell',
    href: '/dashboard/profile',
    steps: [
      'Bấm chuông trên thanh trên để xem thông báo; bấm biểu tượng cài đặt để chỉnh âm thanh và thông báo.',
      'Cài ứng dụng về điện thoại (PWA) để nhận thông báo đẩy khi không mở trình duyệt.',
      'Vào Hồ sơ để đổi tên hiển thị, số điện thoại, ảnh đại diện, mật khẩu và xem các phiên đăng nhập.',
    ],
    keywords: ['thông báo', 'push', 'hồ sơ', 'avatar', 'phiên đăng nhập', 'đổi mật khẩu'],
  },
  {
    id: 'sample-workflow',
    group: 'usage',
    title: '19. Quy trình mẫu: từ tin nhắn đến đơn hàng',
    summary: 'Một ngày làm việc điển hình của nhân viên tư vấn.',
    icon: 'rocket',
    href: '/dashboard/inbox',
    steps: [
      'Mở Hộp thư, vào tab "Chưa ai nhận" hoặc "Của tôi" để nhận khách mới.',
      'Trả lời nhanh bằng mẫu "/", tư vấn sản phẩm, gắn nhãn phân loại khách.',
      'Khách đồng ý mua: bấm tạo đơn ngay trong khung chat.',
      'Hẹn gọi lại hoặc theo dõi: tạo một Nhắc việc gắn với khách.',
      'Xong việc với khách: bấm Hoàn tất hội thoại.',
      'Cuối tháng: chủ doanh nghiệp xem Hiệu suất nhân viên để chốt hoa hồng.',
    ],
    keywords: ['quy trình', 'mẫu', 'workflow', 'ví dụ'],
  },
  {
    id: 'troubleshooting',
    group: 'usage',
    title: '20. Xử lý sự cố',
    summary: 'Cách xử lý các tình huống thường gặp.',
    icon: 'tool',
    href: '/dashboard/tickets',
    steps: [
      'Không nhận được tin: vào Tài khoản kênh kiểm tra kênh còn Đã kết nối; nếu mất kết nối, kết nối lại (Zalo quét lại QR).',
      'AI không trả lời: kiểm tra đã bật AI cho kênh/hội thoại và bấm kiểm tra API key ở Trợ lý AI.',
      'Không thấy một trang trong menu: tài khoản chưa được cấp quyền — liên hệ chủ doanh nghiệp.',
      'Tính năng bị khóa kèm biểu tượng khóa: tính năng đó nằm ngoài gói cước hiện tại — vào Gói của tôi để nâng cấp.',
      'Chưa giải quyết được: tạo ticket để đội hỗ trợ ViChat xử lý.',
    ],
    keywords: ['lỗi', 'sự cố', 'không nhận tin', 'mất kết nối', 'không thấy menu'],
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-roles',
    q: 'Quản lý và Nhân viên khác gì nhau?',
    a: 'Quản lý có thêm quyền giao việc, xem báo cáo và theo dõi khách của cả tenant; nhân viên mặc định chỉ xử lý hội thoại được giao hoặc chưa ai nhận. Cả hai đều bị giới hạn theo quyền chủ doanh nghiệp cấp, và không thấy trang Hiệu suất nhân viên.',
    keywords: ['quản lý', 'nhân viên', 'vai trò', 'quyền'],
  },
  {
    id: 'faq-hidden-menu',
    q: 'Vì sao tôi không thấy một mục trong menu?',
    a: 'Mục đó chưa được cấp quyền cho tài khoản của bạn, hoặc nằm ngoài gói cước đang dùng. Hãy nhờ chủ doanh nghiệp bật quyền trong Nhân viên, hoặc xem Gói của tôi.',
    keywords: ['menu', 'quyền', 'ẩn', 'khóa'],
  },
  {
    id: 'faq-commission',
    q: 'Hoa hồng của nhân viên được tính thế nào?',
    a: 'Tính trên doanh thu các đơn đã hoàn thành của nhân viên đó, nhân với tỷ lệ % bạn nhập. Đơn đã hủy không được tính. Đơn do nhân viên tạo tính cho người tạo; đơn AI chốt hoặc quản lý tạo hộ tính cho nhân viên đang phụ trách hội thoại.',
    keywords: ['hoa hồng', 'tính công', 'thưởng', 'đơn hủy'],
  },
  {
    id: 'faq-ai-order',
    q: 'Đơn do AI chốt khác đơn nhân viên tạo ở đâu?',
    a: 'Trong Đơn hàng có cột nguồn: "AI chốt đơn" là đơn do Trợ lý AI tự tạo qua chat, "Nhân viên" là đơn tạo thủ công. Bạn có thể lọc theo nguồn.',
    keywords: ['ai', 'đơn', 'nguồn'],
  },
  {
    id: 'faq-zalo-ban',
    q: 'Làm sao để tài khoản Zalo không bị khóa khi gửi nhiều tin?',
    a: 'Bật Chống khóa tài khoản: giới hạn số tin mỗi ngày, giãn cách ngẫu nhiên giữa các tin, dùng spin-text để nội dung không giống hệt nhau và đặt giờ nghỉ ban đêm.',
    keywords: ['zalo', 'khóa', 'anti ban', 'spam'],
  },
  {
    id: 'faq-vars',
    q: 'Mẫu trả lời nhanh dùng được những biến nào?',
    a: '{ten} (tên khách), {phone} (số điện thoại), {nv} (tên tư vấn viên), {ngay} (ngày hiện tại), {gio} (giờ hiện tại). Hệ thống thay bằng dữ liệu thật khi gửi.',
    keywords: ['biến', 'trả lời nhanh', 'mẫu', 'ten', 'phone'],
  },
  {
    id: 'faq-lost-channel',
    q: 'Kênh bị mất kết nối thì làm gì?',
    a: 'Vào Tài khoản kênh, xem trạng thái kênh. Zalo cá nhân cần quét lại mã QR; Facebook/Instagram kết nối lại qua tab tương ứng; Telegram kiểm tra lại Bot Token.',
    keywords: ['kết nối', 'mất kết nối', 'qr', 'kênh'],
  },
  {
    id: 'faq-translation',
    q: 'Tin nhắn của khách nước ngoài có được dịch không?',
    a: 'Có. Hệ thống tự nhận diện ngôn ngữ của khách; khách nước ngoài được dịch tin nhắn, còn tin tiếng Việt giữ nguyên. Khi gửi bạn chọn bản gốc hoặc bản dịch.',
    keywords: ['dịch', 'ngôn ngữ', 'deepl', 'nước ngoài'],
  },
  {
    id: 'faq-install',
    q: 'Có thể dùng ViChat như ứng dụng trên điện thoại không?',
    a: 'Có. Mở trang Cài đặt ứng dụng và làm theo hướng dẫn cho iOS, Android hoặc máy tính để cài dạng ứng dụng và nhận thông báo đẩy.',
    keywords: ['điện thoại', 'pwa', 'app', 'thông báo'],
  },
  {
    id: 'faq-trash',
    q: 'Lỡ xóa hội thoại hoặc khách thì khôi phục được không?',
    a: 'Được, nếu mới xóa tạm: vào Thùng rác và bấm Khôi phục. Chỉ khi xóa vĩnh viễn thì dữ liệu mới không lấy lại được.',
    keywords: ['xóa', 'thùng rác', 'khôi phục'],
  },
];

export interface GuideViewer {
  role?: string | null;
  permissions?: string[] | null;
}

const OWNER_ROLES = ['orgadmin', 'org_admin', 'admin'];
const DEFAULT_STAFF_PERMISSIONS = [
  'inbox', 'orders', 'reminders', 'tickets', 'customers', 'tasks',
  'quick_replies', 'products', 'watermark', 'guides', 'tags',
];

export function isOwnerRole(role?: string | null): boolean {
  const r = (role || '').toLowerCase();
  return r === 'orgadmin' || r === 'org_admin';
}

function hasPermission(viewer: GuideViewer, key: string): boolean {
  const role = (viewer.role || '').toLowerCase();
  if (OWNER_ROLES.includes(role)) return true;
  if (viewer.permissions && viewer.permissions.length > 0) return viewer.permissions.includes(key);
  if (role === 'manager') return key !== 'payment';
  return DEFAULT_STAFF_PERMISSIONS.includes(key);
}

/** Chỉ hiện bài hướng dẫn mà người xem thực sự dùng được (tránh hướng dẫn trang họ không có quyền). */
export function visibleArticles(viewer: GuideViewer, articles: GuideArticle[] = GUIDE_ARTICLES): GuideArticle[] {
  return articles.filter((a) => {
    if (a.ownerOnly && !isOwnerRole(viewer.role)) return false;
    if (a.permissionKey && !hasPermission(viewer, a.permissionKey)) return false;
    return true;
  });
}

export function visibleChangelog(viewer: GuideViewer, items: ChangelogItem[] = CHANGELOG): ChangelogItem[] {
  return items.filter((c) => !c.ownerOnly || isOwnerRole(viewer.role));
}

export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

function matches(haystack: string[], query: string): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  const text = normalizeText(haystack.join(' '));
  return q.split(/\s+/).every((word) => text.includes(word));
}

export function searchArticles(articles: GuideArticle[], query: string): GuideArticle[] {
  return articles.filter((a) =>
    matches([a.title, a.summary, ...a.keywords, ...(a.steps ?? []), ...(a.tips ?? []), ...(a.warnings ?? [])], query),
  );
}

export function searchFaq(items: FaqItem[], query: string): FaqItem[] {
  return items.filter((f) => matches([f.q, f.a, ...f.keywords], query));
}


export interface QuickLink {
  label: string;
  href: string;
  /** Cụm từ (không dấu, chữ thường) xuất hiện trong bước thì gợi ý nút này */
  terms: string[];
}

/** Nút thao tác nhanh gắn vào các bước hướng dẫn. Chỉ trỏ tới trang có thật trong /dashboard. */
export const QUICK_LINKS: QuickLink[] = [
  { label: 'Mở Hộp thư', href: '/dashboard/inbox', terms: ['hop thu'] },
  { label: 'Mở Kết nối kênh', href: '/dashboard/settings/channels', terms: ['ket noi kenh', 'cai dat > kenh', 'trang kenh'] },
  { label: 'Mở Facebook', href: '/dashboard/settings/facebook', terms: ['facebook page', 'trang facebook'] },
  { label: 'Mở Cấu hình AI', href: '/dashboard/settings/ai', terms: ['tro ly ai', 'cau hinh ai', 'cai dat ai'] },
  { label: 'Mở Đơn hàng', href: '/dashboard/orders', terms: ['don hang'] },
  { label: 'Mở Sản phẩm', href: '/dashboard/products', terms: ['san pham'] },
  { label: 'Mở Khách hàng', href: '/dashboard/customers', terms: ['khach hang'] },
  { label: 'Mở Giao việc', href: '/dashboard/tasks', terms: ['giao viec'] },
  { label: 'Mở Nhắc việc', href: '/dashboard/reminders', terms: ['nhac viec'] },
  { label: 'Mở Trả lời nhanh', href: '/dashboard/quick-replies', terms: ['tra loi nhanh'] },
  { label: 'Mở Nhãn', href: '/dashboard/tags', terms: ['nhan khach', 'quan ly nhan'] },
  { label: 'Mở Gửi tin hàng loạt', href: '/dashboard/broadcast', terms: ['gui tin hang loat', 'tin hang loat'] },
  { label: 'Mở Báo cáo', href: '/dashboard/reports', terms: ['bao cao'] },
  { label: 'Mở Giờ hành chính', href: '/dashboard/settings/business-hours', terms: ['gio hanh chinh'] },
  { label: 'Mở SLA', href: '/dashboard/settings/sla', terms: ['sla'] },
  { label: 'Mở Chống khóa', href: '/dashboard/settings/anti-ban', terms: ['chong khoa', 'chong ban'] },
  { label: 'Mở Nhân viên', href: '/dashboard/settings/staff', terms: ['nhan vien & phan quyen', 'phan quyen', 'moi nhan vien', 'them nhan vien'] },
  { label: 'Mở Hiệu suất nhân viên', href: '/dashboard/staff-performance', terms: ['hieu suat nhan vien'] },
  { label: 'Mở Hỗ trợ & Ticket', href: '/dashboard/tickets', terms: ['ticket'] },
  { label: 'Mở Thùng rác', href: '/dashboard/trash', terms: ['thung rac'] },
  { label: 'Mở Watermark', href: '/dashboard/watermark', terms: ['watermark'] },
  { label: 'Mở Hồ sơ cá nhân', href: '/dashboard/profile', terms: ['ho so ca nhan', 'doi mat khau'] },
  { label: 'Mở Thanh toán', href: '/dashboard/settings/payment', terms: ['thanh toan'] },
  { label: 'Cài app (PWA)', href: '/dashboard/install', terms: ['cai app', 'cai dat ung dung', 'pwa'] },
];

/** Các nút nhanh phù hợp với một bước (tối đa `limit`, loại trùng href). */
export function stepQuickLinks(step: string, excludeHref?: string, limit = 3): QuickLink[] {
  const text = normalizeText(step);
  const seen = new Set<string>();
  const result: QuickLink[] = [];
  for (const link of QUICK_LINKS) {
    if (link.href === excludeHref || seen.has(link.href)) continue;
    if (link.terms.some((t) => text.includes(t))) {
      seen.add(link.href);
      result.push(link);
      if (result.length >= limit) break;
    }
  }
  return result;
}
