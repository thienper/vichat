'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  BookOpen, Sparkles, Camera, Users, MessageSquare, Phone, Bell, Zap,
  CheckCircle2, Shield, Bot, Key, Globe, Package, Inbox, BarChart3,
  Search, ChevronRight, HelpCircle, AlertCircle, FileText, ArrowRight,
} from 'lucide-react';

const tocSections = [
  {
    groupTitle: 'GIỚI THIỆU',
    items: [
      { id: 'whats-new', label: '✨ Có gì mới', active: true },
      { id: 'what-it-solves', label: 'Phần mềm giải quyết gì' },
      { id: 'key-features', label: 'Tính năng nổi bật' },
      { id: 'differences', label: 'Điểm khác biệt' },
      { id: 'target-users', label: 'Dành cho ai' },
      { id: 'quick-start', label: 'Bắt đầu trong 5 phút' },
    ],
  },
  {
    groupTitle: 'HƯỚNG DẪN SỬ DỤNG',
    items: [
      { id: 'step-1', label: '1. Đăng nhập & giao diện' },
      { id: 'step-2', label: '2. Tổng quan' },
      { id: 'step-3', label: '3. Liên kết kênh (Zalo · FB · TG)' },
      { id: 'fb-token', label: '🔑 Lấy token Facebook' },
      { id: 'youtube-gmb', label: '▶️ YouTube & Google Business' },
      { id: 'inbox-guide', label: '4. Hộp thư' },
      { id: 'ai-assistant', label: '5. Trợ lý AI' },
      { id: 'order-chat', label: '6. Lên đơn từ chat' },
      { id: 'products-guide', label: '7. Sản phẩm & Thẻ tư vấn' },
      { id: 'customers-guide', label: '8. Khách hàng' },
      { id: 'pipeline-guide', label: '9. Pipeline bán hàng' },
      { id: 'quick-replies-guide', label: '10. Trả lời nhanh, Nhãn, Lịch hẹn' },
      { id: 'scan-guide', label: '📷 Scan tài liệu' },
      { id: 'zalo-groups', label: '👥 Nhóm Zalo & thành viên' },
      { id: 'notifications-guide', label: '🔔 Thông báo' },
      { id: 'personal-settings', label: '15. Cài đặt cá nhân' },
      { id: 'sample-workflow', label: '16. Quy trình mẫu' },
      { id: 'troubleshooting', label: '17. Xử lý sự cố' },
      { id: 'faq', label: '18. Câu hỏi thường gặp' },
    ],
  },
];

const featureCards = [
  {
    icon: Camera,
    iconBg: 'bg-blue-500 text-white',
    badge: 'NEW',
    title: 'Scan tài liệu gửi khách',
    description:
      'Chụp giấy tờ bằng camera ➔ tự nhận mép, ép phẳng, lọc nền trắng như máy scan (giữ dấu đỏ) ➔ ghép nhiều trang thành 1 file PDF gửi thẳng cho khách. File lưu trong thư viện Scan của tổ chức, xem lại/gửi lại bất cứ lúc nào.',
  },
  {
    icon: Users,
    iconBg: 'bg-emerald-500 text-white',
    badge: 'NEW',
    title: 'Thành viên nhóm Zalo',
    description:
      'Panel hội thoại nhóm có mục Thành viên nhóm: xem đủ danh sách, bấm 1 người để nhắn riêng, thêm khách vào nhóm hoặc gỡ thành viên (cần shop là trưởng/phó nhóm). Khách lẻ thì thấy "N nhóm chung" với shop.',
  },
  {
    icon: MessageSquare,
    iconBg: 'bg-purple-500 text-white',
    badge: 'NEW',
    title: 'Bấm trích dẫn ➔ nhảy về tin gốc',
    description:
      'Tin trả lời có khối trích dẫn — bấm vào là tự cuộn tới tin gốc + nhảy sáng (giống Zalo), áp dụng cả Zalo lẫn Telegram. Icon Trả lời và Chuyển tiếp ➔ cũng đổi đúng bộ icon Zalo cho quen mắt.',
  },
  {
    icon: Phone,
    iconBg: 'bg-blue-600 text-white',
    badge: 'NEW',
    title: 'Số điện thoại thông minh hơn',
    description:
      'SĐT trong panel bấm để gọi ngay (kèm nút copy). Số Zalo dạng 84xxx tự chuẩn về 0xxx; tìm kiếm khớp mọi kiểu gõ (có cách, chấm, +84). Cần nhắn số lạ: gõ số vào ➔ "Nhắn tới số này".',
  },
  {
    icon: Bell,
    iconBg: 'bg-amber-500 text-white',
    badge: 'NEW',
    title: 'Thông báo phủ mọi trang',
    description:
      'Tin mới kêu + toast ở mọi trang trong app. Tắt tiếng riêng từng hội thoại hoặc cả tài khoản khi ổn. Tài khoản rớt kết nối lúc nửa đêm ➔ hệ thống tự email cho chủ shop.',
  },
  {
    icon: Zap,
    iconBg: 'bg-amber-400 text-slate-900',
    badge: 'NEW',
    title: 'Mở chat mượt, hết chớp trắng',
    description:
      'Bấm khách ➔ khung chat hiện skeleton mờ chạy ánh sáng trong lúc tải rồi hiện nội dung liền mạch; mạng chập chờn thì trang tự phục hồi, ảnh lỗi tự tải lại. Emoticon Zalo (:...) nay hiện thành emoji thật.',
  },
];

