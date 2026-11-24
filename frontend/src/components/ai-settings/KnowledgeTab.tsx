'use client';

import React, { useState } from 'react';
import {
  ShoppingBag,
  BookOpen,
  UploadCloud,
  FileCheck,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  FileText,
  Layers,
  X,
  Check,
  Sparkles,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import type {
  KnowledgeDocumentItem,
  KnowledgeDocumentDetails,
  VectorSearchResultItem,
} from '@/services/ai.service';
import { HelpTip } from './types';

interface KnowledgeTabProps {
  // Product Grounding
  productSearchEnabled: boolean;
  setProductSearchEnabled: (v: boolean) => void;
  prioritizeFeatured: boolean;
  setPrioritizeFeatured: (v: boolean) => void;
  maxProductResults: number;
  setMaxProductResults: (v: number) => void;
  categories: string[];
  allowedCategories: string[];
  setAllowedCategories: (cats: string[]) => void;

  // Knowledge Docs & Vector
  knowledgeDocs: KnowledgeDocumentItem[];
  knowledgeLoading: boolean;
  vectorStats: {
    totalDocuments: number;
    totalChunks: number;
    embeddedProductsCount: number;
    totalProductsCount: number;
  };
  isSyncingProducts: boolean;
  onSyncVectorProducts: () => void;
  onRefreshKnowledge: () => void;

  // Upload
  uploadFile: File | null;
  setUploadFile: (f: File | null) => void;
  uploadTitle: string;
  setUploadTitle: (v: string) => void;
  uploading: boolean;
  onFileUpload: () => void;

  // Manual text modal
  isTextModalOpen: boolean;
  setIsTextModalOpen: (v: boolean) => void;
  textDocTitle: string;
  setTextDocTitle: (v: string) => void;
  textDocContent: string;
  setTextDocContent: (v: string) => void;
  textDocSourceType: string;
  setTextDocSourceType: (v: string) => void;
  savingTextDoc: boolean;
  onCreateTextDoc: () => void;

  // Document actions
  onToggleDocActive: (id: string, current: boolean) => void;
  onViewChunks: (id: string) => void;
  onReindexDoc: (id: string, title: string) => void;
  onDeleteDoc: (id: string, title: string) => void;

  // Chunks modal
  isChunkModalOpen: boolean;
  setIsChunkModalOpen: (v: boolean) => void;
  selectedDocDetails: KnowledgeDocumentDetails | null;
  setSelectedDocDetails: (d: KnowledgeDocumentDetails | null) => void;
  loadingDocDetails: boolean;

  // Search tester
  testSearchQuery: string;
  setTestSearchQuery: (v: string) => void;
  testSearchLoading: boolean;
  testSearchResults: VectorSearchResultItem[];
  onTestSemanticSearch: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  all: 'Tất cả',
  file: 'Tập tin',
  custom: 'Nhập tay',
  policy: 'Chính sách',
  faq: 'FAQ',
  product: 'Sản phẩm',
};

export function KnowledgeTab({
  productSearchEnabled,
  setProductSearchEnabled,
  prioritizeFeatured,
  setPrioritizeFeatured,
  maxProductResults,
  setMaxProductResults,
  categories,
  allowedCategories,
  setAllowedCategories,
  knowledgeDocs,
  knowledgeLoading,
  vectorStats,
  isSyncingProducts,
  onSyncVectorProducts,
  onRefreshKnowledge,
  uploadFile,
  setUploadFile,
  uploadTitle,
  setUploadTitle,
  uploading,
  onFileUpload,
  isTextModalOpen,
  setIsTextModalOpen,
  textDocTitle,
  setTextDocTitle,
  textDocContent,
  setTextDocContent,
  textDocSourceType,
  setTextDocSourceType,
  savingTextDoc,
  onCreateTextDoc,
  onToggleDocActive,
  onViewChunks,
  onReindexDoc,
  onDeleteDoc,
  isChunkModalOpen,
  setIsChunkModalOpen,
  selectedDocDetails,
  setSelectedDocDetails,
  loadingDocDetails,
  testSearchQuery,
  setTestSearchQuery,
  testSearchLoading,
  testSearchResults,
  onTestSemanticSearch,
}: KnowledgeTabProps) {
  const [filter, setFilter] = useState<'all' | 'file' | 'custom' | 'policy' | 'faq' | 'product'>('all');
  const [search, setSearch] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [showSearchTester, setShowSearchTester] = useState(false);

  const filteredDocs = knowledgeDocs.filter((d) => {
    if (filter !== 'all' && d.sourceType !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return d.title.toLowerCase().includes(q) || d.sourceType.toLowerCase().includes(q);
    }
    return true;
  });

  const handlePickedFile = (file: File) => {
    setUploadFile(file);
    if (!uploadTitle) setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-150">
      {/* 1. Tra cứu Sản phẩm tự động */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Tra cứu sản phẩm tự động</h3>
              <HelpTip text="AI tự tra kho hàng khi khách hỏi giá hoặc mẫu mã, rồi trả kèm thẻ sản phẩm chính xác." />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={isSyncingProducts}
              onClick={onSyncVectorProducts}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5 transition disabled:opacity-50"
              title="Đồng bộ toàn bộ sản phẩm vào bộ nhớ tìm kiếm AI"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-primary-500 ${isSyncingProducts ? 'animate-spin' : ''}`} />
              <span>
                Đồng bộ SP ({vectorStats.embeddedProductsCount}/{vectorStats.totalProductsCount})
              </span>
            </button>
            <Switch checked={productSearchEnabled} onCheckedChange={setProductSearchEnabled} />
          </div>
        </div>

        {productSearchEnabled && (
          <div className="pt-3 border-t border-slate-100 space-y-3.5">
            <div className="flex items-center gap-6 flex-wrap">
              <div className="flex items-center gap-2.5">
                <label className="text-xs font-semibold text-slate-700">Gợi ý tối đa</label>
                <select
                  value={maxProductResults}
                  onChange={(e) => setMaxProductResults(Number(e.target.value))}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 outline-none focus:border-primary-500"
                >
                  {[1, 2, 3, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} sản phẩm{n === 3 ? ' (Khuyên dùng)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-slate-700">Ưu tiên sản phẩm nổi bật</span>
                <Switch checked={prioritizeFeatured} onCheckedChange={setPrioritizeFeatured} />
              </div>
            </div>

            {categories.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-500 mr-1">Danh mục:</span>
                <button
                  type="button"
                  onClick={() => setAllowedCategories([])}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border transition ${
                    allowedCategories.length === 0
                      ? 'bg-primary-500 text-white border-primary-500'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Tất cả
                </button>
                {categories.map((cat) => {
                  const selected = allowedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setAllowedCategories(
                          selected ? allowedCategories.filter((c) => c !== cat) : [...allowedCategories, cat],
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border transition flex items-center gap-1 ${
                        selected
                          ? 'bg-primary-500 text-white border-primary-500'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Kho Tài liệu Tri thức */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {/* Top Bar */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Tài liệu tri thức</h3>
            <HelpTip text="Tải PDF, DOCX, TXT, MD, CSV hoặc nhập tay chính sách/FAQ để AI tự tìm câu trả lời chính xác." />
            <span className="text-xs text-slate-400 font-medium">
              · {vectorStats.totalDocuments} tài liệu · {vectorStats.totalChunks} đoạn
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowSearchTester(!showSearchTester)}
              className={`h-9 px-3 rounded-xl border text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition ${
                showSearchTester
                  ? 'border-primary-300 bg-primary-50 text-primary-700'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Thử tìm kiếm
            </button>

            <button
              type="button"
              onClick={() => {
                setTextDocTitle('');
                setTextDocContent('');
                setTextDocSourceType('policy');
                setIsTextModalOpen(true);
              }}
              className="h-9 px-3.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Nhập văn bản
            </button>

            <button
              type="button"
              onClick={onRefreshKnowledge}
              disabled={knowledgeLoading}
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 cursor-pointer flex items-center justify-center transition"
              title="Làm mới"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${knowledgeLoading ? 'animate-spin text-primary-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Compact Drag-and-Drop Upload Strip */}
        <div className="px-5 pt-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              if (e.dataTransfer.files?.[0]) handlePickedFile(e.dataTransfer.files[0]);
            }}
            onClick={() => {
              if (!uploadFile) document.getElementById('knowledge-file-input')?.click();
            }}
            className={`border border-dashed rounded-xl px-4 py-3 transition ${
              isDragOver
                ? 'border-primary-500 bg-primary-50/50'
                : uploadFile
                ? 'border-emerald-300 bg-emerald-50/40'
                : 'border-slate-200 hover:border-primary-400 bg-slate-50/40 cursor-pointer'
            }`}
          >
            <input
              id="knowledge-file-input"
              type="file"
              accept=".pdf,.docx,.doc,.txt,.md,.markdown,.csv,.json"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handlePickedFile(e.target.files[0]);
              }}
            />

            {uploadFile ? (
              <div className="flex items-center gap-3 flex-wrap">
                <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="Tiêu đề tài liệu"
                  className="flex-1 min-w-[180px] h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-primary-500"
                />
                <span className="text-xs text-slate-500">{(uploadFile.size / 1024).toFixed(1)} KB</span>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={onFileUpload}
                  className="h-8 px-3.5 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {uploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
                  {uploading ? 'Đang xử lý...' : 'Tải lên'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUploadFile(null);
                    setUploadTitle('');
                  }}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 flex-wrap text-xs">
                <div className="flex items-center gap-2.5 text-slate-600">
                  <UploadCloud className="w-4 h-4 text-primary-500 shrink-0" />
                  <span>
                    Kéo thả file vào đây hoặc <strong className="text-primary-600">chọn từ máy tính</strong>
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">PDF, DOCX, TXT, MD, CSV · tối đa 15MB</span>
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Semantic Search Tester */}
        {showSearchTester && (
          <div className="mx-5 mt-4 p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-3 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={testSearchQuery}
                onChange={(e) => setTestSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onTestSemanticSearch()}
                placeholder="Gõ thử câu hỏi của khách (vd: chính sách bảo hành, đổi trả...)"
                className="flex-1 h-9 px-3.5 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:border-primary-500"
              />
              <button
                type="button"
                disabled={testSearchLoading}
                onClick={onTestSemanticSearch}
                className="h-9 px-4 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {testSearchLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                Tìm
              </button>
            </div>

            {testSearchResults.length > 0 && (
              <div className="space-y-2 max-h-[240px] overflow-y-auto">
                {testSearchResults.map((res, idx) => {
                  const pct = Math.round(res.similarity * 1000) / 10;
                  return (
                    <div key={res.chunkId || idx} className="p-3 rounded-xl bg-white border border-slate-200 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-800 truncate">{res.title || 'Tài liệu'}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                            pct >= 75
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : pct >= 55
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {pct}% khớp
                        </span>
                      </div>
                      <p className="text-slate-600 line-clamp-2 leading-relaxed">{res.content}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Filter & Search Toolbar */}
        <div className="px-5 py-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['all', 'file', 'custom', 'policy', 'faq', 'product'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  filter === key
                    ? 'bg-primary-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {SOURCE_LABELS[key]}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tài liệu..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-primary-500"
            />
          </div>
        </div>

        {/* Documents Table */}
        <div className="overflow-x-auto border-t border-slate-100">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold">
                <th className="py-2.5 px-5">Tài liệu</th>
                <th className="py-2.5 px-3">Loại</th>
                <th className="py-2.5 px-3 text-center">Số đoạn</th>
                <th className="py-2.5 px-3">Cập nhật</th>
                <th className="py-2.5 px-3 text-center">Bật</th>
                <th className="py-2.5 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400 text-xs">
                    Chưa có tài liệu nào. Kéo thả file hoặc bấm &quot;Nhập văn bản&quot; để bắt đầu.
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2.5 max-w-[480px]">
                        <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate" title={doc.title}>
                            {doc.title}
                          </div>
                          {doc.metadata?.fileSizeBytes && (
                            <span className="text-[11px] text-slate-400">
                              {((doc.metadata.fileSizeBytes as number) / 1024).toFixed(1)} KB
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        {SOURCE_LABELS[doc.sourceType] || doc.sourceType}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-semibold text-slate-700">
                      {doc.chunkCount}
                    </td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">
                      {new Date(doc.updatedAt || doc.createdAt).toLocaleDateString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="inline-flex justify-center">
                        <Switch
                          checked={doc.isActive}
                          onCheckedChange={() => onToggleDocActive(doc.id, doc.isActive)}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewChunks(doc.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-primary-50 cursor-pointer transition"
                          title="Xem nội dung đã tách"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onReindexDoc(doc.id, doc.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer transition"
                          title="Cập nhật lại dữ liệu tìm kiếm"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteDoc(doc.id, doc.title)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition"
                          title="Xóa tài liệu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal: Thêm văn bản nhập tay */}
      {isTextModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsTextModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Thêm văn bản tri thức</h3>
              <button
                type="button"
                onClick={() => setIsTextModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={textDocTitle}
                    onChange={(e) => setTextDocTitle(e.target.value)}
                    placeholder="Ví dụ: Chính sách bảo hành & đổi trả"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">Phân loại</label>
                  <select
                    value={textDocSourceType}
                    onChange={(e) => setTextDocSourceType(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none focus:border-primary-500"
                  >
                    <option value="policy">Chính sách</option>
                    <option value="faq">FAQ</option>
                    <option value="company_info">Thông tin shop</option>
                    <option value="custom">Khác</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Nội dung <span className="text-red-500">*</span>
                  </label>
                  <span className="text-xs text-slate-400 font-mono">{textDocContent.length} ký tự</span>
                </div>
                <textarea
                  rows={12}
                  value={textDocContent}
                  onChange={(e) => setTextDocContent(e.target.value)}
                  placeholder="Nhập quy định, bảng giá, câu hỏi thường gặp..."
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-xs leading-relaxed outline-none focus:border-primary-500"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsTextModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={savingTextDoc}
                onClick={onCreateTextDoc}
                className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {savingTextDoc ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {savingTextDoc ? 'Đang lưu...' : 'Lưu tài liệu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Xem nội dung các đoạn đã tách */}
      {isChunkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => {
            setIsChunkModalOpen(false);
            setSelectedDocDetails(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <Layers className="w-4 h-4 text-primary-500 shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {selectedDocDetails?.title || 'Chi tiết nội dung'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsChunkModalOpen(false);
                  setSelectedDocDetails(null);
                }}
                className="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3 overflow-y-auto flex-1">
              {loadingDocDetails ? (
                <div className="py-12 text-center text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-primary-500 mb-2" />
                  <span className="text-xs">Đang tải...</span>
                </div>
              ) : selectedDocDetails?.chunks?.length ? (
                selectedDocDetails.chunks.map((chunk, idx) => (
                  <div key={chunk.id || idx} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold text-primary-700">Đoạn #{chunk.chunkIndex + 1}</span>
                      <span className="font-mono">{chunk.content.length} ký tự</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{chunk.content}</p>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center text-xs text-slate-400">Chưa có nội dung nào.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
