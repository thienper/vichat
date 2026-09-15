'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  BookOpen, Sparkles, Camera, Users, MessageSquare, Phone, Bell, Zap,
  CheckCircle2, Shield, Bot, Key, Globe, Package, Inbox, BarChart3,
  Search, ChevronRight, HelpCircle, AlertCircle, FileText, ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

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
    iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    badge: 'NEW',
    title: 'Scan tài liệu gửi khách',
    description:
      'Chụp giấy tờ bằng camera ➔ tự nhận mép, ép phẳng, lọc nền trắng như máy scan (giữ dấu đỏ) ➔ ghép nhiều trang thành 1 file PDF gửi thẳng cho khách. File lưu trong thư viện Scan của tổ chức, xem lại/gửi lại bất cứ lúc nào.',
  },
  {
    icon: Users,
    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    badge: 'NEW',
    title: 'Thành viên nhóm Zalo',
    description:
      'Panel hội thoại nhóm có mục Thành viên nhóm: xem đủ danh sách, bấm 1 người để nhắn riêng, thêm khách vào nhóm hoặc gỡ thành viên (cần shop là trưởng/phó nhóm). Khách lẻ thì thấy "N nhóm chung" với shop.',
  },
  {
    icon: MessageSquare,
    iconBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    badge: 'NEW',
    title: 'Bấm trích dẫn ➔ nhảy về tin gốc',
    description:
      'Tin trả lời có khối trích dẫn — bấm vào là tự cuộn tới tin gốc + nhảy sáng (giống Zalo), áp dụng cả Zalo lẫn Telegram. Icon Trả lời và Chuyển tiếp ➔ cũng đổi đúng bộ icon Zalo cho quen mắt.',
  },
  {
    icon: Phone,
    iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    badge: 'NEW',
    title: 'Số điện thoại thông minh hơn',
    description:
      'SĐT trong panel bấm để gọi ngay (kèm nút copy). Số Zalo dạng 84xxx tự chuẩn về 0xxx; tìm kiếm khớp mọi kiểu gõ (có cách, chấm, +84). Cần nhắn số lạ: gõ số vào ➔ "Nhắn tới số này".',
  },
  {
    icon: Bell,
    iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    badge: 'NEW',
    title: 'Thông báo phủ mọi trang',
    description:
      'Tin mới kêu + toast ở mọi trang trong app. Tắt tiếng riêng từng hội thoại hoặc cả tài khoản khi ổn. Tài khoản rớt kết nối lúc nửa đêm ➔ hệ thống tự email cho chủ shop.',
  },
  {
    icon: Zap,
    iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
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
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row select-none bg-background text-foreground transition-colors duration-200">
        {/* Mobile Horizontal TOC Pills */}
        <div className="md:hidden border-b border-border bg-card px-3.5 py-2.5 overflow-x-auto flex items-center gap-1.5 scrollbar-none shrink-0">
          {tocSections.flatMap((s) => s.items).map((item) => {
            const isActive = activeItem === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveItem(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Left Table of Contents Sidebar (Desktop) */}
        <div className="hidden md:block w-64 border-r border-border bg-card overflow-y-auto p-4 shrink-0 space-y-5">
          <div className="flex items-center gap-2 font-semibold text-xs text-foreground border-b border-border pb-3">
            <BookOpen className="w-4 h-4 text-primary" />
            <span>Mục lục</span>
          </div>

          <div className="space-y-4">
            {tocSections.map((sec, idx) => (
              <div key={idx} className="space-y-1.5">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block px-2">
                  {sec.groupTitle}
                </span>

                <div className="space-y-0.5">
                  {sec.items.map((item) => {
                    const isActive = activeItem === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveItem(item.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center justify-between ${
                          isActive
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-primary shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Main Content Area */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6">
          {/* Main Hero Banner */}
          <Card className="relative overflow-hidden border-border bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 sm:p-6 md:p-8 shadow-md space-y-4 sm:space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-xs font-semibold text-white">
              <span>Phần mềm CRM bán hàng trên Zalo · có Trợ lý AI</span>
            </div>

            <div className="space-y-2 sm:space-y-3 max-w-[800px]">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight leading-tight">
                Bán hàng &amp; chăm sóc khách trên Zalo — gọn trong một màn hình
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Gộp nhiều tài khoản Zalo cá nhân về một hộp thư chung cho cả đội. <strong>AI tự tư vấn khách bằng tiếng Việt</strong> theo đúng giọng văn &amp; kiến thức sản phẩm của bạn, và <strong>chốt — lên đơn ngay trong khung chat</strong>.
              </p>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center gap-3 sm:gap-6 flex-wrap text-xs font-medium text-slate-300">
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-400" /> Tự lưu trữ — dữ liệu của bạn
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-400" /> Nhiều Zalo · nhiều nhân viên
              </span>
              <span className="flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-purple-400" /> AI tiếng Việt theo shop
              </span>
            </div>
          </Card>

          {/* Section: Có gì mới */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" /> Có gì mới
              </h3>
              <p className="text-xs text-muted-foreground">
                Các tính năng vừa được bổ sung vào ViChat:
              </p>
            </div>

            {/* Feature Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {featureCards.map((card, idx) => {
                const IconComponent = card.icon;
                return (
                  <Card
                    key={idx}
                    className="border-border bg-card p-4 sm:p-5 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className={`w-9 h-9 rounded-lg ${card.iconBg} flex items-center justify-center`}>
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                          {card.badge}
                        </Badge>
                      </div>

                      <h4 className="font-semibold text-xs text-foreground">{card.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
