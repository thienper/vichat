'use client';

import React, { useState } from 'react';
import { Globe, Sparkles, Check, Trash2 } from 'lucide-react';
import type { PersonaItem, IndustryCategory, IndustryTemplate } from '@/services/ai.service';
import type { ChannelItem } from '@/services/channel.service';
import { HelpTip } from './types';
import { TemplateLibraryModal } from './TemplateLibraryModal';

interface PersonaTabProps {
  channels: ChannelItem[];
  personas: PersonaItem[];
  selectedScope: 'shared' | 'channel';
  selectedChannelId: string;
  currentForm: PersonaItem;
  setCurrentForm: React.Dispatch<React.SetStateAction<PersonaItem>>;
  onSelectScope: (scope: 'shared' | 'channel', channelId?: string) => void;
  onSavePersona: () => void;
  savingPersona: boolean;
  dbCategories: IndustryCategory[];
  dbTemplates: IndustryTemplate[];
  loadingTemplates: boolean;
  onApplyTemplate: (tpl: IndustryTemplate) => void;
}

export function PersonaTab({
  channels,
  personas,
  selectedScope,
  selectedChannelId,
  currentForm,
  setCurrentForm,
  onSelectScope,
  onSavePersona,
  savingPersona,
  dbCategories,
  dbTemplates,
  loadingTemplates,
  onApplyTemplate,
}: PersonaTabProps) {
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  const selectedChannel = channels.find((c) => c.id === selectedChannelId);
  const hasChannelCustom =
    selectedScope === 'channel' &&
    personas.some((p) => p.scope === 'channel' && p.channelId === selectedChannelId && p.rawMarkdown?.trim());

  return (
    <div className="w-full animate-in fade-in duration-150">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Scope List */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs space-y-3">
          <button
            type="button"
            onClick={() => onSelectScope('shared')}
            className={`w-full text-left px-3 py-2.5 rounded-xl transition cursor-pointer flex items-center gap-2.5 text-xs font-semibold ${
              selectedScope === 'shared'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span className="truncate">Mặc định toàn shop</span>
          </button>

          <div className="border-t border-slate-100 pt-2.5 space-y-1">
            <div className="px-2 pb-1 text-[11px] font-semibold text-slate-400 flex items-center justify-between">
              <span>Riêng theo kênh</span>
              <span>{channels.length}</span>
            </div>

            {channels.length > 0 ? (
              <div className="space-y-1 max-h-[420px] overflow-y-auto">
                {channels.map((ch) => {
                  const isCustom = personas.some(
                    (p) => p.scope === 'channel' && p.channelId === ch.id && p.rawMarkdown?.trim(),
                  );
                  const active = selectedScope === 'channel' && selectedChannelId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onSelectScope('channel', ch.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-2.5 text-xs ${
                        active
                          ? 'bg-primary-500 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {ch.avatarUrl ? (
                        <img src={ch.avatarUrl} alt={ch.name} className="w-6 h-6 rounded-full object-cover shrink-0" />
                      ) : (
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                            active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {ch.name[0]?.toUpperCase() || 'C'}
                        </span>
                      )}
                      <span className="truncate flex-1 font-medium">{ch.name}</span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isCustom
                            ? active
                              ? 'bg-emerald-300'
                              : 'bg-emerald-500'
                            : active
                            ? 'bg-white/30'
                            : 'bg-slate-200'
                        }`}
                        title={isCustom ? 'Đã tùy chỉnh riêng' : 'Đang dùng mặc định'}
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="px-2 py-3 text-xs text-slate-400">Chưa có kênh nào được kết nối.</p>
            )}
          </div>
        </aside>

        {/* Right Editor */}
        <div className="lg:col-span-9 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900">
                {selectedScope === 'shared'
                  ? 'Phong cách chung (Toàn shop)'
                  : selectedChannel?.name || 'Kênh riêng'}
              </h3>
              {selectedScope === 'channel' && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    hasChannelCustom
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {hasChannelCustom ? 'Tùy chỉnh riêng' : 'Kế thừa toàn shop'}
                </span>
              )}
              <HelpTip text="Nhập thông tin shop, cách xưng hô, quy trình tư vấn và chính sách. Kênh nào để trống sẽ tự dùng cấu hình chung." />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTemplateModalOpen(true)}
                className="h-9 px-3.5 rounded-xl border border-primary-200 bg-primary-50/70 hover:bg-primary-100 text-xs font-semibold text-primary-700 cursor-pointer flex items-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Kho mẫu ({dbTemplates.length})
              </button>

              {currentForm.rawMarkdown && (
                <button
                  type="button"
                  onClick={() => setCurrentForm({ ...currentForm, rawMarkdown: '' })}
                  className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:text-red-600 text-slate-400 cursor-pointer flex items-center justify-center transition"
                  title="Xóa trắng nội dung"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={onSavePersona}
                disabled={savingPersona}
                className="h-9 px-4 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingPersona ? 'Đang lưu...' : 'Lưu phong cách'}
              </button>
            </div>
          </div>

          <textarea
            rows={18}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            value={currentForm.rawMarkdown || ''}
            onChange={(e) => setCurrentForm({ ...currentForm, rawMarkdown: e.target.value })}
            placeholder={`Nhập vai trò, cách xưng hô, thông tin cửa hàng, chính sách bảo hành và quy tắc chốt đơn...\n\nGợi ý: Bấm "Kho mẫu" ở góc phải để chọn nhanh kịch bản chuẩn theo ngành nghề.`}
            className="w-full p-4 rounded-xl border border-slate-200 text-[13px] leading-relaxed outline-none focus:border-primary-500 bg-slate-50/30 text-slate-800 resize-y"
          />

          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Hỗ trợ định dạng văn bản thường hoặc Markdown</span>
            <span className="font-mono">{(currentForm.rawMarkdown || '').length.toLocaleString('vi-VN')} ký tự</span>
          </div>
        </div>
      </div>

      <TemplateLibraryModal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        categories={dbCategories}
        templates={dbTemplates}
        loading={loadingTemplates}
        onApply={onApplyTemplate}
      />
    </div>
  );
}
