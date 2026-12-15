'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Languages, Eye, X, Loader2, Globe, Settings2, Check } from 'lucide-react';
import { FrontendInboxService } from '@/services/inbox.service';
import { getLanguageName } from '@/types/translation';

/**
 * Dịch tin nhắn đi — tách thành 3 phần để giao diện soạn tin gọn:
 *  - `useTranslationComposer`: state + logic dùng chung (gọi 1 lần ở trang inbox).
 *  - `TranslationMenuSection`: các tuỳ chọn, đặt BÊN TRONG menu "…" của khung soạn tin.
 *  - `TranslationStatusBar`: chỉ hiện khi cần (đang ở chế độ gửi bản dịch / có bản xem trước),
 *    còn lại không chiếm chỗ.
 */

export interface UseTranslationComposerArgs {
  /** false với chat nhóm / chưa chọn hội thoại — không có dịch thuật. */
  enabled: boolean;
  customerPreferredLanguage?: string | null;
  customerAutoLanguage?: string | null;
  languageSource?: string | null;
  messageText: string;
  sendMode: 'original' | 'translated';
  onChangeSendMode: (mode: 'original' | 'translated') => void;
}

export function useTranslationComposer({
  enabled,
  customerPreferredLanguage,
  customerAutoLanguage,
  languageSource,
  messageText,
  sendMode,
  onChangeSendMode,
}: UseTranslationComposerArgs) {
  const [previewing, setPreviewing] = useState(false);
  const [previewText, setPreviewText] = useState<string | null>(null);

  const rawTargetLang = (
    customerPreferredLanguage ||
    (languageSource !== 'UNKNOWN' ? customerAutoLanguage : null)
  )?.toUpperCase();

  // Khách hàng là người Việt hoặc chưa xác định ngôn ngữ ngoại quốc -> mặc định Tiếng Việt
  const isCustomerVietnamese = !rawTargetLang || rawTargetLang === 'VI';
  const effectiveTargetLang = isCustomerVietnamese ? 'VI' : (rawTargetLang as string);
  const isAutoDetecting = languageSource === 'AUTO_DETECTING';
  const targetLangName = isCustomerVietnamese
    ? 'Tiếng Việt (Mặc định)'
    : isAutoDetecting
      ? `${getLanguageName(effectiveTargetLang)} (Đang xác nhận)`
      : getLanguageName(effectiveTargetLang);

  // Tự động chuyển về 'original' nếu khách hàng là tiếng Việt
  useEffect(() => {
    if (enabled && isCustomerVietnamese && sendMode === 'translated') {
      onChangeSendMode('original');
    }
  }, [enabled, isCustomerVietnamese, sendMode, onChangeSendMode]);

  // Bản xem trước chỉ có nghĩa khi đang ở chế độ gửi bản dịch.
  const visiblePreviewText = sendMode === 'translated' ? previewText : null;

  const handlePreview = useCallback(async () => {
    if (!messageText.trim() || previewing || isCustomerVietnamese) return;
    setPreviewing(true);
    try {
      const res = await FrontendInboxService.previewTranslation(
        messageText.trim(),
        effectiveTargetLang,
        'VI',
      );
      setPreviewText(res.translatedText);
    } catch (err) {
      console.warn('Lỗi xem trước bản dịch:', err);
    } finally {
      setPreviewing(false);
    }
  }, [messageText, previewing, isCustomerVietnamese, effectiveTargetLang]);

  return {
    enabled,
    sendMode,
    onChangeSendMode,
    languageSource,
    isCustomerVietnamese,
    effectiveTargetLang,
    targetLangName,
    messageText,
    previewing,
    previewText: visiblePreviewText,
    clearPreview:() => setPreviewText(null),
    handlePreview,
  };
}

export type TranslationComposerState = ReturnType<typeof useTranslationComposer>;

// ─── Phần nằm trong menu "…" ─────────────────────────────────────────

