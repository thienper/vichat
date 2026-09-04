'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LifeBuoy, Loader2, Send } from 'lucide-react';
import { TicketService, SupportTicket } from '@/services/ticket.service';
import toast from 'react-hot-toast';

interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newTicket: SupportTicket) => void;
}

export function CreateTicketModal({ isOpen, onClose, onSuccess }: CreateTicketModalProps) {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('general');
  const [priority, setPriority] = useState<string>('medium');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!subject.trim()) {
      toast.error('Vui lòng nhập tiêu đề yêu cầu');
      return;
    }
    if (subject.trim().length < 5) {
      toast.error('Tiêu đề phải có ít nhất 5 ký tự');
      return;
    }
    if (!description.trim()) {
      toast.error('Vui lòng nhập nội dung mô tả chi tiết');
      return;
    }
    if (description.trim().length < 10) {
      toast.error('Mô tả phải có ít nhất 10 ký tự');
      return;
    }

    try {
      setIsSubmitting(true);
      const newTicket = await TicketService.createTicket({
        subject: subject.trim(),
        description: description.trim(),
        category,
        priority,
      });

      toast.success('Tạo ticket hỗ trợ thành công!');
      // Reset form
      setSubject('');
      setDescription('');
      setCategory('general');
      setPriority('medium');
      onSuccess(newTicket);
      onClose();
    } catch (err: unknown) {
      console.error('Lỗi tạo ticket:', err);
      const message = err instanceof Error ? err.message : 'Không thể tạo ticket, vui lòng thử lại';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSubmitting && !open && onClose()}>
      <DialogContent className="sm:max-w-[550px] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <LifeBuoy className="w-4 h-4" />
            </div>
            Tạo Ticket Hỗ Trợ Mới
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
            Gửi yêu cầu tới đội ngũ kỹ thuật ViChat. Chúng tôi sẽ phản hồi trong thời gian sớm nhất.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Tiêu đề */}
          <div className="space-y-1.5">
            <Label htmlFor="subject" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tiêu đề sự cố / yêu cầu <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="subject"
              placeholder="VD: Không kết nối được kênh Facebook Fanpage, cần hỗ trợ..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={isSubmitting}
              className="text-xs h-9 bg-slate-50/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus-visible:ring-indigo-500"
            />
          </div>

          {/* Hàng: Danh mục & Mức độ ưu tiên */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Danh mục yêu cầu
              </Label>
              <Select value={category} onValueChange={setCategory} disabled={isSubmitting}>
                <SelectTrigger className="h-9 text-xs bg-slate-50/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700">
                  <SelectValue placeholder="Chọn danh mục" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general" className="text-xs">Hỗ trợ chung</SelectItem>
                  <SelectItem value="billing" className="text-xs">Thanh toán & Gói cước</SelectItem>
                  <SelectItem value="bug" className="text-xs">Báo lỗi kỹ thuật</SelectItem>
                  <SelectItem value="feature_request" className="text-xs">Góp ý tính năng</SelectItem>
                  <SelectItem value="security" className="text-xs">Bảo mật & Tài khoản</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Mức độ ưu tiên
              </Label>
              <Select value={priority} onValueChange={setPriority} disabled={isSubmitting}>
                <SelectTrigger className="h-9 text-xs bg-slate-50/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700">
                  <SelectValue placeholder="Chọn mức độ" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low" className="text-xs">Thấp (Tư vấn bình thường)</SelectItem>
                  <SelectItem value="medium" className="text-xs">Trung bình</SelectItem>
                  <SelectItem value="high" className="text-xs">Cao (Ảnh hưởng bán hàng)</SelectItem>
                  <SelectItem value="critical" className="text-xs text-rose-600 font-semibold">Khẩn cấp (Sập hệ thống)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Mô tả chi tiết */}
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mô tả chi tiết <span className="text-rose-500">*</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Mô tả cụ thể sự cố bạn đang gặp phải, các bước dẫn đến lỗi hoặc nội dung cần giải đáp..."
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
              className="text-xs bg-slate-50/50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 focus-visible:ring-indigo-500 resize-none"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="text-xs h-8 border-slate-200 dark:border-slate-700"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="text-xs h-8 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold gap-1.5 shadow-sm shadow-indigo-500/20"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang gửi yêu cầu...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Gửi yêu cầu hỗ trợ
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
