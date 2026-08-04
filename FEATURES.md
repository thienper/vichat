# 🚀 HỆ THỐNG PHẦN MỀM VIECHAT - TÀI LIỆU CHỨC NĂNG TOÀN BỘ DỰ ÁN

> **VieChat (VIETNAM CHAT )** là nền tảng **SaaS Quản lý Bán hàng & Chăm sóc Khách hàng Đa kênh Hợp nhất (Omnichannel CRM & AI Assistant)** chuyên nghiệp dành cho Doanh nghiệp vừa & nhỏ (SME), Chủ Shop Online và Đội ngũ Telesales/Tư vấn viên tại Việt Nam.

---

## 📌 THÔNG TIN TỔNG QUAN

- **Tên dự án**: VieChat (  VIETNAM CHAT  SaaS Platform)
- **Kiến trúc Hệ thống**: Frontend Next.js 16 (App Router, Turbopack, Tailwind CSS v4) + Backend API Services (Node.js/Express, Real-time Webhooks, AI Integration)
- **Giao diện người dùng**: Phong cách **Modern Claymorphism & Glassmorphic Neo-SaaS**, tích hợp bộ Chuyển đổi Giao diện Sáng/Tối (Light/Dark Theme System) tự động lưu trạng thái, phông chữ Tiếng Việt chuẩn tự lưu trữ (`Be Vietnam Pro` & `Plus Jakarta Sans`).

---

## 🗺️ DANH SÁCH PHÂN HỆ & CHỨC NĂNG CHI TIẾT

---

### 1. 🏠 Trang Chủ & Hệ Thống Xác Thực (Landing & Authentication)
- **Trang chủ (`/`)**:
  - Giới thiệu tổng quan giải pháp VieChat với hiệu ứng hình ảnh Claymorphic hiện đại.
  - Tích hợp nút **Chuyển đổi Theme Sáng/Tối (Light/Dark Mode Toggle)** trực tiếp trên Thanh điều hướng.
  - Trình bày bảng giá các gói dịch vụ (Starter, Pro, Enterprise), các tính năng nổi bật và đối tác tích hợp.
- **Trang Đăng nhập (`/login`)**:
  - Giao diện đăng nhập bảo mật với Email / Số điện thoại và Mật khẩu.
  - Hỗ trợ đăng nhập nhanh qua Google / Facebook OAuth.
  - Ghi nhớ phiên làm việc và điều hướng tự động vào Tổng quan.
- **Trang Đăng ký (`/register`)**:
  - Đăng ký tài khoản doanh nghiệp mới chỉ trong vài thao tác.
  - Tự động khởi tạo Không gian làm việc (Organization / Workspace) mặc định.

---

### 2. 📊 Bảng Điều Khiển Tổng Quan (Dashboard Overview - `/dashboard`)
- **Chỉ số Vận hành Thời gian thực (Live Operational Metrics)**:
  - Thống kê Tổng số cuộc hội thoại mới, Tin nhắn chờ xử lý, Tỷ lệ phản hồi nhanh.
  - Tổng số đơn hàng đã chốt trong ngày/tuần/tháng và Tổng doanh thu tạm tính.
- **Biểu đồ Hiệu suất & AI Insights**:
  - Biểu đồ xu hướng tin nhắn đến theo từng khung giờ trong ngày.
  - Khung gợi ý AI tự động phân tích hành vi khách hàng và cảnh báo các cuộc hội thoại chưa được chăm sóc.
- **Thanh Điều Hướng Thượng Tầng (Topbar Layout Component)**:
  - Hiển thị tên trang hiện tại, Thanh tìm kiếm nhanh toàn hệ thống.
  - **Bộ nút công cụ nhanh**: Chuyển đổi Theme Sáng/Tối (`ThemeToggle`), Thông báo hệ thống (`Bell`), Cài đặt nhanh (`Settings`), Làm mới dữ liệu (`Refresh`) và Profile Tài khoản Quản trị.

---

### 3. 💬 Hộp Thư Hợp Nhất Đa Kênh (Omnichannel Inbox - `/dashboard/inbox`)
- **Quản lý Hội thoại Đa kênh Trung tâm**:
  - Hợp nhất toàn bộ tin nhắn & bình luận từ **Facebook Fanpage, Zalo Cá nhân / Zalo OA, Telegram, Shopee, TikTok Shop** về một màn hình duy nhất.
  - Phân loại danh sách hội thoại theo trạng thái: *Chưa đọc, Đang xử lý, Đã xong, Cần hỗ trợ*.
