'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { Trash2, RotateCcw, Loader2, AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { FrontendInboxService, ConversationItem } from '@/services/inbox.service';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function TrashPage() {
  const [trashItems, setTrashItems] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmHardDeleteConvId, setConfirmHardDeleteConvId] = useState<string | null>(null);

  const loadTrash = async () => {
    setLoading(true);
    try {
      const items = await FrontendInboxService.getTrashItems();
      setTrashItems(items);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải danh sách thùng rác');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrash();
  }, []);

  const handleRestore = async (convId: string) => {
    try {
      await FrontendInboxService.restoreConversation(convId);
      toast.success('Đã khôi phục cuộc hội thoại và thông tin khách hàng');
      loadTrash();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể khôi phục');
    }
  };

  const handleHardDelete = async (convId: string) => {
    try {
      await FrontendInboxService.hardDeleteConversation(convId);
      toast.success('Đã xóa vĩnh viễn dữ liệu khỏi cơ sở dữ liệu');
      setConfirmHardDeleteConvId(null);
      loadTrash();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa vĩnh viễn');
    }
  };

  return (
    <>
      <Topbar title="Thùng rác & Khôi phục dữ liệu" />
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {/* Banner Notice */}
        <Card className="border-border bg-card shadow-xs">
          <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-muted text-muted-foreground flex items-center justify-center font-bold shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground text-xs">Quản lý các mục đã Xóa mềm</h3>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                  Các cuộc hội thoại &amp; khách hàng ở đây đã bị ẩn khỏi Hộp thư và CRM. Bạn có thể <strong>Khôi phục</strong> về vị trí cũ hoặc <strong>Xóa vĩnh viễn</strong>.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="text-xs font-semibold gap-1.5 shrink-0 w-full sm:w-auto justify-center"
            >
              <Link href="/dashboard/inbox">
                <ArrowLeft className="w-3.5 h-3.5" /> Quay lại Hộp thư
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Trash Data Table */}
        <Card className="border-border bg-card overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border bg-muted/40">
                  <TableHead className="text-xs font-semibold uppercase tracking-wider px-5 py-3">KHÁCH HÀNG / HỘI THOẠI</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3">NỀN TẢNG</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3 min-w-[250px]">NỘI DUNG GẦN NHẤT</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider px-4 py-3">NGÀY TẠO</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider px-5 py-3 text-right pr-6">THAO TÁC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        <span className="text-xs">Đang tải dữ liệu thùng rác...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : trashItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                      <div className="space-y-2">
                        <Trash2 className="w-8 h-8 mx-auto text-muted-foreground/50" />
                        <p className="text-xs font-semibold text-foreground">Thùng rác trống</p>
                        <p className="text-xs text-muted-foreground">Không có cuộc hội thoại nào bị xóa mềm.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  trashItems.map((item) => (
                    <TableRow key={item.id} className="hover:bg-muted/40">
                      <TableCell className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-muted text-foreground text-xs font-bold">
                              {(item.customer?.name || item.title || 'K').charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col min-w-0">
                            <span className="font-medium text-xs text-foreground truncate">
                              {item.customer?.name || item.title || 'Khách hàng'}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-mono">
                              {item.customer?.phone || 'Chưa có SĐT'}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <Badge variant="secondary" className="text-[10px] font-semibold uppercase">
                          {item.platform}
                        </Badge>
                      </TableCell>

                      <TableCell className="px-4 py-3.5">
                        <p className="text-xs text-muted-foreground truncate max-w-xs">{item.lastMessageText || 'Chưa có tin nhắn'}</p>
                      </TableCell>

                      <TableCell className="px-4 py-3.5 text-xs text-muted-foreground">
                        {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                      </TableCell>

                      <TableCell className="px-5 py-3.5 text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRestore(item.id)}
                            className="h-7 text-xs font-medium gap-1 text-emerald-600 dark:text-emerald-400 hover:text-emerald-700"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Khôi phục
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setConfirmHardDeleteConvId(item.id)}
                            className="h-7 text-xs font-medium gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Xóa vĩnh viễn
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between px-5 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground font-medium">
            <span>Hiển thị: <strong>{trashItems.length}</strong> mục trong thùng rác</span>
          </div>
        </Card>
      </div>

      {/* Hard Delete Confirm Alert Dialog */}
      <AlertDialog
        open={!!confirmHardDeleteConvId}
        onOpenChange={(open) => !open && setConfirmHardDeleteConvId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-semibold">Xác nhận Xóa Vĩnh Viễn?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Hành động này sẽ xóa sạch toàn bộ dữ liệu cuộc hội thoại, lịch sử tin nhắn và khách hàng liên quan khỏi cơ sở dữ liệu.
              <br />
              <strong className="text-destructive">Thao tác này KHÔNG THỂ KHÔI PHỤC!</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="text-xs">Hủy bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmHardDeleteConvId && handleHardDelete(confirmHardDeleteConvId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs"
            >
              Xóa vĩnh viễn ngay
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
