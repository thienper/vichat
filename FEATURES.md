# 🚀 HỆ THỐNG PHẦN MỀM VICHAT - TÀI LIỆU CHỨC NĂNG TOÀN BỘ DỰ ÁN (CẬP NHẬT 2026)

> **ViChat (VIETNAM CHAT)** là nền tảng **SaaS Quản lý Bán hàng & Chăm sóc Khách hàng Đa kênh Hợp nhất (Omnichannel CRM & AI Assistant)** chuyên nghiệp dành cho Doanh nghiệp vừa & nhỏ (SME), Chủ Shop Online và Đội ngũ Telesales/Tư vấn viên tại Việt Nam.

---

## 📌 THÔNG TIN TỔNG QUAN HỆ THỐNG

- **Tên dự án**: ViChat (VIETNAM CHAT SaaS Platform)
- **Kiến trúc Hệ thống**:
  - **Frontend User (`frontend/`)**: Next.js 16 (App Router, Turbopack, Tailwind CSS v4, Lucide Icons, Socket.io-client, Radix UI/shadcn).
  - **Frontend SuperAdmin (`frontend-admin/`)**: Next.js App Router dành cho quản trị viên tối cao quản lý tenant, doanh thu, tài khoản, cấu hình hệ thống.
  - **Backend API (`backend/`)**: NestJS Module-based Architecture, Prisma ORM, PostgreSQL, Redis/BullMQ, Socket.io Realtime Gateway, Cloudflare R2 Storage, AI Integration (Google Gemini / OpenAI).
- **Giao diện & Trải nghiệm (UI/UX)**: Phong cách **Modern Claymorphism & Glassmorphic Neo-SaaS**, tích hợp bộ Chuyển đổi Giao diện Sáng/Tối (Light/Dark Theme System), phông chữ Tiếng Việt chuẩn tự lưu trữ (`Be Vietnam Pro` & `Plus Jakarta Sans`).

---

## 🗺️ DANH SÁCH TOÀN BỘ 30 MÀN HÌNH & PHÂN HỆ CHI TIẾT CỦA USER FRONTEND

Dưới đây là danh mục chi tiết 100% tất cả các trang, đường dẫn route thực tế và chức năng hiện hữu trong thư mục `frontend/src/app`:

---

### 1. 🏠 Cổng Thông Tin & Xác Thực (Public & Authentication)

1. **Trang chủ & Giới thiệu Giải pháp (`/`)**:

   - Hero section với hiệu ứng Text Reveal, Magnetic CTA Buttons, Live Simulation Cockpit tương tác hộp thư mẫu trên khung viền Macbook.
   - Thống kê đối tác nền tảng đồng bộ trực tiếp: Zalo cá nhân, Zalo OA, Facebook, Instagram, Shopee, Telegram, TikTok.
   - Bảng tính toán lợi tức đầu tư (ROI Calculator), Bảng so sánh các gói cước dịch vụ (Starter, Pro, Enterprise) đồng bộ realtime từ database.
   - Khung câu hỏi thường gặp (Interactive FAQ Accordion) và Footer chuẩn SEO.
2. **Trang Đăng nhập (`/login`)**:

   - Đăng nhập bảo mật bằng Email và Mật khẩu.
   - Tích hợp khung demo AI bán hàng tự động trực quan (Live AI Showcase) và thống kê mạng xã hội.
   - Hỗ trợ lưu phiên làm việc (`Remember me`), phân quyền tự động theo vai trò (ORGADMIN, MANAGER, STAFF).
3. **Trang Đăng ký Tài khoản Dùng thử (`/register` hoặc `/login?mode=register`)**:

   - Đăng ký tài khoản doanh nghiệp mới với quy trình xác thực mã OTP gửi qua Email.
   - Tự động khởi tạo Không gian làm việc (Tenant/Organization) độc lập và kích hoạt gói dùng thử PRO.
4. **Trang Quên Mật khẩu (`/forgot-password`)**:

   - Yêu cầu cấp lại mật khẩu qua Email xác thực token bảo mật, chống tấn công brute-force.
5. **Trang Kích hoạt Tài khoản (`/activate`)**:

   - Tiếp nhận token kích hoạt từ liên kết mời thành viên hoặc email đăng ký để mở khóa quyền truy cập.
