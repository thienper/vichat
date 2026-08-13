'use client';

import React, { useState } from 'react';
import { MessageSquare, Phone } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { SafeAvatarImg } from '../common/SafeAvatarImg';

interface ContactMessageBubbleProps {
  content?: string | null;
  metadata?: Record<string, any> | null;
  isOutbound: boolean;
}

export const ContactMessageBubble: React.FC<ContactMessageBubbleProps> = ({
  content,
  metadata,
  isOutbound,
}) => {
  const [showFullQr, setShowFullQr] = useState(false);

  const name = metadata?.name || content?.replace(/^Danh thiếp:\s*/, '').split(' - ')[0] || 'Danh thiếp';
  const phone = metadata?.phone || content?.split(' - ')[1] || '';
  const avatarUrl = metadata?.avatarUrl || undefined;
  const remoteId = metadata?.remoteId || metadata?.userId || metadata?.uid || '';

  const targetIdentifier = phone || remoteId;
  const zaloUrl = metadata?.qrTargetLink || (targetIdentifier ? `https://zalo.me/${targetIdentifier}` : 'https://zalo.me');
  const qrCodeUrl =
    metadata?.qrCodeUrl ||
    `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(zaloUrl)}`;

  const handleChat = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (zaloUrl) {
      window.open(zaloUrl, '_blank');
    } else if (phone) {
      window.location.href = `tel:${phone}`;
    } else {
      toast.error('Không tìm thấy thông tin kết nối Zalo');
    }
  };

  return (
    <div className="my-1 max-w-[320px] w-full select-none">
      {/* Outer Card with white padded border matching Zalo Web screenshot */}
      <div className="p-1.5 bg-white dark:bg-slate-800 rounded-[22px] border border-slate-200/80 dark:border-slate-700 shadow-xs">
        {/* Inner Blue Container */}
        <div className="bg-[#1570ef] text-white rounded-[16px] overflow-hidden shadow-inner">
          {/* Main Info Row: Avatar + Name/Subtext (Left) & Embedded QR (Right) */}
          <div className="p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <SafeAvatarImg
                src={avatarUrl}
                alt={name}
                className="w-12 h-12 rounded-full object-cover border-2 border-white/90 shadow-2xs shrink-0"
                fallbackLetter={name.charAt(0).toUpperCase()}
                fallbackBg="bg-blue-800 text-white"
              />

              <div className="min-w-0 flex-1">
                <h4 className="text-base font-bold text-white leading-snug truncate" title={name}>
                  {name}
                </h4>
                <p className="text-xs text-blue-100/90 font-normal mt-0.5 truncate">
                  {phone ? phone : 'Không kèm số điện thoại'}
                </p>
              </div>
            </div>

            {/* White QR Box on Right */}
            {qrCodeUrl && (
              <button
                onClick={() => setShowFullQr(!showFullQr)}
                className="w-13 h-13 bg-white p-1 rounded-xl shrink-0 border border-white/40 shadow-2xs hover:scale-105 transition cursor-pointer flex items-center justify-center"
                title="Bấm để phóng to mã QR"
              >
                <img
                  src={qrCodeUrl}
                  alt="Zalo QR"
                  className="w-full h-full object-contain rounded"
                />
              </button>
            )}
          </div>

          {/* Expanded QR Modal View */}
          {showFullQr && qrCodeUrl && (
            <div className="px-3.5 pb-3">
              <div className="p-2 bg-white rounded-xl text-center shadow-md animate-in fade-in zoom-in-95 duration-150">
                <img src={qrCodeUrl} alt="Zalo QR Code" className="w-36 h-36 mx-auto object-contain" />
                <p className="text-[10px] text-slate-600 font-medium mt-1">
                  Quét mã bằng Zalo để kết bạn
                </p>
              </div>
            </div>
          )}

          {/* Bottom Action Bar: Dark Blue button with 💬 Nhắn tin */}
          <button
            onClick={handleChat}
            className="w-full bg-[#1158c7] py-2.5 px-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-white border-t border-white/10 hover:bg-[#0e4aa8] transition cursor-pointer active:bg-[#0b3d8c]"
          >
            <MessageSquare className="w-4 h-4 fill-white/20 text-white" />
            <span className="underline underline-offset-2">Nhắn tin</span>
          </button>
        </div>
      </div>
    </div>
  );
};