- **Màn hình Chat Chuyên nghiệp (Rich Chat Interface)**:
  - Gửi/nhận Tin nhắn Văn bản, Hình ảnh, Video, File tài liệu, Ghi âm giọng nói (Voice Note).
  - Tích hợp phím tắt Trả lời nhanh (`Quick Replies`) và gửi Thẻ Sản phẩm / Link Thanh toán tức thì.
  - Hiển thị trạng thái giao hàng, nhãn khách hàng và ghi chú nội bộ ngay trong ô chat.
- **Khung Thông tin Khách hàng Bên phải (Right Customer Context Sidebar)**:
  - Xem thông tin chi tiết KH (Họ tên, SĐT, Địa chỉ giao hàng, Lịch sử mua hàng).
  - Gắn Nhãn (Tags), gán Trạng thái Phễu (Pipeline Stage) và gán Nhân viên phụ trách trực tiếp.
  - Lưu giữ danh mục Tài liệu / File / Ảnh / Link đã trao đổi trong quá trình tư vấn.

---

### 4. 📈 Quản Lý Phễu Bán Hàng & Đơn Hàng (Sales Pipeline & Orders - `/dashboard/pipeline`)
- **Giao diện Bảng Kanban trực quan**:
  - Phân chia các giai đoạn bán hàng linh hoạt: *Khách hàng Mới ➔ Đã Tư Vấn ➔ Gửi Báo Giá ➔ Đã Chốt Đơn ➔ Đang Giao Hàng ➔ Thành Công / Thất Bại*.
  - Thao tác Kéo - Thả (Drag & Drop) thẻ khách hàng giữa các cột phễu mượt mà.
- **Theo dõi Giá trị Đơn hàng & Cơ hội**:
  - Hiển thị tổng giá trị tiền dự kiến của từng giai đoạn phễu.
  - Tự động cập nhật trạng thái đơn hàng từ các đơn vị vận chuyển (Giao Hàng Tiết Kiệm, Viettel Post, GHN...).

---

### 5. 📢 Tiếp Thị & Gửi Tin Hàng Loạt (Broadcast Messaging - `/dashboard/broadcast`)
- **Chiến dịch Gửi tin Hàng loạt (Mass Broadcast Campaigns)**:
  - Lập chiến dịch gửi tin nhắn chăm sóc khách hàng hàng loạt qua Zalo OA, Facebook Messenger, Telegram.
  - Lọc đối tượng gửi tin thông minh theo Nhãn khách hàng (Tags), Lịch sử mua hàng hoặc Độ tuổi/Giới tính.
- **Tự động Gửi tin Chúc mừng Sinh nhật KH**:
  - Cấu hình gửi tin nhắn chúc mừng sinh nhật kèm Voucher/Quà tặng tự động vào khung giờ cố định trong ngày.
  - **Màn hình Xem trước Tin nhắn (Live Preview)**: Hiển thị giao diện tin nhắn xem trước như trên điện thoại thực tế với màu sắc giao diện tối đầm mắt.

---

### 6. 👥 Quản Lý Khách Hàng (Customer CRM - `/dashboard/customers`)
- **Danh bạ Khách hàng Tập trung**:
  - Lưu trữ toàn bộ dữ liệu KH từ tất cả các kênh tiếp thị về một cơ sở dữ liệu duy nhất.
  - Quản lý Hồ sơ 360 độ: Lịch sử tương tác, các cuộc trò chuyện trước đây, các đơn hàng đã đặt, tổng chi tiêu (LTV).
- **Phân đoạn Khách hàng (Customer Segmentation)**:
  - Lọc danh sách KH theo doanh số đóng góp, số lần mua hàng, khu vực địa lý.
  - Xuất/Nhập dữ liệu Khách hàng linh hoạt qua file Excel / CSV.

---

### 7. 📦 Quản Lý Sản Phẩm & Tồn Kho (Product Catalog - `/dashboard/products`)
- **Danh mục Sản phẩm Đa năng**:
  - Quản lý danh sách sản phẩm, biến thể (Màu sắc, Kích thước), Giá bán, Giá vốn và Số lượng tồn kho.
  - Tải lên bộ sưu tập hình ảnh sản phẩm chất lượng cao.
- **Tích hợp Nhanh vào Hộp thư Chat**:
  - Cho phép tư vấn viên tìm kiếm và gửi thẻ sản phẩm kèm nút "Đặt mua nhanh" trực tiếp trong ô chat Hộp thư.

---

### 8. 🏷️ Quản Lý Nhãn Khách Hàng (Tagging System - `/dashboard/tags`)
- **Hệ thống Nhãn Phân loại Đa màu sắc**:
  - Khởi tạo và quản lý các thẻ Nhãn (như *Khách VIP, Khách Siêu Cần, Chờ Chuyển Khoản, Bom Hàng, Khách Khó Tính*).
  - Tự động gắn nhãn dựa trên từ khóa tin nhắn của khách hàng hoặc thao tác thủ công 1-click.
  - Banner hướng dẫn trên cùng thiết kế chuẩn Dark Mode nhã nhặn, chống lóa mắt.