6. **Trang Chính sách & Điều khoản (`/policy`)**:

   - Trình bày chi tiết Chính sách bảo mật thông tin, Quyền riêng tư người dùng, Điều khoản dịch vụ và cam kết bảo vệ dữ liệu khách hàng.

---

### 2. 📊 Bảng Điều Khiển Tổng Quan (Dashboard Overview - `/dashboard`)

7. **Trung Tâm Chỉ Huy Tổng Quan (`/dashboard`)**:
   - **Thẻ Chào mừng Cá nhân hóa (Welcome Card)**: Lời chào tự động theo thời gian trong ngày (sáng/chiều/tối), hiển thị tên chủ shop/nhân viên và cảnh báo số hội thoại tồn đọng.
   - **Thanh Trạng thái Đa kênh Thời gian thực (`FloatingChannelBar`)**: Giám sát trực tiếp trạng thái kết nối Live Socket của Zalo, Facebook Fanpage, Telegram.
   - **Lưới 7 Thẻ KPI Vận hành**: Thống kê Tài khoản/Kênh kết nối, Tổng khách hàng, Tổng cuộc hội thoại, Tin nhắn trong ngày, Tin nhắn chưa đọc, Khách hàng mới hôm nay, Lịch hẹn/nhắc việc cần xử lý.
   - **Biểu đồ Tương tác Thời gian thực (Interaction Trends)**: Biểu đồ xu hướng tin nhắn đến (inbound) và tin nhắn gửi đi (outbound) theo mốc 7, 14, hoặc 30 ngày.
   - **Danh sách Hội thoại Cần Phản hồi Ngay (Unreplied & New Queue)**: Hàng đợi ưu tiên danh sách khách hàng đang chờ chat kèm đồng hồ đếm ngược thời gian phản hồi.
   - **Lối tắt Truy cập Nhanh (Quick Access Grid)**: Chuyển hướng 1-chạm đến các module trọng yếu.

---

### 3. 💬 Hộp Thư Hợp Nhất Đa Kênh (Omnichannel Inbox - `/dashboard/inbox`)

8. **Hộp Thư Hội Thoại Trực Tuyến Hợp Nhất (`/dashboard/inbox`)**:
   - **Cột Trái (Danh sách Hội thoại)**:
     - Lọc hội thoại theo tab: *Của tôi, Tất cả, Chưa ai nhận, Chưa đọc, Đã ghim, Nhóm chat*.
     - Lọc theo từng Kênh kết nối riêng biệt hoặc theo Hệ thống Nhãn (Tags).
     - Tìm kiếm khách hàng theo tên, số điện thoại, nội dung tin nhắn gần nhất.
     - Huy hiệu thông báo tin chưa đọc, biểu tượng nền tảng (Zalo, Facebook, Telegram, Instagram), nhãn màu phân loại.
   - **Cột Giữa (Khung Chat Đa Phương Tiện & Thao Tác Nhanh)**:
     - Nhận và gửi tin nhắn thời gian thực qua Webhook & WebSocket Gateway.
     - Hỗ trợ gửi tin nhắn Văn bản, Hình ảnh, Video, Tài liệu (PDF, Word, Excel, ZIP tải lên Cloudflare R2), Danh thiếp, Vị trí bản đồ, Nhãn dán (Sticker).
     - Xem trước ảnh phóng to (Lightbox Preview Modal), Chuyển tiếp tin nhắn (Forward Message Modal), Ghim tin nhắn quan trọng (Pinned Messages Banner).
     - Lên lịch hẹn giờ gửi tin nhắn tự động cho khách hàng (`ScheduledMessageModal`).
     - Bộ gõ mẫu trả lời nhanh bằng phím tắt `/` (`Quick Replies`) với khả năng tự động thay thế biến `{ten}`, `{phone}`, `{nv}`, `{ngay}`, `{gio}`.
     - Bộ chọn Emoji tích hợp, Thanh công cụ thả cảm xúc và thao tác tin nhắn (`MessageActionBar`).
     - Tùy chọn hội thoại: Bật/tắt Trợ lý AI tự động cho riêng hội thoại, Khóa VIP, Tắt thông báo (Mute), Chuyển vào thùng rác.
     - Đánh dấu trạng thái xử lý: *Hoàn tất / Đang mở*.
     - Nút gọi nhanh Modal Tạo đơn hàng (`CreateOrderModal`).
   - **Cột Phải (Khung Thông Tin Khách Hàng 360 Độ)**:
     - Xem và cập nhật thông tin định danh: Avatar, Tên, Số điện thoại, Email, Địa chỉ giao hàng.
     - Gắn/xóa nhiều Nhãn (Multi-tagging) trực tiếp từ Tag Cache.
     - Phân công nhân viên chăm sóc phụ trách cuộc trò chuyện.
     - Quản lý Ghi chú nội bộ (Customer Notes) giữa các nhân viên.
     - Thống kê lịch sử đơn hàng và tổng giá trị chi tiêu của khách hàng.
     - Danh mục File/Hình ảnh/Link đã trao đổi trong quá khứ.

