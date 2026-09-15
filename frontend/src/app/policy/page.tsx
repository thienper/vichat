'use client';

import React from 'react';
import Link from 'next/link';
import ThemeToggle from '@/components/theme/ThemeToggle';
import {
  ShieldCheck,
  Lock,
  Eye,
  Database,
  UserCheck,
  Mail,
  ArrowLeft,
  CheckCircle2,
  FileText,
  AlertCircle,
} from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased selection:bg-violet-600 selection:text-white transition-colors duration-200">
      {/* ================= HEADER NAVBAR ================= */}
      <header className="sticky top-4 z-50 max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 mb-6 sm:mb-8">
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 no-underline group">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-violet-500/20 group-hover:scale-105 transition-transform shrink-0">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-none">
                ViChat
              </span>
              <span className="block text-[8px] sm:text-[9px] font-bold text-violet-600 dark:text-violet-400 tracking-widest uppercase">
                Privacy Policy
              </span>
            </div>
          </Link>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link
              href="/"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition flex items-center gap-1.5 no-underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> <span className="hidden xs:inline">Trở về</span> trang chủ
            </Link>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8 pb-16 sm:pb-20 space-y-6 sm:space-y-8">
        {/* Title Banner */}
        <div className="bg-gradient-to-br from-violet-600 to-indigo-700 rounded-3xl p-5 sm:p-8 text-white shadow-xl space-y-3 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-white font-bold text-xs backdrop-blur-md">
            <FileText className="w-3.5 h-3.5" /> Điều khoản &amp; Bảo mật dữ liệu
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
            Chính Sách Quyền Riêng Tư (Privacy Policy)
          </h1>
          <p className="text-violet-100 text-xs sm:text-sm max-w-2xl leading-relaxed">
            Cập nhật mới nhất: Ngày 04 tháng 08 năm 2026. Cam kết bảo mật thông tin cá nhân và tuân thủ các quy định bảo vệ dữ liệu người dùng của Meta (Facebook), Zalo &amp; Telegram Platform.
          </p>
        </div>

        {/* Content Card Body */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-6 md:p-10 shadow-sm space-y-6 sm:space-y-8 leading-relaxed text-slate-700 dark:text-slate-300 text-xs sm:text-sm font-medium">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Eye className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>1. Giới thiệu chung</h2>
            </div>
            <p>
              Chào mừng bạn đến với nền tảng <strong>ViChat</strong> (truy cập tại <code className="text-violet-600 font-mono">https://vichat.vn</code>). ViChat là giải pháp phần mềm quản lý bán hàng đa kênh (SaaS) hỗ trợ kết nối các tài khoản Fanpage Facebook, Zalo OA/Cá nhân, Telegram và tích hợp trí tuệ nhân tạo (AI) giúp tối ưu quy trình phản hồi khách hàng.
            </p>
            <p>
              Chúng tôi coi trọng việc bảo vệ thông tin cá nhân và quyền riêng tư của bạn. Chính sách này mô tả chi tiết cách thức ViChat thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu khi bạn truy cập hoặc kết nối ứng dụng với các kênh truyền thông xã hội.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Database className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>2. Các thông tin chúng tôi thu thập</h2>
            </div>
            <p>Khi bạn đăng ký tài khoản ViChat hoặc kết nối các Kênh bán hàng, chúng tôi có thể thu thập các loại dữ liệu sau:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
              <li><strong>Thông tin tài khoản người dùng:</strong> Họ tên, địa chỉ email, số điện thoại, ảnh đại diện khi bạn đăng ký sử dụng nền tảng.</li>
              <li><strong>Thông tin Kênh kết nối:</strong> Tên Fanpage, ID Trang Facebook (Page ID), Zalo UID, Telegram Bot Username và danh sách người dùng quản trị.</li>
              <li><strong>Dữ liệu cuộc trò chuyện & Tin nhắn:</strong> Nội dung tin nhắn, hình ảnh, tập tin được khách hàng gửi đến các Fanpage / Kênh Zalo / Telegram đã kết nối. Dữ liệu này chỉ được sử dụng để hiển thị trong Hộp thư tập trung (Inbox) và làm dữ liệu đầu vào cho AI tự động trả lời (khi bạn bật tính năng này).</li>
              <li><strong>Mã xác thực (Access Token):</strong> Chuỗi mã thông báo truy cập dài hạn (Page Access Token, Zalo Session Key, Telegram Token) do Facebook / Zalo cấp quyền cho ViChat.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <UserCheck className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>3. Mục đích sử dụng thông tin</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 pt-1">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Hộp thư tập trung đa kênh
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Đồng bộ và hiển thị toàn bộ tin nhắn từ Facebook, Zalo, Telegram về một giao diện duy nhất giúp shop phản hồi nhanh chóng.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Trợ lý AI tự động phản hồi
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Phân tích nội dung thắc mắc của khách hàng để AI đưa ra câu trả lời chuẩn xác theo kịch bản do bạn thiết lập.
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-900 text-violet-900 dark:text-violet-300 text-xs font-semibold leading-relaxed">
              🔒 <strong>Cam kết quan trọng:</strong> ViChat KHÔNG BAO GIỜ bán, chia sẻ hay tiết lộ thông tin cá nhân và dữ liệu tin nhắn của khách hàng cho bất kỳ bên thứ ba nào vì mục đích quảng cáo hoặc thương mại.
            </div>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Lock className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>4. Bảo mật dữ liệu & Lưu trữ Access Token</h2>
            </div>
            <p>
              Chúng tôi áp dụng các biện pháp kỹ thuật và an ninh mạng nghiêm ngặt nhất để bảo vệ dữ liệu của bạn:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-400">
              <li>Mã hóa các mã thông báo truy cập (Access Token) bằng thuật toán mã hóa tiên tiến trước khi lưu vào Cơ sở dữ liệu.</li>
              <li>Sử dụng giao thức mã hóa đường truyền <strong>HTTPS (SSL/TLS)</strong> cho toàn bộ các kết nối API giữa Trình duyệt, Server ViChat và Nền tảng Meta/Zalo.</li>
              <li>Hệ thống máy chủ được bảo vệ bởi tường lửa đa lớp, hạn chế quyền truy cập nghiêm ngặt.</li>
            </ul>
          </section>

          {/* Section 5 - Data Deletion */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <AlertCircle className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>5. Quyền của người dùng & Hướng dẫn Xóa dữ liệu (Data Deletion)</h2>
            </div>
            <p>Bạn luôn có toàn quyền kiểm soát dữ liệu cá nhân của mình trên ViChat:</p>
            <div className="space-y-2.5">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200">A. Hủy liên kết Kênh chat:</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Bạn có thể hủy kết nối bất kỳ Fanpage Facebook hoặc Zalo nào tại trang <strong>Cấu hình Kênh</strong>. Khi hủy kết nối, ViChat ngay lập tức ngừng nhận dữ liệu và vô hiệu hóa Access Token tương ứng.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-1">
                <h3 className="font-bold text-xs text-slate-800 dark:text-slate-200">B. Yêu cầu xóa dữ liệu hoàn toàn (User Data Deletion Callback):</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Nếu bạn muốn xóa toàn bộ tài khoản và các dữ liệu liên quan khỏi hệ thống ViChat, vui lòng gửi yêu cầu qua email: <a href="mailto:privacy@vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">privacy@vichat.vn</a> hoặc xóa ứng dụng ViChat khỏi mục <em>Cài đặt ➔ Tiện ích bổ sung & Ứng dụng</em> trên tài khoản Facebook cá nhân của bạn. Đội ngũ hỗ trợ sẽ thực hiện xóa toàn bộ dữ liệu trong vòng 24–48 giờ làm việc.
                </p>
              </div>
            </div>
          </section>

          {/* Section 6 - Meta Compliance */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <ShieldCheck className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>6. Cam kết tuân thủ chính sách Meta (Facebook) & Zalo Platform</h2>
            </div>
            <p>
              ViChat tuân thủ đầy đủ các Điều khoản nhà phát triển và Chính sách bảo vệ dữ liệu người dùng của <strong>Meta Platforms Inc. (Facebook Developer Policies)</strong> và <strong>Zalo Open Platform</strong>. Chúng tôi chỉ yêu cầu các quyền truy cập tối thiểu cần thiết (<code className="text-pink-600 font-mono">pages_messaging</code>, <code className="text-pink-600 font-mono">pages_show_list</code>) để vận hành tính năng nhắn tin cho Fanpage của bạn.
            </p>
          </section>

          {/* Section 7 - Contact */}
          <section className="space-y-3 pt-2">
            <div className="flex items-center gap-2.5 text-base font-bold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-2">
              <Mail className="w-5 h-5 text-violet-600 dark:text-violet-400" />
              <h2>7. Thông tin liên hệ</h2>
            </div>
            <p>Nếu bạn có bất kỳ câu hỏi hoặc thắc mắc nào liên quan đến Chính sách quyền riêng tư này, vui lòng liên hệ với chúng tôi qua:</p>
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/80 space-y-1.5 font-sans text-xs">
              <p>📍 <strong>Nền tảng ViChat SaaS:</strong> Công ty Cổ phần Công nghệ ViChat Việt Nam</p>
              <p>📧 <strong>Email hỗ trợ bảo mật:</strong> <a href="mailto:privacy@vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">privacy@vichat.vn</a> / <a href="mailto:support@vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">support@vichat.vn</a></p>
              <p>🌐 <strong>Website chính thức:</strong> <a href="https://vichat.vn" className="text-violet-600 dark:text-violet-400 font-bold underline">https://vichat.vn</a></p>
            </div>
          </section>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
          © 2026 ViChat SaaS Platform. All rights reserved. Tuân thủ chính sách bảo mật dữ liệu toàn cầu.
        </div>
      </main>
    </div>
  );
}
