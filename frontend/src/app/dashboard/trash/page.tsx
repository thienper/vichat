'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { Trash2, RotateCcw, AlertTriangle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import {
  PageContainer,
  InfoBanner,
  DataTable,
  EmptyState,
  type DataTableColumn,
} from '@/components/shared';
import { FrontendInboxService, ConversationItem } from '@/services/inbox.service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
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

  const trashColumns: DataTableColumn<ConversationItem>[] = [
    {
      key: 'customer',
      header: 'Khách hàng / Hội thoại',
      cell: (item) => (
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
      ),
    },
    {
      key: 'platform',
      header: 'Nền tảng',
      cell: (item) => (
        <Badge variant="secondary" className="text-[10px] font-semibold uppercase">
          {item.platform}
        </Badge>
      ),
    },
    {
      key: 'lastMessage',
      header: 'Nội dung gần nhất',
      className: 'min-w-[250px]',
      cell: (item) => (
        <p className="text-xs text-muted-foreground truncate max-w-xs">{item.lastMessageText || 'Chưa có tin nhắn'}</p>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      className: 'text-xs text-muted-foreground',
      cell: (item) => new Date(item.createdAt).toLocaleDateString('vi-VN'),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      className: 'pr-6',
      cell: (item) => (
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
      ),
    },
  ];

  return (
    <>
      <Topbar title="Thùng rác & Khôi phục dữ liệu" />
      <PageContainer className="select-none">
        {/* Banner Notice */}
        <InfoBanner
          icon={Trash2}
          title="Quản lý các mục đã Xóa mềm"
          action={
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
          }
        >
          Các cuộc hội thoại &amp; khách hàng ở đây đã bị ẩn khỏi Hộp thư và CRM. Bạn có thể <strong>Khôi phục</strong> về vị trí cũ hoặc <strong>Xóa vĩnh viễn</strong>.
        </InfoBanner>

        {/* Trash Data Table */}
        <DataTable
          columns={trashColumns}
          rows={trashItems}
          rowKey={(item) => item.id}
          loading={loading}
          empty={
            <EmptyState
              bare
              icon={Trash2}
              title="Thùng rác trống"
              description="Không có cuộc hội thoại nào bị xóa mềm."
            />
          }
          footer={<span>Hiển thị: <strong>{trashItems.length}</strong> mục trong thùng rác</span>}
        />
      </PageContainer>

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