---

### 4. 🎫 Trung Tâm Tiếp Nhận & Hỗ Trợ Kỹ Thuật (Tickets Support - `/dashboard/tickets`)

9. **Hệ Thống Quản Lý Ticket Hỗ Trợ (`/dashboard/tickets`)**:
   - Kênh trao đổi trực tiếp, bảo mật giữa Doanh nghiệp/Chủ shop và Đội ngũ Kỹ thuật SuperAdmin ViChat.
   - **Phân loại Trạng thái Ticket**: *Đang mở (Open), Đang xử lý (In Progress), Đã giải quyết (Resolved), Đã đóng (Closed)*.
   - **Mức độ Ưu tiên**: *Thấp, Bình thường, Cao, Khẩn cấp (Urgent)* kèm chỉ số cảnh báo SLA.
   - **Giao diện Chat Ticket Realtime (`TicketChatPane`)**:
     - Trao đổi tin nhắn hai chiều với Quản trị viên hệ thống qua Socket.
     - Đính kèm ảnh minh họa lỗi hoặc tài liệu đính kèm.
     - Đánh giá chất lượng hỗ trợ và đóng ticket khi hoàn thành.
   - Modal tạo mới ticket với biểu mẫu phân loại danh mục sự cố (`CreateTicketModal`).

---

### 5. 🛍️ Quản Lý Đơn Hàng & Chốt Đơn AI (Orders Management - `/dashboard/orders`)

10. **Quản Lý Đơn Hàng Bán Hàng Đa Kênh (`/dashboard/orders`)**:
    - **Thống kê Phễu Trạng thái Đơn hàng**: *Chờ tiếp nhận (Pending) ➔ Đang xử lý (Processing) ➔ Đang giao hàng (Shipping) ➔ Hoàn thành (Completed) ➔ Đã hủy (Cancelled)*.
    - Tổng hợp Doanh thu bán hàng tích lũy từ các đơn hoàn thành.
    - **Phân biệt Nguồn Tạo Đơn**:
      - 🤖 **AI Chốt đơn**: Đơn hàng do Trợ lý AI tự động tư vấn, chốt và tạo thông qua chat.
      - 👤 **Nhân viên**: Đơn hàng do tư vấn viên tạo thủ công trong ô chat hoặc tại trang Quản lý đơn hàng.
    - **Bảng dữ liệu Đơn hàng Chi tiết**: Mã đơn hàng, Tên khách hàng, SĐT, Địa chỉ nhận hàng, Danh sách sản phẩm, Đơn vị vận chuyển, Tổng tiền thanh toán, Nút xem nhanh cuộc hội thoại tương ứng.
    - Modal Tạo đơn hàng nhanh (`CreateOrderModal`) và Modal Chi tiết/Cập nhật trạng thái đơn hàng.

---

### 6. 👥 Quản Lý Khách Hàng (Customer CRM - `/dashboard/customers`)

11. **Cơ Sở Dữ Liệu Khách Hàng Tập Trung (`/dashboard/customers`)**:
    - Danh bạ khách hàng gom từ mọi kênh Zalo, Facebook, Telegram, Instagram.
    - **Nhóm Đối Tượng Khách Hàng (Customer Segmentation / Groups)**: Tạo và quản lý các phân khúc đối tượng khách hàng linh hoạt.
    - **Gộp Khách Hàng Đa Kênh (Customer Merging)**: Tính năng hợp nhất hồ sơ khi một khách hàng nhắn từ nhiều kênh khác nhau (Zalo, FB, SĐT) thành một hồ sơ khách hàng 360 độ thống nhất.
    - Bảng thông tin: Avatar, Họ tên, SĐT, Kênh tiếp cận, Nhãn phân loại, Nhân viên phụ trách, Ngày tạo.
    - Hỗ trợ chọn hàng loạt để gắn nhãn, gán nhân viên hoặc xuất dữ liệu.
    - Modal Xem & Chỉnh sửa Chi tiết Khách hàng chuyên sâu (`CustomerDetailModal`).

