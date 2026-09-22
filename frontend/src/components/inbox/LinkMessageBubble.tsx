'use client';

import React from 'react';
import { ExternalLink, Globe } from 'lucide-react';

interface LinkMessageBubbleProps {
  content?: string | null;
  mediaUrl?: string | null;
  metadata?: Record<string, any> | null;
  isOutbound: boolean;
}

/**
 * Helper component tự động chuyển các đường dẫn (URL) trong văn bản thành thẻ <a> có thể nhấp được
 */
export const FormattedMessageText: React.FC<{
  text: string;
  isOutbound?: boolean;
  className?: string;
}> = ({ text, isOutbound = false, className = '' }) => {
  if (!text) return null;

  // Regex nhận diện URL (http, https, www.)
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
  const parts = text.split(urlRegex);

  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (urlRegex.test(part)) {
          urlRegex.lastIndex = 0;
          const href = part.startsWith('www.') ? `https://${part}` : part;
          return (
            <a
              key={i}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={
                isOutbound
                  ? 'text-white underline underline-offset-2 hover:text-blue-100 break-all font-medium transition-colors'
                  : 'text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300 break-all font-medium transition-colors'
              }
            >
              {part}
            </a>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </span>
  );
};

/**
 * Helper nhận diện URL có phải là hình ảnh hay không
 */
export const isImageUrl = (url?: string | null): boolean => {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return false;
  const cleanUrl = trimmed.split('?')[0].split('#')[0].toLowerCase();
  if (/\.(jpg|jpeg|png|gif|webp|bmp|heic|heif|svg)$/i.test(cleanUrl)) return true;
  if (/zpc\.zdn\.vn/i.test(trimmed) || /photo.*\.zdn\.vn/i.test(trimmed) || /avatar.*\.zdn\.vn/i.test(trimmed)) return true;
  return false;
};

export const LinkMessageBubble: React.FC<LinkMessageBubbleProps> = ({
  content,
  mediaUrl,
  metadata,
  isOutbound,
}) => {
  // Loại bỏ tiền tố "Danh thiếp: " nếu tin nhắn cũ trong DB từng bị parse nhầm
  const cleanContent = content?.replace(/^Danh thiếp:\s*/, '').trim() || '';

  // Trích xuất metadata link
  const metaHref = metadata?.href || metadata?.url || metadata?.link;
  let href = metaHref;

  // Nếu trong metadata không có href, tìm URL đầu tiên trong text
  if (!href && cleanContent) {
    const urlMatch = cleanContent.match(/(https?:\/\/[^\s]+|www\.[^\s]+)/i);
    if (urlMatch) {
      href = urlMatch[0].startsWith('www.') ? `https://${urlMatch[0]}` : urlMatch[0];
    }
  }

  // Fallback an toàn: Nếu link hoặc content trỏ tới ảnh trực tiếp (tin nhắn ảnh cũ bị parse nhầm thành link),
  // render dưới dạng Ảnh chuẩn mực để không bị bung Rich Preview Card rác
  const targetImageUrl = (isImageUrl(href) ? href : null) || (isImageUrl(cleanContent) ? cleanContent : null) || (isImageUrl(mediaUrl) ? mediaUrl : null);
  if (targetImageUrl) {
    return (
      <div className="flex flex-col gap-1.5 max-w-sm w-fit select-none">
        <img
          src={targetImageUrl}
          alt="Hình ảnh"
          className="max-w-xs max-h-60 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs cursor-pointer hover:opacity-95 transition"
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.open(targetImageUrl, '_blank');
            }
          }}
        />
        {cleanContent && !isImageUrl(cleanContent) && cleanContent !== targetImageUrl && (
          <div
            className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line break-words w-fit max-w-full shadow-2xs ${
              isOutbound
                ? 'bg-primary-600 text-white rounded-br-xs font-normal'
                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-xs font-normal'
            }`}
          >
            <FormattedMessageText text={cleanContent} isOutbound={isOutbound} />
          </div>
        )}
      </div>
    );
  }

  const title = metadata?.title || '';
  const description = metadata?.description || '';
  const thumb = metadata?.thumb || metadata?.thumbUrl || metadata?.src || mediaUrl || undefined;

  let domain = '';
  if (href) {
    try {
      domain = new URL(href.startsWith('http') ? href : `https://${href}`).hostname.replace(/^www\./, '');
    } catch {
      domain = href;
    }
  }

  const handleOpenLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (href) {
      window.open(href.startsWith('http') ? href : `https://${href}`, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="flex flex-col gap-1.5 max-w-sm w-fit select-none">
      {/* 1. Phần Text của tin nhắn (nếu có nội dung) */}
      {cleanContent && (
        <div
          className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line break-words w-fit max-w-full shadow-2xs ${
            isOutbound
              ? 'bg-primary-600 text-white rounded-br-xs font-normal'
              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-xs font-normal'
          }`}
        >
          <FormattedMessageText text={cleanContent} isOutbound={isOutbound} />
        </div>
      )}

      {/* 2. Thẻ Rich Preview Card (khi có link hoặc metadata) */}
      {href && (
        <div
          onClick={handleOpenLink}
          className={`rounded-xl border overflow-hidden shadow-2xs transition group/card cursor-pointer ${
            isOutbound
              ? 'bg-primary-700/80 border-primary-500/60 hover:bg-primary-700 text-white'
              : 'bg-white dark:bg-slate-800 border-slate-200/90 dark:border-slate-700 hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-xs'
          }`}
        >
          {/* Ảnh Thumbnail Preview nếu có */}
          {thumb && (
            <div className="w-full h-36 bg-slate-100 dark:bg-slate-900 relative overflow-hidden border-b border-slate-100 dark:border-slate-700/60">
              <img
                src={thumb}
                alt={title || 'Link preview'}
                className="w-full h-full object-cover group-hover/card:scale-102 transition-transform duration-300"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
          )}

          {/* Chi tiết liên kết */}
          <div className="p-3 space-y-1">
            {title && (
              <h4
                className={`text-xs font-bold leading-snug line-clamp-2 ${
                  isOutbound ? 'text-white' : 'text-slate-900 dark:text-slate-100 group-hover/card:text-primary-600 dark:group-hover/card:text-primary-400'
                }`}
                title={title}
              >
                {title}
              </h4>
            )}

            {description && description !== cleanContent && (
              <p
                className={`text-[11px] leading-relaxed line-clamp-2 ${
                  isOutbound ? 'text-primary-100/90' : 'text-slate-500 dark:text-slate-400'
                }`}
                title={description}
              >
                {description}
              </p>
            )}

            {/* Footer: Domain & External Icon */}
            <div className="flex items-center justify-between pt-1 text-[10px] font-semibold">
              <span
                className={`flex items-center gap-1 truncate ${
                  isOutbound ? 'text-primary-200' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                <Globe className="w-3 h-3 shrink-0" />
                <span className="truncate">{domain || href}</span>
              </span>
              <span
                className={`flex items-center gap-0.5 shrink-0 ${
                  isOutbound ? 'text-primary-200 group-hover/card:text-white' : 'text-slate-400 group-hover/card:text-primary-500'
                }`}
              >
                <span>Mở</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
