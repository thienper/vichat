'use client';

import React from 'react';
import Topbar from '@/components/layout/Topbar';
import { ScanLine } from 'lucide-react';

export default function ScanPage() {
  return (
    <>
      <Topbar title="Scan tài liệu" />
      <div className="flex-1 overflow-y-auto p-6">
        <div className="bg-white rounded-xl border border-slate-200 text-center py-16 px-6 shadow-sm">
          <ScanLine className="w-12 h-12 text-primary-400 mx-auto" />
          <h2 className="mt-4 text-lg font-semibold text-slate-700">Scan & OCR Tài liệu</h2>
          <p className="text-sm text-slate-400 mt-2">Tính năng trích xuất dữ liệu tự động từ tài liệu, hóa đơn, hình ảnh khách hàng gửi — đang phát triển</p>
        </div>
      </div>
    </>
  );
}