---

### 7. 📦 Quản Lý Sản Phẩm & Tồn Kho (Product Catalog - `/dashboard/products`)

12. **Danh Mục Sản Phẩm & Tri Thức Cho AI (`/dashboard/products`)**:
    - Quản lý danh sách sản phẩm, mã SKU, Giá bán, Giá niêm yết, Nhóm danh mục.
    - Quản lý thư viện hình ảnh sản phẩm chất lượng cao (upload ảnh hoặc nhập URL).
    - Quản lý các thuộc tính tùy chỉnh (Màu sắc, Kích thước, Dung tích, Chất liệu, v.v.).
    - **Đồng Bộ Vector AI (Semantic Search Embeddings)**: Tính toán vector ngữ nghĩa của sản phẩm để Trợ lý AI hiểu sâu về catalog, tìm kiếm và tư vấn sản phẩm chính xác cho khách hàng qua chat.
    - Chế độ xem Lưới thẻ (Grid View) và xem Bảng chi tiết (List View).
    - Modal Nhập sản phẩm hàng loạt từ file Excel/CSV (`ProductImportModal`).

---

### 8. 📋 Quản Lý Phân Công Công Việc (Task Assignment - `/dashboard/tasks`)

13. **Bảng Theo Dõi Tiến Độ Giao Việc (`/dashboard/tasks`)**:
    - Dành cho Cấp Quản lý (OrgAdmin / Manager) giám sát việc phân công khách hàng cho đội ngũ nhân viên.
    - Thống kê: Tổng số khách đã giao, Số khách chưa được nhân viên mở xem (`unviewedCount`), Số nhân viên đang trực tuyến xử lý việc.
    - Danh sách phân nhóm theo từng nhân viên: Xem danh sách các khách hàng đang thuộc trách nhiệm của từng nhân sự, thời gian giao và trạng thái tiếp nhận.

---

### 9. 📢 Tiếp Thị & Tự Động Hóa Gửi Tin (Broadcast & Automation - `/dashboard/broadcast`)

14. **Chiến Dịch Gửi Tin Hàng Loạt & Chăm Sóc Tự Động (`/dashboard/broadcast`)**:
    - **Chiến Dịch Gửi Tin Hàng Loạt (Broadcast Campaigns)**:
      - Tạo chiến dịch gửi tin thông báo khuyến mại, sự kiện theo 4 bước trực quan: Chọn Kênh ➔ Lọc Đối tượng theo Nhãn/Kênh ➔ Thiết kế Nội dung & Ảnh ➔ Lên lịch gửi tin.
      - Giám sát tiến độ gửi: Tổng gửi, Thành công, Thất bại, Tỷ lệ đọc.
    - **Quy Trình Chăm Sóc Tiếp Theo (Follow-up Automation)**:
      - Cấu hình chuỗi kịch bản gửi tin nhắn tự động theo thời gian sau khi khách hàng tương tác lần đầu hoặc sau khi mua hàng.
    - **Tự Động Chúc Mừng Sinh Nhật Khách Hàng (Birthday Automation)**:
      - Thống kê khách hàng có sinh nhật hôm nay / trong tháng.
      - Thư viện 8 mẫu lời chúc sinh nhật chuẩn hóa kèm mã voucher.
      - Cấu hình giờ vàng tự động gửi tin chúc mừng sinh nhật mỗi ngày.
    - **Khung Xem Trước Điện Thoại Trực Quan (Live Mobile Preview)**: Giả lập hiển thị tin nhắn thực tế trên màn hình smartphone.

---

### 10. ⏰ Quản Lý Nhắc Việc & Lịch Hẹn (Reminders & Appointments - `/dashboard/reminders`)

