'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, HelpCircle, FileText, Sparkles, ExternalLink, Activity } from 'lucide-react';

interface DashboardFooterProps {
  className?: string;
}

export default function DashboardFooter({ className = '' }: DashboardFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={`mt-8 pt-6 pb-4 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 select-none ${className}`}>
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Left: Brand, Copyright & Security Badge */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <img
              src="/images/logo-vichat-Photoroom.png"
              alt="ViChat Logo"
              className="w-5 h-5 object-contain"
            />
            <span className="font-bold text-slate-800 dark:text-slate-200 font-heading">
              ViChat
            </span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
              v2.0
            </span>
          </div>

          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>

          <div className="flex items-center gap-1.5 text-[11.5px]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              Hệ thống hoạt động bình thường
            </span>
          </div>

          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>

          <span className="text-[11px] text-slate-400">
            © {currentYear} ViChat. Nền tảng AI CRM Đa Kênh.
          </span>
        </div>

        {/* Right: Quick Action Links */}
        <div className="flex items-center gap-4 text-[11.5px] font-medium flex-wrap">
          <Link
            href="/dashboard/guides"
            className="flex items-center gap-1 hover:text-primary transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
            <span>Hướng dẫn sử dụng</span>
          </Link>

          <Link
            href="/dashboard/settings/ai"
            className="flex items-center gap-1 hover:text-primary transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Cấu hình AI</span>
          </Link>

          <Link
            href="/policy"
            target="_blank"
            className="flex items-center gap-1 hover:text-primary transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Bảo mật 256-bit</span>
          </Link>

          <a
            href="https://zalo.me"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 hover:text-primary transition-colors text-primary font-semibold"
          >
            <span>Hỗ trợ 24/7</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

      </div>
    </footer>
  );
}
