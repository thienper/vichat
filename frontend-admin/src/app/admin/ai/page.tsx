'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  FolderPlus,
  X,
  Heart,
  Shirt,
  Smartphone,
  Building,
  Home,
  ShieldCheck,
  Footprints,
  ShoppingBag,
  Gem,
  Camera,
  Laptop,
  Activity,
  Bot,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import toast from 'react-hot-toast';

interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  sortOrder: number;
  isActive: boolean;
  _count?: { templates: number };
}

/** Template dạng rút gọn ở list endpoint (đã cắt cột nặng). */
interface TemplateListItem {
  id: string;
  categoryId: string;
  category?: Category;
  title: string;
  icon?: string;
  description: string;
  suggestedTone: string;
  sortOrder: number;
  isActive: boolean;
}

/** Template đầy đủ từ detail endpoint (có systemPrompt, sampleFAQs, sampleDialogues). */
interface TemplateDetail extends TemplateListItem {
  systemPrompt: string;
  sampleFAQs?: Array<{ question: string; answer: string }>;
  sampleDialogues?: Array<{ user: string; assistant: string }>;
}

const ICON_MAP: Record<string, typeof Sparkles> = {
  Sparkles,
  Heart,
  Shirt,
  Smartphone,
  Building,
  Home,
  ShieldCheck,
  Footprints,
  ShoppingBag,
  Gem,
  Camera,
  Laptop,
  Activity,
  Bot,
};

export default function AdminAiIndustryTemplatesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  // Tải danh mục một lần khi mount — dữ liệu tham chiếu, gần như không đổi.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await AdminApiService.request<Category[]>('/admin/ai-templates/categories');
        if (!cancelled) setCategories(res || []);
      } catch (err: unknown) {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : 'Không thể tải danh mục kịch bản AI');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const {
    items: templates,
    loading,
    page,
    totalPages,
    total,
    setPage,
    search: searchQuery,
    setSearch: setSearchQuery,
    refresh: refreshTemplates,
  } = usePaginatedList<TemplateListItem>('/admin/ai-templates/templates', {
    pageSize: 12,
    params: { categoryId: selectedCategoryId !== 'all' ? selectedCategoryId : undefined },
    errorMessage: 'Không thể tải kho mẫu kịch bản AI',
  });

  // Modals — preview/edit cần dữ liệu đầy đủ (có systemPrompt) nên fetch detail.
  const [previewTemplate, setPreviewTemplate] = useState<TemplateDetail | null>(null);
  const [editTemplate, setEditTemplate] = useState<TemplateDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [isCreatingTemplate, setIsCreatingTemplate] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  // Form State for Template Create/Edit
  const [formData, setFormData] = useState({
    categoryId: '',
    title: '',
    icon: 'Sparkles',
    description: '',
    systemPrompt: '',
    suggestedTone: 'professional',
    sortOrder: 0,
    isActive: true,
  });

  // Category form
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    icon: 'Layers',
  });

  /**
   * Lấy đầy đủ template (kèm systemPrompt) từ detail endpoint.
   * List endpoint đã cắt cột nặng để khỏi over-fetch, nên preview/edit phải fetch thêm.
   */
  const fetchTemplateDetail = useCallback(async (id: string) => {
    setDetailLoading(true);
    try {
      const detail = await AdminApiService.request<TemplateDetail>(
        `/admin/ai-templates/templates/${id}`,
      );
      return detail;
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải chi tiết mẫu');
      return null;
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleOpenCreateTemplate = () => {
    setEditTemplate(null);
    setFormData({
      categoryId: categories[0]?.id || '',
      title: '',
      icon: 'Sparkles',
      description: '',
      systemPrompt: '',
      suggestedTone: 'professional',
      sortOrder: 0,
      isActive: true,
    });
    setIsCreatingTemplate(true);
  };

  const handleOpenEditTemplate = async (tpl: TemplateListItem) => {
    const detail = await fetchTemplateDetail(tpl.id);
    if (!detail) return;
    setEditTemplate(detail);
    setFormData({
      categoryId: detail.categoryId,
      title: detail.title,
      icon: detail.icon || 'Sparkles',
      description: detail.description,
      systemPrompt: detail.systemPrompt,
      suggestedTone: detail.suggestedTone || 'professional',
      sortOrder: detail.sortOrder || 0,
      isActive: detail.isActive,
    });
    setIsCreatingTemplate(true);
  };

  const handleOpenPreviewTemplate = async (tpl: TemplateListItem) => {
    const detail = await fetchTemplateDetail(tpl.id);
    if (detail) setPreviewTemplate(detail);
  };

  const reloadCategories = useCallback(async () => {
    try {
      const res = await AdminApiService.request<Category[]>('/admin/ai-templates/categories');
      setCategories(res || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải danh mục');
    }
  }, []);

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.categoryId || !formData.description || !formData.systemPrompt) {
      toast.error('Vui lòng điền đầy đủ các trường bắt buộc');
      return;
    }

    try {
      if (editTemplate) {
        await AdminApiService.request(`/admin/ai-templates/templates/${editTemplate.id}`, {
          method: 'PATCH',
          body: JSON.stringify(formData),
        });
        toast.success('Cập nhật mẫu kịch bản thành công');
      } else {
        await AdminApiService.request('/admin/ai-templates/templates', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        toast.success('Tạo mẫu kịch bản mới thành công');
      }
      setIsCreatingTemplate(false);
      setEditTemplate(null);
      refreshTemplates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi lưu kịch bản');
    }
  };

  const handleDeleteTemplate = async (id: string, title: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa mẫu kịch bản "${title}"?`)) return;
    try {
      await AdminApiService.request(`/admin/ai-templates/templates/${id}`, { method: 'DELETE' });
      toast.success('Đã xóa mẫu kịch bản');
      refreshTemplates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa kịch bản');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    const slug = categoryForm.slug || categoryForm.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    try {
      await AdminApiService.request('/admin/ai-templates/categories', {
        method: 'POST',
        body: JSON.stringify({ ...categoryForm, slug }),
      });
      toast.success('Thêm danh mục ngành nghề thành công');
      setCategoryForm({ name: '', slug: '', icon: 'Layers' });
      reloadCategories();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi thêm danh mục');
    }
  };

  const handleDeleteCategory = async (id: string, name: string) => {
    if (!window.confirm(`Xóa danh mục "${name}" sẽ xóa tất cả mẫu kịch bản thuộc danh mục này?`)) return;
    try {
      await AdminApiService.request(`/admin/ai-templates/categories/${id}`, { method: 'DELETE' });
      toast.success('Đã xóa danh mục');
      reloadCategories();
      refreshTemplates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa danh mục');
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Kho Mẫu Ngữ Cảnh Chuẩn Theo Ngành Nghề
              </h1>
              <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                {total} mẫu có sẵn
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Quản lý kịch bản AI đóng vai được viết chuẩn chỉ, tối ưu sẵn quy trình tư vấn và chốt đơn cho từng lĩnh vực kinh doanh trên app Client.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition flex items-center gap-2"
          >
            <FolderPlus className="w-4 h-4 text-slate-500" />
            Danh Mục Ngành Nghề ({categories.length})
          </button>
          <button
            onClick={handleOpenCreateTemplate}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition shadow-lg shadow-purple-500/25 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Thêm Mẫu Mới
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Tìm kiếm ngành nghề (Spa, cơ khí, mỹ phẩm, thời trang, bất động sản, nội thất, camera...)"
          className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm shadow-sm"
        />
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        <button
          onClick={() => setSelectedCategoryId('all')}
          className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
            selectedCategoryId === 'all'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Tất cả ngành nghề ({total})
        </button>
        {categories.map((cat) => {
          const CatIcon = ICON_MAP[cat.icon || 'Sparkles'] || Sparkles;
          // Đếm theo trang hiện tại — để hiển thị đúng tổng toàn hệ thống
          // cần endpoint /admin/ai-templates/categories trả về _count.templates
          // (đã có sẵn), nên có thể dùng cat._count?.templates.
          const count = cat._count?.templates ?? 0;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategoryId(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                selectedCategoryId === cat.id
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-500/20'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <CatIcon className="w-3.5 h-3.5" />
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Grid of Templates */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">Đang tải kho mẫu kịch bản AI...</div>
      ) : templates.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400">
          Không tìm thấy mẫu kịch bản phù hợp.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((tpl) => {
            const TemplateIcon = ICON_MAP[tpl.icon || 'Sparkles'] || Sparkles;
            return (
              <div
                key={tpl.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between hover:shadow-md hover:border-purple-500/40 transition group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition">
                      <TemplateIcon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {tpl.category?.name || 'Ngành nghề'}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition mb-2 line-clamp-1">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed mb-6">
                    {tpl.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleOpenPreviewTemplate(tpl)}
                    disabled={detailLoading}
                    className="flex-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    Xem thử Prompt
                  </button>

                  <button
                    onClick={() => handleOpenEditTemplate(tpl)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
                    title="Chỉnh sửa kịch bản"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteTemplate(tpl.id, tpl.title)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                    title="Xóa kịch bản"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        onChange={setPage}
        label="mẫu kịch bản"
      />

      {/* Preview Prompt Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-lg">{previewTemplate.title}</h3>
                  <p className="text-xs text-slate-500">Ngành nghề: {previewTemplate.category?.name}</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewTemplate(null)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  Mô Tả Tóm Tắt
                </label>
                <p className="text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                  {previewTemplate.description}
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                  System Prompt Kịch Bản Đóng Vai
                </label>
                <pre className="text-xs text-slate-800 dark:text-slate-200 bg-slate-900 text-slate-100 p-4 rounded-xl font-mono whitespace-pre-wrap leading-relaxed max-h-[250px] overflow-y-auto">
                  {previewTemplate.systemPrompt}
                </pre>
              </div>

              <div className="flex items-center gap-4 text-xs text-slate-500">
                <span>Tone giọng đề xuất: <strong className="text-purple-600">{previewTemplate.suggestedTone}</strong></span>
                <span>Trạng thái: <strong className="text-emerald-600">{previewTemplate.isActive ? 'Đang kích hoạt' : 'Tạm ẩn'}</strong></span>
              </div>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setPreviewTemplate(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Template Modal */}
      {isCreatingTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                {editTemplate ? 'Chỉnh Sửa Mẫu Kịch Bản AI' : 'Thêm Mẫu Kịch Bản AI Mới'}
              </h3>
              <button
                onClick={() => setIsCreatingTemplate(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Danh Mục Ngành Nghề *
                  </label>
                  <select
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Icon Đại Diện
                  </label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  >
                    {Object.keys(ICON_MAP).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tên Mẫu Kịch Bản *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ví dụ: Spa, Massage & Thẩm mỹ viện"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Mô Tả Tóm Tắt *
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Tối ưu tư vấn liệu trình chăm sóc da, massage trị liệu..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  System Prompt Kịch Bản Đóng Vai Chuẩn *
                </label>
                <textarea
                  rows={5}
                  value={formData.systemPrompt}
                  onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
                  placeholder="Bạn là chuyên viên tư vấn làm đẹp tại Spa... Hãy hỏi kỹ tình trạng của khách..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 font-mono"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tone Giọng Đề Xuất
                  </label>
                  <select
                    value={formData.suggestedTone}
                    onChange={(e) => setFormData({ ...formData, suggestedTone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="professional">Chuyên nghiệp & Lịch sự</option>
                    <option value="enthusiastic">Nhiệt tình & Năng động</option>
                    <option value="friendly">Thân thiện & Gần gũỗi</option>
                    <option value="empathetic">Thấu hiểu & Ân cần</option>
                  </select>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                    />
                    Hiển thị trên Client cho người dùng chọn
                  </label>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreatingTemplate(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold shadow-md"
                >
                  {editTemplate ? 'Lưu Thay Đổi' : 'Tạo Mẫu Kịch Bản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Categories Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">Quản Lý Danh Mục Ngành Nghề</h3>
              <button
                onClick={() => setIsCategoryModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Add form */}
              <form onSubmit={handleSaveCategory} className="p-4 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-purple-900 dark:text-purple-300 uppercase">Thêm Danh Mục Mới</h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Tên danh mục (ví dụ: Nông sản)"
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                    required
                  />
                  <select
                    value={categoryForm.icon}
                    onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                    className="px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {Object.keys(ICON_MAP).map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold"
                >
                  Thêm Danh Mục
                </button>
              </form>

              {/* List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-500 uppercase">Danh Sách Hiện Có ({categories.length})</h4>
                {categories.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">{c.name}</span>
                      <span className="text-xs text-slate-400">({c._count?.templates || 0} mẫu)</span>
                    </div>
                    <button
                      onClick={() => handleDeleteCategory(c.id, c.name)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                      title="Xóa danh mục"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