15. **Hệ Thống Quản Lý Lịch Hẹn & Nhắc Việc (`/dashboard/reminders`)**:
    - Quản lý các nhiệm vụ cần thực hiện, lịch gọi lại cho khách hàng, lịch giao hàng, lịch tái ký hợp đồng.
    - Phân loại theo tab trạng thái: *Tất cả, Chưa làm (Todo), Đang làm (Doing), Đã xong (Done)*.
    - Lọc theo Mức độ ưu tiên: *Cao (Gấp), Bình thường, Thấp*.
    - Cảnh báo Lịch hẹn Quá hạn (Overdue) và Lịch hẹn Đến hạn hôm nay (Due Today).
    - Phân quyền giao việc: Chủ shop giao cho nhân viên hoặc nhân viên tự tạo việc của mình.
    - Hỗ trợ tải lên ảnh minh chứng hoàn thành công việc.

---

### 11. 📉 Báo Cáo Hiệu Suất & Phân Tích (Analytics Reports - `/dashboard/reports`)

16. **Báo Cáo Hiệu Suất Vận Hành & Chăm Sóc Khách Hàng (`/dashboard/reports`)**:
    - Lọc dữ liệu linh hoạt theo mốc 7 ngày, 30 ngày hoặc Tùy chọn khoảng ngày bắt đầu/kết thúc.
    - Thống kê KPI cốt lõi: Tin nhắn khách gửi đến, Tin nhắn đã gửi đi (tách bạch tin gửi từ AI và từ Nhân viên), Khách hàng chưa phản hồi, Khách hàng mới.
    - **Biểu đồ Tỷ lệ Tin nhắn theo Kênh**: Phân bổ lưu lượng chat giữa Zalo, Facebook, Telegram.
    - **Bảng Xếp Hạng Hiệu Suất Nhân Viên (Staff Leaderboard)**: Đánh giá số hội thoại đã nhận, số tin đã phản hồi, thời gian phản hồi trung bình (First Response Time), tỷ lệ xử lý thành công.

---

### 12. 🏷️ Quản Lý Nhãn Phân Loại (Tagging System - `/dashboard/tags`)

17. **Hệ Thống Quản Lý Nhãn Hội Thoại & Khách Hàng (`/dashboard/tags`)**:
    - Quản lý các nhóm nhãn (Tag Groups) và danh sách nhãn chi tiết.
    - Bảng chọn màu sắc nhãn đa dạng (Tag Color Picker) với mã HEX chuẩn.
    - **Phân Vùng Phạm Vi Kênh Của Nhãn (Channel Scoping)**: Quy định nhãn áp dụng Toàn hệ thống (Global) hoặc chỉ dành riêng cho Kênh Zalo/Facebook cụ thể.
    - Hỗ trợ ghim thứ tự hiển thị của nhãn (Reorder), lưu trữ (Archive), khôi phục và tạo nhanh bộ nhãn mẫu bán hàng chuẩn.

---

### 13. ⚡ Thư Viện Trả Lời Nhanh (Quick Replies - `/dashboard/quick-replies`)

18. **Mẫu Tin Nhắn Trả Lời Nhanh (`/dashboard/quick-replies`)**:
    - Tạo các mẫu câu trả lời soạn sẵn cho các thông tin thường gặp (Số tài khoản, Bảng giá, Chính sách bảo hành, Địa chỉ chi nhánh).
    - Gán phím tắt nhanh bắt đầu bằng dấu `/` (Ví dụ: `/stk`, `/gia`, `/chao`).
    - Phân loại mẫu theo từng Thư mục chủ đề.
    - Hỗ trợ chèn biến số tự động `{ten}`, `{phone}`, `{nv}`, `{ngay}`, `{gio}` giúp tin nhắn mẫu vẫn mang tính cá nhân hóa cao.

---

### 14. 📄 AI Scan Tài Liệu & OCR (Document Scanner - `/dashboard/scan`)

19. **Trích Xuất Thông Tin Bằng Trí Tuệ Nhân Tạo (`/dashboard/scan`)**:
    - OCR Bill chuyển khoản ngân hàng: Nhận diện ảnh chụp biên lai Vietcombank, MB, Techcombank, MoMo... đọc mã giao dịch, số tiền, trạng thái đối soát.
    - Trích xuất danh sách đơn hàng viết tay của khách hàng trong đoạn chat để tự động tạo giỏ hàng.
    - Quét giấy tờ tùy thân & định danh khách hàng chuẩn eKYC phục vụ lưu hồ sơ CRM.

---

### 15. 🖼️ Đóng Dấu Bản Quyền Ảnh Hàng Loạt (Watermark Engine - `/dashboard/watermark`)

