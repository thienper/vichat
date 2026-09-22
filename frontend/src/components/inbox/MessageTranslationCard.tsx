'use client';

import React, { useState } from 'react';
import { Languages, RefreshCw, Check, Copy, AlertCircle, Sparkles } from 'lucide-react';
import type { MessageItem } from '@/services/inbox.service';
import { getLanguageName } from '@/types/translation';

export interface MessageTranslationCardProps {
  message: MessageItem;
  onRetry?: (messageId: string) => void;
  onChangeLanguage?: () => void;
}

export function MessageTranslationCard({
  message,
  onRetry,
  onChangeLanguage,
}: MessageTranslationCardProps) {
  const [copied, setCopied] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const translation = message.translation;

  // Nếu không có translation hoặc là SKIPPED -> không render
  if (!translation || translation.status === 'SKIPPED') {
    return null;
  }

  // Nếu ngôn ngữ phát hiện là tiếng Việt (VI) hoặc trùng với target language -> KHÔNG render (giữ nguyên gốc)
  const detectedSource = translation.detectedSourceLanguage?.toUpperCase();
  const targetLang = (translation.targetLanguage || 'VI').toUpperCase();
  if (detectedSource === 'VI' || (detectedSource && detectedSource === targetLang)) {
    return null;
  }

  // Nếu bản dịch trống hoặc giống hệt tin nhắn gốc -> không render
  if (
    translation.status === 'COMPLETED' &&
    (!translation.translatedContent || translation.translatedContent.trim() === message.content?.trim())
  ) {
    return null;
  }

  // 1. Trạng thái ĐANG XỬ LÝ (PENDING / PROCESSING)
  if (translation.status === 'PENDING' || translation.status === 'PROCESSING') {
    return (
      <div className="mt-1 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/50 text-[11px] text-slate-400 min-h-[30px] animate-pulse select-none">
        <Sparkles className="w-3 h-3 text-primary-500 animate-spin" />
        <span>Đang dịch tin nhắn sang tiếng Việt...</span>
      </div>
    );
  }

  // 2. Trạng thái THẤT BẠI (RETRYABLE_FAILED / FINAL_FAILED)
  if (
    translation.status === 'RETRYABLE_FAILED' ||
    translation.status === 'FINAL_FAILED' ||
    translation.status === 'FAILED'
  ) {
    return (
      <div className="mt-1 flex items-center gap-2 px-2.5 py-1 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 text-[11px] text-amber-700 dark:text-amber-300">
        <AlertCircle className="w-3 h-3 text-amber-500 shrink-0" />
        <span>Không thể dịch</span>
        {onRetry && (
          <button
            type="button"
            disabled={retrying}
            onClick={async () => {
              setRetrying(true);
              try {
                await onRetry(message.id);
              } finally {
                setRetrying(false);
              }
            }}
            className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-200 hover:underline cursor-pointer ml-1"
          >
            <RefreshCw className={`w-2.5 h-2.5 ${retrying ? 'animate-spin' : ''}`} />
            <span>Thử lại</span>
          </button>
        )}
      </div>
    );
  }

  // 3. Trạng thái HOÀN THÀNH (COMPLETED)
  if (translation.status === 'COMPLETED' && translation.translatedContent) {
    const sourceLangName = getLanguageName(translation.detectedSourceLanguage);

    const handleCopy = () => {
      if (!translation.translatedContent) return;
      navigator.clipboard.writeText(translation.translatedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="mt-1 max-w-full rounded-2xl bg-slate-50/90 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/80 p-2.5 text-xs shadow-2xs transition-all animate-in fade-in duration-200">
        {/* Header: ViChat Translator Badge & Language Tag */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/60 dark:border-slate-700/60 text-[10px] text-slate-500 dark:text-slate-400 select-none">
          <div className="flex items-center gap-1 font-semibold">
            <Languages className="w-3 h-3 text-primary-600 dark:text-primary-400 shrink-0" />
            <span>Dịch bởi ViChat</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="text-primary-600 dark:text-primary-400 font-bold">
              {sourceLangName} → Tiếng Việt
            </span>
          </div>

          <div className="flex items-center gap-1">
            {onChangeLanguage && (
              <button
                type="button"
                onClick={onChangeLanguage}
                className="hover:text-primary-600 dark:hover:text-primary-400 text-[10px] transition cursor-pointer"
                title="Đổi ngôn ngữ khách hàng"
              >
                Đổi
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="p-1 hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-md transition text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              title="Sao chép bản dịch"
            >
              {copied ? <Check className="w-2.5 h-2.5 text-emerald-500" /> : <Copy className="w-2.5 h-2.5" />}
            </button>
          </div>
        </div>

        {/* Translation Body */}
        <div className="pt-1.5 text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line break-words font-medium">
          {translation.translatedContent}
        </div>
      </div>
    );
  }

  return null;
}
