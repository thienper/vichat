'use client';

import React, { useState } from 'react';
import { X, Sparkles, Search, Eye, Check, ArrowLeft, RefreshCw } from 'lucide-react';
import type { IndustryCategory, IndustryTemplate } from '@/services/ai.service';

interface TemplateLibraryModalProps {
  open: boolean;
  onClose: () => void;
  categories: IndustryCategory[];
  templates: IndustryTemplate[];
  loading: boolean;
  onApply: (tpl: IndustryTemplate) => void;
}

export function TemplateLibraryModal({
  open,
  onClose,
  categories,
  templates,
  loading,
  onApply,
}: TemplateLibraryModalProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [previewing, setPreviewing] = useState<IndustryTemplate | null>(null);

  if (!open) return null;

  const filtered = templates.filter((tpl) => {
    const matchCat =
      selectedCategory === 'all' ||
      tpl.categoryId === selectedCategory ||
      tpl.category?.slug === selectedCategory;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      tpl.title.toLowerCase().includes(q) ||
      (tpl.description && tpl.description.toLowerCase().includes(q)) ||
      (tpl.category?.name && tpl.category.name.toLowerCase().includes(q));
    return matchCat && matchSearch;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Kho mẫu theo ngành nghề
              <span className="ml-2 text-xs font-semibold text-slate-400">({templates.length})</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {previewing ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setPreviewing(null)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Danh sách mẫu
              </button>
              <button
                type="button"
                onClick={() => {
                  onApply(previewing);
                  setPreviewing(null);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" /> Áp dụng mẫu này
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-2xl p-2 rounded-xl bg-slate-50 border border-slate-200">
                {previewing.icon || '💼'}
              </span>
              <div>
                <h4 className="font-bold text-sm text-slate-900">{previewing.title}</h4>
                {previewing.description && (
                  <p className="text-xs text-slate-500 mt-0.5">{previewing.description}</p>
                )}
              </div>
            </div>

            <pre className="bg-slate-900 text-slate-100 p-5 rounded-xl font-mono text-xs leading-relaxed whitespace-pre-wrap max-h-[420px] overflow-y-auto">
              {previewing.systemPrompt}
            </pre>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Search & Category Tabs */}
            <div className="px-6 py-4 border-b border-slate-100 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm ngành nghề (Spa, nội thất, thời trang, BĐS...)"
                  className="w-full h-9 pl-9 pr-4 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                    selectedCategory === 'all'
                      ? 'bg-primary-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tất cả ({templates.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer flex items-center gap-1 transition ${
                      selectedCategory === cat.id
                        ? 'bg-primary-500 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Cards */}
            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-primary-500" />
                  <span className="text-xs">Đang tải mẫu...</span>
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">Không tìm thấy mẫu phù hợp.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filtered.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="bg-white border border-slate-200 hover:border-primary-400 rounded-xl p-4 flex flex-col justify-between gap-3 transition"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xl">{tpl.icon || '💼'}</span>
                          {tpl.category?.name && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 truncate">
                              {tpl.category.name}
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{tpl.title}</h4>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                          {tpl.description || 'Mẫu hướng dẫn tư vấn & chốt đơn tối ưu.'}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setPreviewing(tpl)}
                          className="py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-400" /> Xem
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onApply(tpl);
                            onClose();
                          }}
                          className="py-1.5 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" /> Dùng
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
