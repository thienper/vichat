'use client';

import React from 'react';
import Topbar from '@/components/layout/Topbar';
import { ScanLine } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function ScanPage() {
  return (
    <>
      <Topbar title="Scan tài liệu" />
      <div className="flex-1 overflow-y-auto p-6 bg-background text-foreground transition-colors duration-200">
        <Card className="border-border bg-card text-center py-16 px-6 shadow-xs max-w-xl mx-auto mt-8">
          <CardContent className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <ScanLine className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Scan &amp; OCR Tài liệu</h2>
            <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
              Tính năng trích xuất dữ liệu tự động từ tài liệu, hóa đơn, hình ảnh khách hàng gửi — đang phát triển và sẽ sớm ra mắt.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