20. **Công Cụ Đóng Dấu Logo & Khung Ảnh Sản Phẩm (`/dashboard/watermark`)**:
    - Tải lên ảnh sản phẩm cần bảo vệ thương hiệu và logo bản quyền của shop.
    - Tùy chỉnh vị trí đóng dấu: 9 góc màn hình, kích thước, độ mờ (opacity) và khoảng cách lề.
    - Xử lý đóng dấu hàng loạt ảnh tốc độ cao trực tiếp trên trình duyệt bằng Canvas API và tải về file ZIP.

---

### 16. 🗑️ Thùng Rác & Phục Hồi Dữ Liệu (Trash / Recycle Bin - `/dashboard/trash`)

21. **Quản Lý Dữ Liệu Đã Xóa Tạm (`/dashboard/trash`)**:
    - Lưu trữ danh sách các cuộc hội thoại hoặc khách hàng đã bị xóa mềm (Soft Delete).
    - Cho phép Khôi phục (Restore) lại trạng thái hoạt động mà không làm mất lịch sử chat cũ.
    - Cho phép Quản trị viên xóa vĩnh viễn (Hard Delete) để làm sạch dung lượng.

---

### 17. 📖 Trung Tâm Hướng Dẫn Sử Dụng (User Guides - `/dashboard/guides`)

22. **Hệ Thống Hướng Dẫn & Tài Liệu Vận Hành (`/dashboard/guides`)**:
    - Tổng hợp các bài viết hướng dẫn từng bước: Kết nối Zalo chống khóa, Tạo app Facebook nhận webhook, Thiết lập Prompt cho AI Chatbot, Hướng dẫn phân quyền nhân viên.
    - Tích hợp video walkthrough hướng dẫn trực quan cho chủ shop mới bắt đầu.

---

### 18. ⚙️ CẤU HÌNH HỆ THỐNG & TÀI KHOẢN KÊNH (System Settings)

23. **Quản Lý Kết Nối Kênh Hội Thoại (`/dashboard/settings/channels`)**:

    - **Zalo Cá nhân & Zalo OA**: Đăng nhập quét mã QR realtime qua Socket connection, quản lý danh bạ bạn bè Zalo, tự động đồng bộ tin nhắn.
    - **Telegram Bot**: Nhập Bot Token từ BotFather để kích hoạt kênh chat Telegram bảo mật.
    - **Facebook Fanpage & Official Meta App**: Kết nối Fanpage qua OAuth hoặc Webhook.
    - **Instagram Messaging**: Kết nối tài khoản Instagram Business.
    - Quản lý trạng thái Bật/Tắt đồng bộ và Xóa kết nối kênh.
24. **Cấu Hình Meta Webhooks & Facebook App (`/dashboard/settings/facebook`)**:

    - Khai báo App ID, App Secret, Verify Token và sao chép Callback URL hệ thống để nhận tin nhắn và bình luận trực tiếp từ Graph API.
    - Cấu hình kịch bản tự động ẩn bình luận chứa số điện thoại để chống cướp khách.
25. **Hệ Thống Chống Khóa Tài Khoản Zalo (`/dashboard/settings/anti-ban`)**:

    - **Bộ giáp bảo vệ tài khoản Zalo cá nhân**:
      - Giới hạn số lượng tin nhắn tối đa gửi đi trong ngày.
      - Cài đặt thời gian giãn cách ngẫu nhiên giữa 2 tin nhắn liên tiếp (ví dụ: 15s - 45s).
      - Kỹ thuật trộn nội dung Spin-text tự động (`{Chào bạn|Hello|Xin chào}`) tránh thuật toán quét spam.
      - Cài đặt khung giờ nghỉ ngơi tự động dừng gửi tin nhắn vào ban đêm.
26. **Cấu Hình Trợ Lý Trí Tuệ Nhân Tạo AI (`/dashboard/settings/ai`)**:

    - Lựa chọn Model AI vận hành (Google Gemini 1.5 Flash/Pro, OpenAI GPT-4o).
    - Cài đặt Tính cách & Phong cách tư vấn của AI (Thân thiện, Lịch sự, Năng động, Chuyên gia bán hàng).
    - Nạp Cơ sở tri thức (Knowledge Base): Nhập quy định đổi trả, thông tin doanh nghiệp, chính sách vận chuyển để AI tự động tra cứu khi khách hỏi.
    - Bật/tắt chế độ AI tự động trả lời toàn hệ thống hoặc theo từng kênh.