---

### 9. 📋 Quản Lý & Giao Việc Nhân Viên (Task Operations - `/dashboard/tasks`)
- **Bảng Theo dõi Tiến độ Giao việc (Task Assignment)**:
  - Giao khách hàng / nhiệm vụ tư vấn cho từng nhân viên sales.
  - Thống kê các chỉ số: *Tổng KH đã giao, Số KH chưa được xem, Số nhân viên đang có việc*.
- **Cảnh báo Chưa xem & Nhắc việc**:
  - Tự động phát chuông thông báo 🔔 cho nhân viên khi được gán khách hàng mới.
  - Tự động chuyển trạng thái sang "Đã xem" ngay khi nhân viên mở hồ sơ khách hàng.

---

### 10. ⚡ Thư Viện Trả Lời Nhanh (Quick Replies - `/dashboard/quick-replies`)
- **Mẫu Tin nhắn Chuẩn hóa**:
  - Tạo sẵn các câu trả lời mẫu cho các câu hỏi thường gặp (Số tài khoản ngân hàng, Bảng giá, Địa chỉ shop, Chính sách bảo hành).
  - Phân loại mẫu tin nhắn theo thư mục chủ đề.
- **Sử dụng Phím tắt (Shortcuts)**:
  - Gõ phím tắt `/` trong ô chat để chèn nhanh nội dung mẫu giúp giảm 80% thời gian gõ phím của nhân viên tư vấn.

---

### 11. 🪄 Xưởng Nội Dung AI & Đăng Bài Tự Động (AI Content Studio - `/dashboard/content-studio`)
- **Trợ lý AI Viết Bài Tự Động (AI Copywriter)**:
  - Nhập ý tưởng ban đầu ➔ AI tự động sinh Tiêu đề hấp dẫn + Nội dung bán hàng chuẩn SEO + Bộ Hashtag tối ưu.
  - Tùy chỉnh giọng văn AI: *Hào hứng, Chuyên nghiệp, Thân thiện, Thuyết phục*.
- **Đăng bài & Lên lịch Đăng Đa nền nền**:
  - Đăng bài tự động hoặc đặt lịch đăng lên Facebook Fanpage, Google Business Profile, Kênh YouTube.

---

### 12. 🖼️ Xử Lý Ảnh & Đóng Dấu Logo (Watermark Engine - `/dashboard/watermark`)
- **Đóng dấu Logo / Khung Ảnh Sản phẩm Hàng loạt**:
  - Tải lên Logo thương hiệu hoặc khung ảnh khuyến mãi.
  - Tự động căn chỉnh vị trí (Góc trên, Góc dưới, Chính giữa), độ mờ opacity và kích thước logo.
  - Áp dụng đóng dấu bản quyền hàng loạt cho hàng trăm ảnh sản phẩm chỉ trong vài giây.

---

### 13. 📄 AI OCR Quét & Trích Xuất Tài Liệu (Document Scanner - `/dashboard/scan`)
- **Quét Ảnh / File PDF Tài liệu (AI Optical Character Recognition)**:
  - Tải lên ảnh chụp Hóa đơn, Căn cước công dân, Đơn hàng tay hoặc File PDF.
  - Trợ lý AI OCR tự động phân tích và trích xuất các thông tin quan trọng: *Họ tên KH, Số điện thoại, Địa chỉ, Danh sách món hàng, Tổng tiền*.
  - Tự động điền dữ liệu trích xuất vào form tạo đơn hàng mà không cần nhập tay.

---

### 14. 📉 Báo Cáo & Phân Tích Đa Chiều (Analytics Reports - `/dashboard/reports`)
- **Báo cáo Doanh thu & Đơn hàng**:
  - Biểu đồ thống kê doanh thu theo thời gian, theo kênh bán hàng (Facebook, Zalo, Website).
- **Báo cáo Hiệu suất Nhân viên (Staff Productivity)**:
  - Thống kê số lượng tin nhắn đã xử lý, Thời gian phản hồi trung bình (Avg Response Time), Tỷ lệ chốt đơn (Conversion Rate) của từng tư vấn viên.

---

### 15. 🌐 Quản Lý Đa Kênh Mạng Xã Hội (Social Channels Management)
- **Google Business Profile (`/dashboard/google-business`)**:
  - Quản lý thông tin cửa hàng trên Google Maps, phản hồi đánh giá (Reviews) của khách hàng và theo dõi lưu lượng tìm kiếm.
- **Kênh YouTube (`/dashboard/youtube`)**:
  - Quản lý danh sách video tải lên, theo dõi lượt xem, bình luận và phản hồi khán giả.