export function TranslationMenuSection({
  ctl,
  onOpenCustomerLanguageModal,
  onDone,
}: {
  ctl: TranslationComposerState;
  onOpenCustomerLanguageModal?: () => void;
  /** Gọi sau khi chọn xong 1 mục để đóng menu. */
  onDone?: () => void;
}) {
  const {
    sendMode,
    onChangeSendMode,
    isCustomerVietnamese,
    effectiveTargetLang,
    targetLangName,
    languageSource,
    messageText,
    previewing,
    handlePreview,
  } = ctl;

  const itemClass =
    'w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="mt-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800">
      <div className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 tracking-wider uppercase px-2 py-1 flex items-center gap-1.5">
        <Languages className="w-3.5 h-3.5 text-violet-500" /> Dịch tin nhắn
      </div>
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={() => {
            onChangeSendMode('original');
            onDone?.();
          }}
          className={itemClass}
        >
          <Check className={`w-3.5 h-3.5 shrink-0 ${sendMode === 'original' ? 'text-primary-500' : 'opacity-0'}`} />
          <span className="truncate">Gửi nguyên văn (Tiếng Việt)</span>
        </button>

        <button
          type="button"
          disabled={isCustomerVietnamese}
          onClick={() => {
            onChangeSendMode('translated');
            onDone?.();
          }}
          className={itemClass}
          title={
            isCustomerVietnamese
              ? 'Khách hàng sử dụng Tiếng Việt (hoặc chưa chọn ngôn ngữ nước ngoài)'
              : `Gửi bản dịch sang ${targetLangName}`
          }
        >
          <Check className={`w-3.5 h-3.5 shrink-0 ${sendMode === 'translated' ? 'text-primary-500' : 'opacity-0'}`} />
          <span className="truncate">
            {isCustomerVietnamese ? 'Gửi bản dịch' : `Gửi bản dịch (VI → ${effectiveTargetLang})`}
          </span>
        </button>

        {sendMode === 'translated' && (
          <button
            type="button"
            disabled={!messageText.trim() || previewing}
            onClick={() => {
              handlePreview();
              onDone?.();
            }}
            className={itemClass}
            title="Xem trước bản dịch DeepL trước khi gửi"
          >
            {previewing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-500 shrink-0" />
            ) : (
              <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className="truncate">Xem bản dịch</span>
          </button>
        )}

        {onOpenCustomerLanguageModal && (
          <button
            type="button"
            onClick={() => {
              onOpenCustomerLanguageModal();
              onDone?.();
            }}
            className={itemClass}
            title="Chỉnh sửa ngôn ngữ của khách hàng"
          >
            <Globe className="w-3.5 h-3.5 text-primary-500 shrink-0" />
            <span className="truncate flex-1">Ngôn ngữ khách: {targetLangName}</span>
            {languageSource === 'MANUAL' && (
              <span className="text-[9px] px-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded font-bold shrink-0">
                Đã khóa
              </span>
            )}
            <Settings2 className="w-3 h-3 opacity-60 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Thanh trạng thái (chỉ hiện khi cần) ─────────────────────────────

export function TranslationStatusBar({ ctl }: { ctl: TranslationComposerState }) {
  const { enabled, sendMode, onChangeSendMode, effectiveTargetLang, targetLangName, previewText, clearPreview } = ctl;

  if (!enabled || (sendMode !== 'translated' && !previewText)) return null;

  return (
    <div className="flex flex-col gap-1.5 w-full pb-1.5 border-b border-slate-100 dark:border-slate-800/80">
      {sendMode === 'translated' && (
        <div className="flex items-center justify-between gap-2 text-[11px] select-none">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold">
            <Languages className="w-3 h-3" />
            Đang gửi bản dịch (VI → {effectiveTargetLang})
          </span>
          <button
            type="button"
            onClick={() => onChangeSendMode('original')}
            className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 font-semibold cursor-pointer"
          >
            Gửi nguyên văn
          </button>
        </div>
      )}

      {previewText && (
        <div className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-violet-50/90 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800 text-xs shadow-2xs animate-in fade-in duration-150">
          <div className="flex items-start gap-2 min-w-0">
            <Globe className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-violet-800 dark:text-violet-300">
                Bản dịch dự kiến ({targetLangName}):
              </span>
              <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line break-words font-medium">
                {previewText}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearPreview}
            className="p-1 hover:bg-violet-200/50 dark:hover:bg-violet-900/50 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
            title="Đóng xem trước"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
