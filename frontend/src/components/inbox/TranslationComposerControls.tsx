'use client';

import React, { useState } from 'react';
import { Languages, Eye, X, Loader2, Globe, Settings2 } from 'lucide-react';
import { FrontendInboxService } from '@/services/inbox.service';
import { getLanguageName } from '@/types/translation';

export interface TranslationComposerControlsProps {
  customerPreferredLanguage?: string | null;
  customerAutoLanguage?: string | null;
  languageSource?: string | null;
  messageText: string;
  sendMode: 'original' | 'translated';
  onChangeSendMode: (mode: 'original' | 'translated') => void;
  onOpenCustomerLanguageModal?: () => void;
  disabled?: boolean;
}

export function TranslationComposerControls({
  customerPreferredLanguage,
  customerAutoLanguage,
  languageSource,
  messageText,
  sendMode,
  onChangeSendMode,
  onOpenCustomerLanguageModal,
  disabled = false,
}: TranslationComposerControlsProps) {
  const [previewing, setPreviewing] = useState(false);
  const [previewText, setPreviewText] = useState<string | null>(null);

  const rawTargetLang = (
    customerPreferredLanguage ||
    (languageSource !== 'UNKNOWN' ? customerAutoLanguage : null)
  )?.toUpperCase();

  // Khách hàng là người Việt hoặc chưa xác định ngôn ngữ ngoại quốc -> mặc định Tiếng Việt
  const isCustomerVietnamese = !rawTargetLang || rawTargetLang === 'VI';
  const effectiveTargetLang = isCustomerVietnamese ? 'VI' : rawTargetLang;
  const isAutoDetecting = languageSource === 'AUTO_DETECTING';
  const targetLangName = isCustomerVietnamese
    ? 'Tiếng Việt (Mặc định)'
    : isAutoDetecting
      ? `${getLanguageName(effectiveTargetLang)} (Đang xác nhận)`
      : getLanguageName(effectiveTargetLang);

  // Tự động chuyển về 'original' nếu khách hàng là tiếng Việt
  React.useEffect(() => {
    if (isCustomerVietnamese && sendMode === 'translated') {
      onChangeSendMode('original');
    }
  }, [isCustomerVietnamese, sendMode, onChangeSendMode]);

  const handlePreview = async () => {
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
  };

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {/* Preview Card (nếu người dùng bấm Xem trước) */}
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
            onClick={() => setPreviewText(null)}
            className="p-1 hover:bg-violet-200/50 dark:hover:bg-violet-900/50 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
            title="Đóng xem trước"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Toolbar controls */}
      <div className="flex items-center justify-between gap-2 text-xs select-none">
        {/* Send Mode Toggle: Original vs Translated */}
        <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangeSendMode('original')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
              sendMode === 'original'
                ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-2xs'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            Gửi nguyên văn (Tiếng Việt)
          </button>

          <button
            type="button"
            disabled={disabled || isCustomerVietnamese}
            onClick={() => onChangeSendMode('translated')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer ${
              sendMode === 'translated'
                ? 'bg-primary-600 text-white shadow-2xs'
                : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
            } ${isCustomerVietnamese ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={
              isCustomerVietnamese
                ? 'Khách hàng sử dụng Tiếng Việt (hoặc chưa chọn ngôn ngữ nước ngoài)'
                : `Gửi bản dịch sang ${targetLangName}`
            }
          >
            <Languages className="w-3 h-3" />
            <span>
              {isCustomerVietnamese
                ? 'Gửi bản dịch'
                : `Gửi bản dịch (VI → ${effectiveTargetLang})`}
            </span>
          </button>
        </div>

        {/* Action buttons: Xem trước bản dịch & Quản lý ngôn ngữ khách */}
        <div className="flex items-center gap-1.5">
          {sendMode === 'translated' && (
            <button
              type="button"
              disabled={disabled || !messageText.trim() || previewing}
              onClick={handlePreview}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300 transition cursor-pointer disabled:opacity-40"
              title="Xem trước bản dịch DeepL trước khi gửi"
            >
              {previewing ? (
                <Loader2 className="w-3 h-3 animate-spin text-primary-500" />
              ) : (
                <Eye className="w-3 h-3 text-slate-500" />
              )}
              <span>Xem bản dịch</span>
            </button>
          )}

          {onOpenCustomerLanguageModal && (
            <button
              type="button"
              onClick={onOpenCustomerLanguageModal}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
              title="Chỉnh sửa ngôn ngữ của khách hàng"
            >
              <Globe className="w-3 h-3 text-primary-500" />
              <span className="font-semibold">{targetLangName}</span>
              {languageSource === 'MANUAL' && (
                <span className="text-[9px] px-1 py-0.2 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded font-bold">
                  Đã khóa
                </span>
              )}
              <Settings2 className="w-2.5 h-2.5 ml-0.5 opacity-60" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