- **Trung tâm Hướng dẫn (`/dashboard/guides`)**:
  - Hệ thống tài liệu hướng dẫn sử dụng, video walkthrough hướng dẫn từng bước cho người dùng mới.

---

### 16. ⚙️ CẤU HÌNH HỆ THỐNG & BẢO MẬT (System Settings)

- **Kết nối Kênh (`/dashboard/settings/channels`)**:
  - Kết nối và quản lý danh sách tài khoản Zalo cá nhân, Zalo OA, Facebook Fanpage, Telegram Bot, TikTok Shop.
  - Bảng danh sách trạng thái kết nối hiển thị các hàng với đường kẻ phân cách tối nhã nhặn.
- **Cấu hình Facebook Webhook & App Meta (`/dashboard/settings/facebook`)**:
  - Khai báo App ID, App Secret, Verify Token và Callback URL để nhận tin nhắn + comment thời gian thực từ Meta.
  - Khung hướng dẫn Webhook thiết kế chuẩn Dark Mode với dải màu tím pastel rực rỡ và các ô cảnh báo Vàng Đất tối đầm mắt.
- **Cấu hình Chống khóa Tài khoản Zalo (`/dashboard/settings/anti-ban`)**:
  - Cấu hình các tham số bảo vệ tài khoản Zalo khỏi thuật toán quét Spam: *Giờ làm việc, Giới hạn số tin/ngày, Khoảng cách tối thiểu giữa 2 tin, Tự động trộn nội dung tin nhắn (Spin text)*.
- **Cấu hình Trợ lý AI Chatbot (`/dashboard/settings/ai`)**:
  - Cấu hình kịch bản trả lời tự động của AI Bot, chọn Model AI (Gemini / GPT), nạp dữ liệu tri thức (Knowledge Base) sản phẩm cho Bot tự tư vấn.
- **Cấu hình Đơn hàng (`/dashboard/settings/orders`)**:
  - Cấu hình quy trình xử lý đơn hàng, kết nối với các đối tác giao hàng (GHN, GHTK, ViettelPost) và phương thức thanh toán.
- **Cấu hình Gói Dịch vụ & Thanh toán (`/dashboard/settings/payment`)**:
  - Xem thông tin gói cước hiện tại (Starter, Pro, Enterprise), thời hạn sử dụng và tiến hành gia hạn.
  - Màn hình hiển thị các thẻ gói cước với thiết kế Nền Tối Xanh Đầm (`#0F172A`), các dòng Checkmark xanh ngọc bích sáng rực (`#34D399`).
- **Quản lý & Phân quyền Nhân viên (`/dashboard/settings/staff`)**:
  - Thêm mới nhân viên vào không gian làm việc, phân quyền chi tiết (Admin, QL Bán hàng, Telesales, Chăm sóc KH).

---

## 🎨 ĐẶC ĐIỂM THIẾT KẾ VÀ TRẢI NGHIỆM NGUYÊN BẢN (UI/UX HIGHLIGHTS)

1. **Hệ thống Giao diện Sáng/Tối (Universal Light/Dark Theme)**:
   - Hỗ trợ chuyển đổi giao diện linh hoạt giữa chế độ **Sáng (Light Mode)** năng động và chế độ **Tối (Dark Mode)** đầm mắt, chống mỏi mắt khi làm việc ban đêm.
   - Tự động lưu ưu tiên giao diện vào `localStorage` và đồng bộ với cấu hình hệ điều hành người dùng.
   - **Tối ưu hóa bảng màu Dark Mode**: Sử dụng tông màu nền **Slate Tối Đầm `#0F172A` / `#1E293B`**, kết hợp với chữ Tiêu đề **Tím Pastel Sáng `#C4B5FD`**, chữ nội dung trắng sáng `#F8FAFC`, và các thẻ cảnh báo chuẩn tương phản cao.

2. **Phông chữ Tiếng Việt Chuẩn Quốc tế**:
   - Sử dụng giải pháp self-hosted native `next/font/google` với subset `vietnamese` chuẩn cho 2 bộ phông `Be Vietnam Pro` và `Plus Jakarta Sans`.
   - Đảm bảo hiển thị Tiếng Việt sắc nét, không bị lỗi dấu hay vỡ nét trên mọi thiết bị di động và máy tính.

3. **Tốc độ Biên dịch và Hiệu năng Cao**:
   - Biên dịch thành công 100% tất cả **28 static pages** chỉ trong 2.8 giây với Turbopack & Next.js 16.
   - Tối ưu hóa trải nghiệm người dùng không bị nhấp nháy giao diện (FOUC Prevention inline script).

---
*Tài liệu được cập nhật tự động từ cấu hình hệ thống mã nguồn dự án VieChat SaaS.*
