# 🎨 VICHAT CLEAN SAAS DESIGN SYSTEM SPECIFICATION (DESIGN.MD)

> **Tài liệu Đặc Tả Thiết Kế Hệ Thống Giao Diện ViChat Omnichannel SaaS**  
> *Quy chuẩn tái thiết kế giao diện Clean, Crisp & High-Converting (theo ngôn ngữ thiết kế chuẩn quốc tế từ hình mẫu tham chiếu [1920w light.png](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/1920w%20light.png)).*  
> *Loại bỏ hoàn toàn phong cách nặng nề/AI-overload cũ. Giữ nguyên 100% màu sắc tím thương hiệu, toàn bộ phân hệ menu, tính năng và logic nghiệp vụ hiện có.*

---

## 📌 MỤC LỤC CHI TIẾT
1. [Triết Lý Thiết Kế & Phong Cách Chủ Đạo (Core Philosophy)](#1-triết-lý-thiết-kế--phong-cách-chủ-đạo-core-philosophy)
2. [Hệ Thống Phông Chữ Chuẩn: BT Beau Sans & Typography Scale](#2-hệ-thống-phông-chữ-chuẩn-bt-beau-sans--typography-scale)
3. [Bảng Màu Thương Hiệu & Design Tokens (Color Palette & Dark/Light Mode)](#3-bảng-màu-thương-hiệu--design-tokens-color-palette--darklight-mode)
4. [Quy Chuẩn Bo Góc, Viền Hairline & Đổ Bóng Khuếch Tán (Radii & Shadows)](#4-quy-chuẩn-bo-góc-viền-hairline--đổ-bóng-khuếch-tán-radii--shadows)
5. [Đặc Tả Chi Tiết Giao Diện Bảng Điều Khiển (Dashboard Overview UI)](#5-đặc-tả-chi-tiết-giao-diện-bảng-điều-khiển-dashboard-overview-ui)
   - 5.1. [Sidebar Navigation (Thanh Menu Trái)](#51-sidebar-navigation-thanh-menu-trái)
   - 5.2. [Topbar Header (Thanh Điều Hướng Thượng Tầng)](#52-topbar-header-thanh-điều-hướng-thượng-tầng)
   - 5.3. [Hero Greeting & Action Bar (Khung Chào & Nút Thao Tác Nhanh)](#53-hero-greeting--action-bar-khung-chào--nút-thao-tác-nhanh)
   - 5.4. [Bento KPI Cards Grid (Hệ Thống 7 Thẻ Chỉ Số Vận Hành)](#54-bento-kpi-cards-grid-hệ-thống-7-thẻ-chỉ-số-vận-hành)
   - 5.5. [Biểu Đồ Tin Nhắn & Phễu Bán Hàng (Chart & Sales Pipeline)](#55-biểu-đồ-tin-nhắn--phễu-bán-hàng-chart--sales-pipeline)
   - 5.6. [Hàng Đợi Khách Hàng & Trạng Thái AI (Live Queue & AI Monitor)](#56-hàng-đợi-khách-hàng--trạng-thái-ai-live-queue--ai-monitor)
   - 5.7. [Lưới Truy Cập Nhanh & Floating Channel Bar](#57-lưới-truy-cập-nhanh--floating-channel-bar)
6. [Đặc Tả Chi Tiết Trang Đăng Nhập & Đăng Ký (Unified Auth UI)](#6-đặc-tả-chi-tiết-trang-đăng-nhập--đăng-ký-unified-auth-ui)
   - 6.1. [Cấu Trúc Split 2-Column Card Hiện Đại](#61-cấu-trúc-split-2-column-card-hiện-đại)
   - 6.2. [Cột Trái: Visual Showcase, Live Chat Simulation & Social Proof](#62-cột-trái-visual-showcase-live-chat-simulation--social-proof)
   - 6.3. [Cột Phải: Clean Auth Form (Tabs, Inputs, Button & OTP 6 Số)](#63-cột-phải-clean-auth-form-tabs-inputs-button--otp-6-số)
7. [Nguyên Tắc Hiệu Ứng Chuyển Động & Tương Tác (Motion Physics)](#7-nguyên-tắc-hiệu-ứng-chuyển-động--tương-tác-motion-physics)
8. [Lộ Trình Triển Khai Mã Nguồn (Step-by-Step Implementation Guide)](#8-lộ-trình-triển-khai-mã-nguồn-step-by-step-implementation-guide)

---

## 1. Triết Lý Thiết Kế & Phong Cách Chủ Đạo (Core Philosophy)

### 🎯 Tên phong cách: **VieChat Clean Omnichannel SaaS**
Lấy cảm hứng trực tiếp từ thiết kế chuẩn mực của hình mẫu **Pancake SaaS ([1920w light.png](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/1920w%20light.png))**, giao diện ViChat chuyển dịch triệt để từ phong cách nặng nề cũ (nhiều lớp bóng giả đồ chơi, phồng dập nhựa) sang chuẩn **Modern High-End SaaS**:

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│                               TRIẾT LÝ THIẾT KẾ CỐT LÕI                                  │
├─────────────────────────┬───────────────────────────┬────────────────────────────────────┤
│ 1. CLARITY OVER NOISE   │ 2. ULTRA-CRISP SURFACES   │ 3. PURPOSEFUL MOTION               │
│ Loại bỏ màu gradient gắt│ Viền 1px siêu mảnh sắc nét│ Chuyển động nhẹ dưới 200ms         │
│ Tập trung vào hội thoại │ Đổ bóng tự nhiên khuếch   │ Nhấc nhẹ 2px khi hover,            │
│ và số liệu kinh doanh   │ tán, không dùng bóng nặng │ phản hồi đàn hồi cơ học dứt khoát  │
└─────────────────────────┴───────────────────────────┴────────────────────────────────────┘
```

1. **Clarity Over Noise (Rõ Ràng Trên Hết)**:
   - Trọng tâm giao diện là **Cuộc trò chuyện khách hàng, Hiệu suất chốt đơn, Chỉ số SLA phản hồi và Phễu bán hàng**.
   - Bố cục thoáng đãng, phân cấp khoảng cách (whitespace) hợp lý theo hệ lưới 8pt chuẩn quốc tế.
2. **Ultra-Crisp Surfaces (Bề Mặt Sắc Nét)**:
   - Các thẻ Card dùng đường viền Hairline `1px` (`border-slate-200/80` ở chế độ Sáng, `border-slate-800` ở chế độ Tối).
   - Đổ bóng nhẹ khuếch tán diện rộng (`box-shadow: 0 1px 3px rgba(16, 24, 40, 0.06), 0 1px 2px rgba(16, 24, 40, 0.04)`), tạo độ sâu êm ái mà không bị nặng nề.
3. **Pill Badges & Subtle Highlights**:
   - Sử dụng các huy hiệu bo tròn (Pill Badge) nền màu pastel nhẹ kèm icon/emoji tinh tế (`bg-primary-50 text-primary-700 border-primary-200`) để định danh các danh mục và trạng thái.

---

## 2. Hệ Thống Phông Chữ Chuẩn: BT Beau Sans & Typography Scale

### 2.1. Phông Chữ Chủ Đạo: **BT Beau Sans**
Phông chữ chủ đạo chính thức theo hình mẫu thực tế là **`BT Beau Sans`** (kết hợp chuỗi Fallback an toàn: `Helvetica, Arial, sans-serif` và `Be Vietnam Pro` cho tiếng Việt):

```css
/* Khai báo Font Stack chuẩn trong Tailwind & CSS Variables */
:root {
  --font-sans: "BT Beau Sans", "Be Vietnam Pro", "Plus Jakarta Sans", Helvetica, Arial, sans-serif;
  --font-heading: "BT Beau Sans", "Plus Jakarta Sans", Helvetica, Arial, sans-serif;
  --font-mono: "Geist Mono", "JetBrains Mono", monospace;
}
```

### 2.2. Khai Báo Cấu Hình `@font-face` (Local Font Loading)
```css
/* frontend/src/app/globals.css */
@font-face {
  font-family: 'BT Beau Sans';
  src: url('/fonts/BTBeauSans-Light.woff2') format('woff2');
  font-weight: 300;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'BT Beau Sans';
  src: url('/fonts/BTBeauSans-Regular.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'BT Beau Sans';
  src: url('/fonts/BTBeauSans-Medium.woff2') format('woff2');
  font-weight: 500;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'BT Beau Sans';
  src: url('/fonts/BTBeauSans-SemiBold.woff2') format('woff2');
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: 'BT Beau Sans';
  src: url('/fonts/BTBeauSans-Bold.woff2') format('woff2');
  font-weight: 700;
  font-style: normal;
  font-display: swap;
}
```

### 2.3. Bảng Thang Đo Typography (Type Scale Matrix)

| Cấp Bậc | Lớp CSS / Tailwind | Kích Thước (px / rem) | Chiều Cao Dòng (Leading) | Khoảng Cách Chữ (Tracking) | Độ Đậm (Weight) | Ngữ Cảnh Sử Dụng |
|---|---|---|---|---|---|---|
| **Display / Hero** | `text-4xl sm:text-5xl` | 36px - 48px | `leading-[1.15]` (48-56px) | `tracking-tight` (-0.025em) | 700 / 800 | Headline lớn trang Auth, Hero Giới thiệu |
| **Section Title** | `text-2xl sm:text-3xl` | 24px - 30px | `leading-tight` (32-38px) | `tracking-tight` (-0.02em) | 600 / 700 | Tiêu đề khối giải pháp, Lời chào Dashboard |
| **Card / Widget Title** | `text-lg sm:text-xl` | 18px - 20px | `leading-snug` (24-26px) | `tracking-tight` (-0.015em) | 600 (SemiBold) | Tiêu đề Biểu đồ, Phễu bán hàng, Hàng đợi |
| **KPI Primary Metric** | `text-2xl sm:text-3xl` | 24px - 30px | `leading-none` (28-32px) | `tracking-tight tabular-nums` | 700 / 800 | Con số thống kê (Doanh thu, Hội thoại, Số tin) |
| **Body Large / Lead** | `text-base` | 16px (1.0rem) | `leading-relaxed` (24px) | `tracking-normal` | 400 / 500 | Đoạn văn mở đầu, Mô tả ngắn tính năng |
| **Body Regular** | `text-sm` | 14px (0.875rem) | `leading-relaxed` (20-22px) | `tracking-normal` | 400 (Regular) | Nội dung tin nhắn, Text bảng dữ liệu |
| **UI Interactive** | `text-xs sm:text-sm` | 12px - 14px | `leading-snug` (16-18px) | `tracking-normal` | 500 (Medium) | Nút bấm, Menu Sidebar, Tabs chuyển đổi |
| **Meta / Caption** | `text-xs` | 12px (0.75rem) | `leading-normal` (16px) | `tracking-normal` | 400 / 500 | Nhãn phụ, Thời gian (12p trước), Kênh phụ |
| **Pill / Micro-Badge** | `text-[11px] - text-xs` | 11px - 12px | `leading-none` | `tracking-wide font-semibold` | 600 / 700 | Tag trạng thái SLA, Kênh Zalo/FB, Badge AI |

> [!IMPORTANT]
> **Quy Tắc Tránh Lỗi Font Dấu Tiếng Việt**:
> - Tuyệt đối không dùng `leading-none` cho các văn bản Tiếng Việt có từ 2 dòng trở lên để tránh tình trạng dấu hỏi, ngã, mũ bị cắt cụt.
> - Bắt buộc áp dụng thuộc tính `tabular-nums` trên tất cả các con số KPI để tránh hiện tượng rung lắc giật layout khi số liệu thay đổi thời gian thực.

---

## 3. Bảng Màu Thương Hiệu & Design Tokens (Color Palette & Dark/Light Mode)

Giữ nguyên 100% màu tím chủ đạo thương hiệu của ViChat, kết hợp dải màu sắc đa kênh và hệ thống bề mặt Light/Dark Mode tương phản cao:

### 3.1. Màu Tím Thương Hiệu ViChat (Brand Primary Violet Scale)
```css
--color-primary-50:  #F5F3FF; /* Nền pill badge / Highlight siêu nhẹ */
--color-primary-100: #EDE9FE; /* Viền nhạt hover */
--color-primary-200: #DDD6FE; /* Viền pill focus */
--color-primary-300: #C4B5FD; /* Chữ highlight sáng trong Dark Mode */
--color-primary-400: #A78BFA; /* Accent viền phát sáng */
--color-primary-500: #7C3AED; /* MÀU CHỦ ĐẠO - Nút bấm chính, Brand Logo, Tab Active */
--color-primary-600: #6D28D9; /* Primary Hover State */
--color-primary-700: #5B21B6; /* Primary Active Click State */
--color-primary-900: #3C0764; /* Đổ bóng tím thương hiệu */
```

### 3.2. Bảng Màu Nhận Diện Đa Kênh (Omnichannel Tokens)
| Kênh Tích Hợp | Mã Hex Màu | Class Nền Nhẹ (Pill Badge) | Class Viền / Text |
|---|---|---|---|
| **Zalo Cá Nhân / Zalo OA** | `#0068FF` | `bg-blue-50 dark:bg-blue-950/40` | `text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800` |
| **Facebook Fanpage / Messenger** | `#0084FF` | `bg-sky-50 dark:bg-sky-950/40` | `text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800` |
| **Telegram Bot** | `#229ED9` | `bg-cyan-50 dark:bg-cyan-950/40` | `text-cyan-600 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800` |
| **Shopee / E-commerce** | `#EE4D2D` | `bg-orange-50 dark:bg-orange-950/40` | `text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800` |
| **TikTok Shop** | `#FE2C55` | `bg-rose-50 dark:bg-rose-950/40` | `text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800` |
| **Google Business** | `#4285F4` | `bg-blue-50 dark:bg-blue-950/40` | `text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800` |

### 3.3. Bề Mặt & Phân Tầng Thị Giác (Surface Elevation Matrix)
| Lớp Bề Mặt | Chế Độ Sáng (Light Mode) | Chế Độ Tối (Dark Mode) | Ứng Dụng |
|---|---|---|---|
| **Canvas Background** | `#F8FAFC` (Slate 50) | `#090D16` (Deep Obsidian) | Nền toàn trang Dashboard & Nền Auth |
| **Surface Card** | `#FFFFFF` (Pure White) | `#0F172A` (Slate 900) | Thẻ KPI, Card Biểu đồ, Form Đăng nhập |
| **Sub-Surface Card** | `#F1F5F9` (Slate 100) | `#1E293B` (Slate 800) | Khung chat lồng, Hộp input, Hàng đợi |
| **Sidebar Dock** | `#090D16` (Obsidian Navy) | `#090D16` (Obsidian Navy) | Cố định nền tối chuyên nghiệp cho Sidebar |
| **Border Hairline** | `#E2E8F0` (`border-slate-200/80`)| `#1E293B` (`border-slate-800`) | Viền 1px phân tách các phân khu |
| **Primary Text** | `#1D2939` / `#0F172A` | `#F8FAFC` (Slate 50) | Tiêu đề chính, Chỉ số KPI, Tên khách hàng |
| **Secondary Text** | `#475467` / `#64748B` | `#94A3B8` (Slate 400) | Mô tả phụ, Nhãn chỉ số, Thời gian |

---

## 4. Quy Chuẩn Bo Góc, Viền Hairline & Đổ Bóng Khuếch Tán (Radii & Shadows)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        QUY CHUẨN BO GÓC & ĐỔ BÓNG CHUẨN SAAS                          │
├────────────────────────────┬─────────────────────────────┬─────────────────────────────┤
│ rounded-full (Pill)        │ rounded-2xl (16px)          │ rounded-xl (12px)           │
│ Dùng cho Badge trạng thái, │ Dùng cho Card Dashboard,    │ Dùng cho Nút bấm (Button),  │
│ Segmented tab & Avatar     │ Khung Biểu đồ, Hộp KPI      │ Hộp nhập liệu (Input)       │
└────────────────────────────┴─────────────────────────────┴─────────────────────────────┘
```

### 4.1. Hệ Thống Bo Góc (Corner Radii)
- `rounded-full` (9999px): Huy hiệu Pill (`🏷️ Đang hoạt động`), Tab chuyển đổi dải ngày, Đốm trạng thái Live.
- `rounded-2xl` (16px): Thẻ Card thống kê KPI, Khung biểu đồ, Bảng hàng đợi khách hàng, Modal chính.
- `rounded-xl` (12px): Nút bấm (Button), Ô nhập liệu (Input field), Hộp icon chức năng.
- `rounded-lg` (8px): Dropdown menu item, Tab phụ, Bảng dữ liệu con.

### 4.2. Hệ Thống Đổ Bóng Khuếch Tán (Clean Shadows)
```css
/* Thay thế hoàn toàn bóng giả 4 lớp clay bằng bóng khuếch tán quang học */
--shadow-xs: 0 1px 2px 0 rgba(16, 24, 40, 0.05);
--shadow-card: 0 1px 3px 0 rgba(16, 24, 40, 0.06), 0 1px 2px -1px rgba(16, 24, 40, 0.04);
--shadow-card-hover: 0 12px 24px -4px rgba(16, 24, 40, 0.08), 0 4px 6px -2px rgba(16, 24, 40, 0.03);
--shadow-primary-btn: 0 4px 14px 0 rgba(124, 58, 237, 0.3);
```

---

## 5. Đặc Tả Chi Tiết Giao Diện Bảng Điều Khiển (Dashboard Overview UI)

Cấu trúc tổng thể của trang `/dashboard` theo phong cách mới:

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ 🏠 TOPBAR: [Tiêu đề trang] [🔍 Tìm kiếm nhanh] [☀️/🌙] [🔔 (3)] [⚙️] [🔄] [👤 Avatar PRO]  │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ 🌤️ HERO GREETING: "Chào buổi sáng, Chủ Shop PRO" · Thứ Bảy, 22/08/2026                   │
│    [⚡ Chat ngay]  [➕ Tạo đơn nhanh]  [🔄 Đồng bộ kênh]                                  │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ 📊 7 THẺ KPI VẬN HÀNH (Clean Bento Grid):                                               │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌───────────────┐ │
│ │ 📱 Kênh kết nối│ │ 👥 Khách hàng│ │ 💬 Hội thoại │ │ ✉️ Tin hôm nay│ │ 🔔 Tin chưa đọc│ │
│ │    12 Kênh   │ │   1,420 KH   │ │   8,920 cuộc │ │    452 tin   │ │    18 tin    │ │
│ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘ └───────────────┘ │
│ ┌──────────────────────────────┐ ┌───────────────────────────────────────────────────┐ │
│ │ 🆕 KH mới hôm nay: +38 KH    │ │ ⏳ Cần phản hồi (SLA): 6 khách                     │ │
│ └──────────────────────────────┘ └───────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ 📈 KHỐI TRUNG TÂM (Chia 2 Cột):                                                         │
│ ┌───────────────────────────────────────────┐ ┌───────────────────────────────────────┐ │
│ │ 📊 Biểu đồ tin nhắn (Inbound / Outbound)  │ │ 🎯 Tiến trình Phễu bán hàng (Pipeline)│ │
│ │    [ 7 ngày ] [ 14 ngày ] [ 30 ngày ]     │ │    Mới ➔ Tư vấn ➔ Báo giá ➔ Đã chốt  │ │
│ │    (Biểu đồ diện tích mượt mà / SVG Bars) │ │    Tổng giá trị dự kiến: 85.600.000 đ │ │
│ └───────────────────────────────────────────┘ └───────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ ⚡ HÀNG ĐỢI XỬ LÝ KHÁCH HÀNG & TRỢ LÝ AI:                                               │
│ ┌───────────────────────────────────────────┐ ┌───────────────────────────────────────┐ │
│ │ 📋 Danh sách khách chờ: [Chờ xử lý] [Mới] │ │ 🤖 Trạng thái AI & Tự động hóa        │ │
│ │    - Nguyễn Văn A (Zalo) · 12p trước [Chat]│ │    - AI Co-pilot: 🟢 Đang bật        │ │
│ │    - Trần Thị B (FB)   · 25p trước [Chat]│ │    - Anti-ban Zalo: 🟢 100% An toàn  │ │
│ └───────────────────────────────────────────┘ └───────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ 🚀 LƯỚI TRUY CẬP NHANH (9 Card tiện ích: Hộp thư, Khách hàng, Giao việc, AI, Báo cáo...)│
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### 5.1. Sidebar Navigation (Thanh Menu Trái)
- **Nền**: Nền tối Slate/Obsidian `#090D16` sang trọng, viền phải `border-slate-800/80`.
- **Header**: Logo ViChat kích thước 32x32px + Text thương hiệu + Nút thu gọn / mở rộng (`PanelLeftClose`).
- **Phân nhóm menu (CHÍNH, QUẢN LÝ, CÔNG CỤ, HƯỚNG DẪN, QUẢN TRỊ)**:
  - Header nhóm: `text-[11px] font-bold tracking-wider text-slate-500 uppercase px-3 py-1.5`.
  - Menu Items:
    - Trạng thái thường: `text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors`.
    - Trạng thái Active: `bg-primary text-white font-semibold shadow-xs rounded-xl`.
    - Badge thông báo: Dạng Pill tròn `bg-rose-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full`.

### 5.2. Topbar Header (Thanh Điều Hướng Thượng Tầng)
- Chiều cao `h-16`, hiệu ứng kính mờ `bg-white/80 dark:bg-slate-900/80 backdrop-blur-md`, viền dưới `border-b border-slate-200/80 dark:border-slate-800`.
- **Trái**: Tiêu đề trang hiển thị theo phông `BT Beau Sans` đậm nét `text-base font-bold text-slate-900 dark:text-slate-100`.
- **Phải**:
  - `ThemeToggle`: Chuyển đổi Dark/Light mode không delay.
  - Bộ nút công cụ Icon Outline (`h-9 w-9 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800`).
  - User Profile Chip: Avatar tròn có viền + Tên người dùng + Vai trò (`ORGADMIN` dạng badge tím nhạt) + Dropdown menu đăng xuất.

### 5.3. Hero Greeting & Action Bar
- Khung chào mừng tối giản:
  ```tsx
  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
    <div>
      <h2 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 dark:text-slate-100 tracking-tight">
        {greeting}, <span className="text-primary">{currentUser?.displayName || 'Chủ Shop PRO'}</span>
      </h2>
      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
        <CalendarClock className="h-4 w-4 text-slate-400" />
        <span>{dateStr}</span>
        <span className="inline-block w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Hệ thống đa kênh hoạt động ổn định
        </span>
      </p>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      <Button
        onClick={() => router.push('/dashboard/inbox')}
        className="h-10 px-4 rounded-xl bg-primary hover:bg-primary-600 text-white text-xs font-semibold shadow-primary-btn flex items-center gap-2 transition-all hover:-translate-y-0.5"
      >
        <MessageSquare className="h-4 w-4" />
        Vào Hộp thư Chat
      </Button>
      <Button
        variant="outline"
        onClick={() => loadData(chartRange)}
        className="h-10 px-3 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        Làm mới
      </Button>
    </div>
  </div>
  ```

### 5.4. Bento KPI Cards Grid (Hệ Thống 7 Thẻ Vận Hành)
Mỗi thẻ KPI được thiết kế chuẩn Clean Card:
- Nền trắng `bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200`.
- **Icon Container**: Kích thước 40x40px, bo góc `rounded-xl`, nền màu pastel theo từng phân nhóm:
  - Kênh: `bg-sky-500/10 text-sky-600 dark:text-sky-400`
  - Khách hàng: `bg-indigo-500/10 text-indigo-600 dark:text-indigo-400`
  - Hội thoại: `bg-purple-500/10 text-purple-600 dark:text-purple-400`
  - Tin hôm nay: `bg-emerald-500/10 text-emerald-600 dark:text-emerald-400`
  - Tin chưa đọc: `bg-amber-500/10 text-amber-600 dark:text-amber-400`
  - Khách mới: `bg-teal-500/10 text-teal-600 dark:text-teal-400`
  - Quá hạn SLA: `bg-rose-500/10 text-rose-600 dark:text-rose-400`
- **Số liệu chính**: `text-2xl sm:text-3xl font-extrabold font-heading text-slate-900 dark:text-slate-100 tracking-tight tabular-nums`.
- **Nhãn phụ**: `text-xs text-slate-500 dark:text-slate-400 font-medium`.

### 5.5. Biểu Đồ Tin Nhắn & Phễu Bán Hàng (Chart & Sales Pipeline)
- **Cột Trái (Biểu đồ tin nhắn)**:
  - Header có bộ chọn dải ngày dạng Segmented Pill:
    ```tsx
    <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
      {[7, 14, 30].map((days) => (
        <button
          key={days}
          onClick={() => setChartRange(days)}
          className={cn(
            "px-2.5 py-1 text-xs font-semibold rounded-lg transition-all",
            chartRange === days
              ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
              : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
          )}
        >
          {days} ngày
        </button>
      ))}
    </div>
    ```
  - Khung biểu đồ hiển thị các cột/đường diện tích rõ ràng, chú thích Inbound (Tím `#7C3AED`) và Outbound (Xanh Ngọc `#10B981`).
- **Cột Phải (Phễu Bán Hàng & Đơn Hàng)**:
  - Thanh tiến trình phân cấp trực quan từng giai đoạn: *Khách mới ➔ Đã tư vấn ➔ Gửi báo giá ➔ Đã chốt đơn*.
  - Hiển thị giá trị tiền dự kiến và tỷ lệ chuyển đổi phần trăm rõ ràng.

### 5.6. Hàng Đợi Khách Hàng & Trạng Thái AI (Live Queue & AI Monitor)
- **Hàng Đợi Khách Hàng**:
  - Tab chuyển đổi: `[Chờ xử lý]` vs `[Mới tiếp nhận]`.
  - Danh sách khách hàng với Avatar, Tên, Logo kênh (Zalo/FB/Telegram), thời gian chờ (12p trước) và nút hành động nhanh `[Chat ngay]`.
- **Khung Trạng Thái AI & Tự Động Hóa**:
  - Thẻ thông tin Trợ lý AI Co-pilot: Trạng thái 🟢 Đang bật, Tốc độ phản hồi trung bình 0.5s, Tỷ lệ tự động hóa 82%.
  - Thẻ An Toàn Kênh Zalo (Anti-ban Shield): 🟢 100% Tuân thủ hạn ngạch, Giờ gửi tin tối ưu.

### 5.7. Lưới Truy Cập Nhanh & Floating Channel Bar
- Grid 9 thẻ tiện ích công cụ hỗ trợ chuyển trang 1-click (Hộp thư, Khách hàng, Giao việc, Trả lời nhanh, Báo cáo, Cấu hình AI, Gửi hàng loạt, Nhân viên, Gói cước).
- Thanh Floating Channel Bar cố định bên dưới với các icon kênh tích hợp sẵn sàng kết nối.

---

## 6. Đặc Tả Chi Tiết Trang Đăng Nhập & Đăng Ký (Unified Auth UI)

Trang Đăng nhập (`/login`) và Đăng ký (`/register`) được thiết kế theo cấu trúc **Split 2-Column Hero Card** cân xứng, chuẩn SaaS cao cấp:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 🏢 CỘT TRÁI (Live Showcase & Social Proof)   │ ✍️ CỘT PHẢI (Clean Authentication Form)   │
├──────────────────────────────────────────────┼─────────────────────────────────────────┤
│ ✨ Omnichannel AI Platform                   │ 🔐 Đăng nhập vào ViChat                 │
│                                              │    Quản lý hội thoại & trợ lý AI         │
│ Hộp thư bán hàng & bứt phá với AI            │                                         │
│                                              │ ┌─────────────────────────────────────┐ │
│ ┌──────────────────────────────────────────┐ │ │ [  Đăng nhập  ]   [ Đăng ký mới ]   │ │
│ │ 🟢 Hộp thư hội thoại trực tiếp [Zalo·FB] │ │ └─────────────────────────────────────┘ │
│ │ 👤 Khách: Shop ơi combo này còn không ạ? │ │                                         │
│ │ 🤖 AI: Dạ chào bạn! Combo hiện còn 3 suất│ │ ✉️ Email doanh nghiệp:                   │
│ │        ưu đãi giảm 20%. Em tạo đơn nhé!  │ │    [ name@company.com                 ] │
│ └──────────────────────────────────────────┘ │ 🔒 Mật khẩu bảo mật:                    │
│                                              │    [ ••••••••••••••••               👁️ ] │
│ ⚡ Tự động trả lời 24/7  🛡️ Chống ban Zalo  │                                         │
│                                              │ [  👉 Đăng nhập vào hệ thống          ] │
│ 🌟 Hơn 2,500+ chủ shop & DN tin dùng        │                                         │
│                                              │ 🛡️ Dùng thử 30 ngày PRO · Không cần thẻ │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 6.1. Cấu Trúc Container Split 2-Column Card
- Container bọc ngoài: Bo góc `rounded-3xl` (24px), viền `border border-slate-200/80 dark:border-slate-800`, nền `bg-white dark:bg-slate-900`, bóng đổ `shadow-2xl`.
- Cân bằng tỷ lệ 50/50 trên màn hình Desktop (tự động chuyển thành 1 cột trên Mobile).

### 6.2. Cột Trái: Visual Showcase, Live Chat Simulation & Social Proof
- **Nền Card**: Nền tối Slate Navy cao cấp `bg-slate-950 dark:bg-slate-900/90` kết hợp hiệu ứng phát sáng mờ tím nhạt (Ambient Violet Glow).
- **Badge Tiêu Đề**: Pill badge `✨ NỀN TẢNG CHĂM SÓC KHÁCH HÀNG OMNICHANNEL & AI`.
- **Mô Phỏng Chat Trực Tiếp (Live Chat Simulation Box)**:
  - Khung tin nhắn thiết kế chân thực:
    - Tin nhắn khách hàng: Bong bóng xám tối `bg-slate-800 text-slate-100`, kèm tag kênh Zalo/FB.
    - Tin nhắn Trợ lý AI: Bong bóng tím nhạt `bg-primary/20 border border-primary/30 text-white`, đính kèm badge `⚡ Phản hồi 0.5s · Đã tự động tạo đơn`.
- **Social Proof**:
  - Hàng avatar khách hàng tròn xếp chồng (Stacked Avatars) + Dòng chữ `⭐ 4.9/5 từ hơn 2,500+ chủ shop & doanh nghiệp Việt Nam`.

### 6.3. Cột Phải: Clean Auth Form
- **Segmented Tab Switcher**: Chuyển đổi giữa Đăng nhập / Đăng ký cực êm:
  ```tsx
  <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6">
    <button
      type="button"
      onClick={() => setMode('login')}
      className={cn(
        "py-2 text-xs font-semibold rounded-lg transition-all",
        mode === 'login'
          ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
          : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
      )}
    >
      Đăng nhập
    </button>
    <button
      type="button"
      onClick={() => setMode('register')}
      className={cn(
        "py-2 text-xs font-semibold rounded-lg transition-all",
        mode === 'register'
          ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
          : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
      )}
    >
      Đăng ký mới
    </button>
  </div>
  ```
- **Hộp Nhập Liệu (Input Fields)**:
  - Chiều cao chuẩn `h-11`, bo góc `rounded-xl`, viền `border-slate-200 dark:border-slate-700`, khi focus chuyển sang viền tím `focus:border-primary focus:ring-4 focus:ring-primary/10`.
  - Icon tiền tố (Mail, Lock, User, Building, Phone) căn giữa hoàn hảo.
- **Nút Hành Động Chính (Primary CTA Button)**:
  - Chiều cao `h-11`, bo góc `rounded-xl`, nền Tím Brand `bg-primary hover:bg-primary-600`, chữ trắng đậm `font-bold text-xs`, bóng đổ `shadow-primary-btn`.
- **Luồng Xác Thực OTP 6 Ký Tự**:
  - Hộp nhập OTP to rõ, font số `font-mono tracking-[0.4em] text-xl font-bold text-center`.

---

## 7. Nguyên Tắc Hiệu Ứng Chuyển Động & Tương Tác (Motion Physics)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              NGUYÊN TẮC MOTION PHYSICS                                 │
├────────────────────────────┬─────────────────────────────┬─────────────────────────────┤
│ HOVER LIFT (-2px)          │ ACTIVE PRESS (0.98x)        │ LIVE PULSE DOT              │
│ Nhấc nhẹ thẻ card và nút   │ Thu nhỏ nhẹ tạo phản hồi    │ Đốm xanh nhấp nháy báo      │
│ duration: 200ms ease-out   │ bấm cơ học chân thực        │ trạng thái hệ thống chạy    │
└────────────────────────────┴─────────────────────────────┴─────────────────────────────┘
```

1. **Card & Button Hover Lift**:
   - `hover:-translate-y-0.5 hover:shadow-card-hover transition-all duration-200 ease-out`
2. **Active Press (Phản hồi cơ học khi click)**:
   - `active:scale-[0.98] transition-transform duration-100`
3. **Live Indicator Pulse**:
   ```tsx
   <span className="relative flex h-2 w-2">
     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
     <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
   </span>
   ```
4. **Accessible Reduced Motion**:
   - Tự động tắt hoạt ảnh nếu người dùng bật chế độ giảm tải trong hệ điều hành:
   ```css
   @media (prefers-reduced-motion: reduce) {
     *, ::before, ::after {
       animation-duration: 0.01ms !important;
       animation-iteration-count: 1 !important;
       transition-duration: 0.01ms !important;
     }
   }
   ```

---

## 8. Lộ Trình Triển Khai Mã Nguồn (Step-by-Step Implementation Guide)

| Tệp Nguồn | Vị Trí Đường Dẫn | Nhiệm Vụ Triển Khai Chi Tiết |
|---|---|---|
| **Global Styles** | [`frontend/src/app/globals.css`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/app/globals.css) | Khai báo font stack `BT Beau Sans`, thiết lập các biến đổ bóng `shadow-card`, `shadow-primary-btn`, loại bỏ toàn bộ lớp clay cũ |
| **Root Layout** | [`frontend/src/app/layout.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/app/layout.tsx) | Cấu hình nạp Font Tiếng Việt chuẩn fallback `Be_Vietnam_Pro` và `Plus_Jakarta_Sans` |
| **Thanh Menu Sidebar** | [`frontend/src/components/layout/Sidebar.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/components/layout/Sidebar.tsx) | Áp dụng style Obsidian tối sạch sẽ, icon chuẩn 16px, pill active màu tím thương hiệu |
| **Thanh Topbar** | [`frontend/src/components/layout/Topbar.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/components/layout/Topbar.tsx) | Thiết lập hiệu ứng kính mờ, user chip avatar, các nút công cụ chuẩn 36x36px |
| **Trang Dashboard** | [`frontend/src/app/dashboard/page.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/app/dashboard/page.tsx) | Tái cấu trúc 7 thẻ KPI Bento Grid, bộ chọn dải ngày biểu đồ, khung hàng đợi khách hàng và trạng thái AI |
| **Trang Auth (Login/Register)** | [`frontend/src/app/login/page.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/app/login/page.tsx) | Tái thiết kế Split 2-Column Card, live chat simulation, segmented tab đăng nhập/đăng ký/OTP |

---

> ✅ **KẾT LUẬN**: Bản tài liệu `DESIGN.md` này là chuẩn mực thiết kế tối thượng và toàn diện cho toàn bộ dự án ViChat. Khi áp dụng các quy chuẩn này, hệ thống sẽ đạt mức độ hoàn thiện xuất sắc, giao diện sạch đẹp, tinh gọn đúng chuẩn SaaS Omnichannel chuyên nghiệp theo phong cách hình mẫu tham chiếu.