export default function UserGuidePage() {
  const [activeItem, setActiveItem] = useState('whats-new');

  return (
    <>
      <Topbar title="Hướng dẫn sử dụng" />
      <div className="flex-1 overflow-hidden flex select-none bg-slate-50/50">
        {/* Left Table of Contents Sidebar */}
        <div className="w-64 border-r border-slate-200/80 bg-white overflow-y-auto p-4 shrink-0 space-y-5">
          <div className="flex items-center gap-2 font-bold text-xs text-slate-800 border-b border-slate-100 pb-3">
            <BookOpen className="w-4 h-4 text-primary-500" />
            <span>Mục lục</span>
          </div>

          <div className="space-y-4">
            {tocSections.map((sec, idx) => (
              <div key={idx} className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block px-2">
                  {sec.groupTitle}
                </span>

                <div className="space-y-0.5">
                  {sec.items.map((item) => {
                    const isActive = activeItem === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveItem(item.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-between ${
                          isActive
                            ? 'bg-blue-50 text-primary-600 font-bold'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-primary-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Main Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Main Hero Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-primary-600 to-indigo-700 text-white p-8 shadow-xl space-y-6">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 border border-white/20 backdrop-blur-md text-xs font-bold text-white shadow-2xs">
              <span>Phần mềm CRM bán hàng trên Zalo · có Trợ lý AI</span>
            </div>

            {/* Headline */}
            <div className="space-y-3 max-w-[800px]">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                Bán hàng & chăm sóc khách trên Zalo — gọn trong một màn hình
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed font-medium">
                Gộp nhiều tài khoản Zalo cá nhân về một hộp thư chung cho cả đội. <strong>AI tự tư vấn khách bằng tiếng Việt</strong> theo đúng giọng văn & kiến thức sản phẩm của bạn, và <strong>chốt — lên đơn ngay trong khung chat</strong>.
              </p>
            </div>

            {/* Highlights row */}
            <div className="pt-2 border-t border-white/15 flex items-center gap-6 flex-wrap text-xs font-bold text-blue-50">
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-300" /> Tự lưu trữ — dữ liệu của bạn
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-300" /> Nhiều Zalo · nhiều nhân viên
              </span>
              <span className="flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-purple-300" /> AI tiếng Việt theo shop
              </span>
            </div>
          </div>

          {/* Section: ✨ Có gì mới */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" /> Có gì mới
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Các tính năng vừa được bổ sung vào VieChat (Zenbox):
              </p>
            </div>

            {/* Feature Cards Grid (2 rows x 3 cols) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featureCards.map((card, idx) => {
                const IconComponent = card.icon;
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-primary-300 transition-all space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div
                          className={`w-9 h-9 rounded-xl ${card.iconBg} flex items-center justify-center shadow-xs`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>

                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-primary-600 font-extrabold text-[10px] uppercase tracking-wider border border-primary-100">
                          {card.badge}
                        </span>
                      </div>

                      <h4 className="font-bold text-xs text-slate-800">{card.title}</h4>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium">
                        {card.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
