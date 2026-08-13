'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Clock,
  Calendar,
  Repeat,
  Image as ImageIcon,
  Loader2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Upload,
} from 'lucide-react';
import {
  ScheduledMessageItem,
  RepeatType,
  ScheduledMessageService,
} from '@/services/scheduled-message.service';
import { FrontendInboxService } from '@/services/inbox.service';
import toast from 'react-hot-toast';

interface ScheduledMessageModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversationId: string;
  editItem?: ScheduledMessageItem | null;
  onSuccess: () => void;
}

export const ScheduledMessageModal: React.FC<ScheduledMessageModalProps> = ({
  isOpen,
  onClose,
  conversationId,
  editItem,
  onSuccess,
}) => {
  const [scheduledAt, setScheduledAt] = useState<string>('');
  const [repeatType, setRepeatType] = useState<RepeatType>('ONCE');
  const [text, setText] = useState<string>('');
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (editItem) {
        // Edit mode
        const dt = new Date(editItem.scheduledAt);
        // Format to YYYY-MM-DDTHH:mm for datetime-local input (Local Time)
        const year = dt.getFullYear();
        const month = String(dt.getMonth() + 1).padStart(2, '0');
        const day = String(dt.getDate()).padStart(2, '0');
        const hours = String(dt.getHours()).padStart(2, '0');
        const minutes = String(dt.getMinutes()).padStart(2, '0');
        setScheduledAt(`${year}-${month}-${day}T${hours}:${minutes}`);
        setRepeatType(editItem.repeatType || 'ONCE');
        setText(editItem.text || '');
        setMediaUrl(editItem.mediaUrl || '');
      } else {
        // Create mode — Default to current time + 15 minutes
        const dt = new Date(Date.now() + 15 * 60 * 1000);
        const year = dt.getFullYear();
        const month = String(dt.getMonth() + 1).padStart(2, '0');
        const day = String(dt.getDate()).padStart(2, '0');
        const hours = String(dt.getHours()).padStart(2, '0');
        const minutes = String(dt.getMinutes()).padStart(2, '0');
        setScheduledAt(`${year}-${month}-${day}T${hours}:${minutes}`);
        setRepeatType('ONCE');
        setText('');
        setMediaUrl('');
      }
    }
  }, [isOpen, editItem]);

  if (!isOpen) return null;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Vui lòng chọn file hình ảnh hợp lệ');
      return;
    }

    try {
      setUploadingImage(true);
      const res = await FrontendInboxService.uploadMedia(file);
      setMediaUrl(res.mediaUrl);
      toast.success('Đã tải ảnh đính kèm lên thành công!');
    } catch (err: any) {
      toast.error(err?.message || 'Tải ảnh thất bại');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!text.trim() && !mediaUrl) {
      toast.error('Vui lòng nhập nội dung tin nhắn hoặc đính kèm 1 hình ảnh!');
      return;
    }

    if (!scheduledAt) {
      toast.error('Vui lòng chọn thời gian gửi tin nhắn!');
      return;
    }

    const scheduledDate = new Date(scheduledAt);
    if (scheduledDate.getTime() <= Date.now()) {
      toast.error('Thời gian hẹn giờ phải lớn hơn thời gian hiện tại!');
      return;
    }

    try {
      setSubmitting(true);
      if (editItem) {
        await ScheduledMessageService.update(editItem.id, {
          text: text.trim() || undefined,
          mediaUrl: mediaUrl || undefined,
          scheduledAt: scheduledDate.toISOString(),
          repeatType,
        });
        toast.success('Cập nhật tin nhắn hẹn giờ thành công!');
      } else {
        await ScheduledMessageService.create({
          conversationId,
          text: text.trim() || undefined,
          mediaUrl: mediaUrl || undefined,
          scheduledAt: scheduledDate.toISOString(),
          repeatType,
        });
        toast.success('Đã lên lịch gửi tin nhắn thành công!');
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Thao tác thất bại, vui lòng thử lại');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-primary-100 dark:bg-primary-950/80 text-primary-600 dark:text-primary-400 flex items-center justify-center shadow-2xs">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-800 dark:text-slate-100">
                {editItem ? 'Chỉnh sửa tin nhắn hẹn giờ' : 'Hẹn giờ gửi tin nhắn mới'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tự động gửi tin nhắn cho khách hàng đúng thời điểm mong muốn
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Time & Repeat type Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Scheduled At */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary-500" /> Thời gian gửi tin
              </label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition"
                required
              />
            </div>

            {/* Repeat Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5 text-violet-500" /> Tần suất lặp lại
              </label>
              <select
                value={repeatType}
                onChange={(e) => setRepeatType(e.target.value as RepeatType)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition cursor-pointer"
              >
                <option value="ONCE">Gửi 1 lần duy nhất</option>
                <option value="DAILY">Lặp lại hằng ngày</option>
                <option value="WEEKLY">Lặp lại hằng tuần</option>
                <option value="MONTHLY">Lặp lại hằng tháng</option>
              </select>
            </div>
          </div>

          {/* Text Content */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Nội dung tin nhắn
            </label>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Nhập nội dung tin nhắn văn bản cần hẹn giờ gửi..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition resize-none leading-relaxed"
            />
          </div>

          {/* Image Attachment Picker */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-emerald-500" /> Hình ảnh đính kèm (Tùy chọn)
              </span>
              {mediaUrl && (
                <button
                  type="button"
                  onClick={() => setMediaUrl('')}
                  className="text-red-500 hover:text-red-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Gỡ bỏ ảnh
                </button>
              )}
            </label>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />

            {mediaUrl ? (
              <div className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-2 flex items-center gap-3">
                <img
                  src={mediaUrl}
                  alt="Attachment preview"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 shadow-2xs shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    Hình ảnh đính kèm đã tải lên
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{mediaUrl}</p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="w-full py-3 px-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer disabled:opacity-50"
              >
                {uploadingImage ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                    <span>Đang tải ảnh lên Cloud...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-slate-400" />
                    <span>Bấm vào đây để chọn ảnh đính kèm</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Help Note */}
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-[11px] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Lưu ý hẹn giờ:</p>
              <p className="mt-0.5 text-amber-700 dark:text-amber-400">
                Tin nhắn sẽ tự động gửi khi đến đúng mốc thời gian đã đặt. Bạn có thể thêm tối đa 3 tin nhắn hẹn giờ trong một cuộc hội thoại.
              </p>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-extrabold shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{editItem ? 'Lưu thay đổi' : 'Đặt lịch hẹn giờ'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