27. **Cấu Hình Giờ Hành Chính & Lịch Nghỉ Lễ (`/dashboard/settings/business-hours`)**:

    - Thiết lập khung giờ mở cửa / đóng cửa chi tiết cho từng ngày trong tuần từ Thứ 2 đến Chủ nhật.
    - Tích hợp sẵn Danh mục Ngày nghỉ lễ chính thức của Việt Nam (Tết Dương lịch, Tết Nguyên Đán, Giỗ Tổ Hùng Vương, 30/4 - 1/5, Quốc khánh 2/9).
    - Cài đặt nội dung tin nhắn tự động trả lời khách hàng khi nhắn tin Ngoài giờ làm việc.
28. **Cấu Hình Cam Kết Thời Gian Phản Hồi SLA (`/dashboard/settings/sla`)**:

    - Bật/tắt tính năng theo dõi cam kết chất lượng dịch vụ SLA.
    - Thiết lập ngưỡng thời gian phản hồi tin nhắn đầu tiên của khách hàng (5 phút, 15 phút, 30 phút, 60 phút).
    - Tự động kích hoạt chuông cảnh báo và gửi thông báo khi có hội thoại chạm ngưỡng nguy cơ vi phạm SLA.
29. **Quản Lý Gói Dịch Vụ & Thanh Toán (`/dashboard/settings/payment`)**:

    - Hiển thị gói cước đang sử dụng (Starter, Pro, Enterprise), ngày hết hạn và hạn mức tài nguyên đã sử dụng (Kênh kết nối, Số nhân viên, Số tin nhắn AI).
    - Tích hợp hệ thống kiểm soát tính năng (`PackageFeaturesProvider` & `FeatureGate`).
    - Hỗ trợ gia hạn / nâng cấp gói cước trực tuyến qua Modal quét mã QR chuyển khoản VietQR tự động xác nhận giao dịch (`PaymentQrModal`).
30. **Quản Lý & Phân Quyền Nhân Sự (`/dashboard/settings/staff`)**:

    - Quản lý hạn ngạch nhân viên theo gói cước (`StaffQuota`).
    - Mời nhân viên mới qua Email kích hoạt tài khoản.
    - Hệ thống Phân quyền theo Vai trò (RBAC):
      - **Chủ Doanh Nghiệp (ORGADMIN)**: Toàn quyền quản trị hệ thống, thanh toán, phân quyền và cấu hình.
      - **Quản Lý (MANAGER)**: Quản lý khách hàng, đơn hàng, giao việc và theo dõi báo cáo nhân viên.
      - **Nhân Viên (STAFF)**: Xử lý hội thoại, tư vấn khách hàng, tạo đơn hàng và thực hiện nhiệm vụ được giao.
    - Phân quyền chi tiết danh sách Kênh tài khoản mà nhân viên được phép truy cập.
    - Khóa tạm thời, Mở khóa, Đặt lại mật khẩu và Nhật ký hoạt động nhân sự.

---

## 🎨 HỆ THỐNG GIAO DIỆN & TÍNH NĂNG NỀN TẢNG (CORE UI FOUNDATION)

1. **Giao Diện Sáng / Tối Nhất Quán (Light / Dark Theme)**:
   - Hệ thống chuyển đổi mượt mà lưu trạng thái vào `localStorage`.
   - Dark mode tối ưu với bảng màu Slate đầm mắt (`#0F172A`, `#1E293B`), chữ tương phản cao, chống mỏi mắt cho tư vấn viên trực chat ca đêm.
2. **Typography Tiếng Việt Chuẩn**:
   - Sử dụng font tự lưu trữ native `Be Vietnam Pro` (phông nội dung) và `Plus Jakarta Sans` (phông tiêu đề), hiển thị sắc nét, không vỡ dấu trên iOS, Android, Windows, macOS.
3. **Bộ Quản Lý Banner Đa Năng**:
   - `TopHeaderBanner`: Thông báo toàn trang trên đỉnh đầu trang.
   - `DashboardInlineBanner`: Banner carousel truyền thông nội bộ và ưu đãi trong Dashboard.
   - `PopupModalBanner`: Modal pop-up thông báo định kỳ.

---

*Tài liệu được cập nhật và đồng bộ chuẩn xác 100% với cấu trúc mã nguồn thực tế của dự án ViChat SaaS.*
