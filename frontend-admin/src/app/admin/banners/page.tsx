'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Edit2,
  Trash2,
  Eye,
  MousePointerClick,
  TrendingUp,
  Clock,
  Calendar,
  Layers,
  Sparkles,
  X,
  Laptop,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import toast from 'react-hot-toast';

interface AdminBanner {
  id: string;
  title: string;
  description?: string;
  imageUrl: string;
  fallbackImageUrl?: string;
  linkUrl?: string;
  position: 'dashboard_top' | 'login' | 'landing' | 'popup';
  targetAudience: string;
  priority: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  displayTimeRange?: string;
  daysOfWeek?: number[];
  impressions: number;
  clicks: number;
  ctr: number;
  createdAt: string;
}

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<AdminBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPosition, setSelectedPosition] = useState<string>('all');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editBanner, setEditBanner] = useState<AdminBanner | null>(null);
  const [previewPlacementBanner, setPreviewPlacementBanner] = useState<AdminBanner | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    imageUrl: '',
    fallbackImageUrl: '',
    linkUrl: '',
    position: 'dashboard_top' as 'dashboard_top' | 'login' | 'landing' | 'popup',
    targetAudience: 'all',
    priority: 0,
    isActive: true,
    startDate: '',
    endDate: '',
    displayTimeRange: '08:00-22:00',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
  });

  const loadBanners = useCallback(async () => {
    try {
      setLoading(true);
      const res = await AdminApiService.request<{ items: AdminBanner[] }>('/admin/banners?limit=50');
      setBanners(res.items || []);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Không thể tải danh sách banner');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBanners();
  }, [loadBanners]);

  const filteredBanners = banners.filter(
    (b) => selectedPosition === 'all' || b.position === selectedPosition,
  );

  const handleOpenCreate = () => {
    setEditBanner(null);
    setFormData({
      title: '',
      description: '',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80',
      fallbackImageUrl: '',
      linkUrl: '',
      position: 'dashboard_top',
      targetAudience: 'all',
      priority: 10,
      isActive: true,
      startDate: '',
      endDate: '',
      displayTimeRange: '08:00-22:00',
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    });
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (b: AdminBanner) => {
    setEditBanner(b);
    setFormData({
      title: b.title,
      description: b.description || '',
      imageUrl: b.imageUrl,
      fallbackImageUrl: b.fallbackImageUrl || '',
      linkUrl: b.linkUrl || '',
      position: b.position,
      targetAudience: b.targetAudience || 'all',
      priority: b.priority,
      isActive: b.isActive,
      startDate: b.startDate ? b.startDate.substring(0, 10) : '',
      endDate: b.endDate ? b.endDate.substring(0, 10) : '',
      displayTimeRange: b.displayTimeRange || '08:00-22:00',
      daysOfWeek: b.daysOfWeek || [0, 1, 2, 3, 4, 5, 6],
    });
    setIsCreateModalOpen(true);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.imageUrl) {
      toast.error('Vui lòng nhập tiêu đề và link ảnh');
      return;
    }

    try {
      if (editBanner) {
        await AdminApiService.request(`/admin/banners/${editBanner.id}`, {
          method: 'PATCH',
          body: JSON.stringify(formData),
        });
        toast.success('Cập nhật banner thành công');
      } else {
        await AdminApiService.request('/admin/banners', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
        toast.success('Tạo banner mới thành công');
      }
      setIsCreateModalOpen(false);
      loadBanners();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi lưu banner');
    }
  };

  const handleDeleteBanner = async (id: string, title: string) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa banner "${title}"?`)) return;
    try {
      await AdminApiService.request(`/admin/banners/${id}`, { method: 'DELETE' });
      toast.success('Đã xóa banner');
      loadBanners();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa banner');
    }
  };

  const getPositionLabel = (pos: string) => {
    switch (pos) {
      case 'dashboard_top':
        return 'Đầu trang Dashboard Client';
      case 'login':
        return 'Trang Đăng Nhập';
      case 'popup':
        return 'Popup Nổi Bật';
      case 'landing':
        return 'Trang Landing Page';
      default:
        return pos;
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
            <ImageIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Quản Lý Banner Quảng Cáo & Marketing
              </h1>
              <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                Live Placement Mockup
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Phát hành banner khuyến mãi, thông báo tính năng mới với xem trước vị trí thực tế trên Client và tùy biến khung giờ hiển thị.
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition shadow-lg shadow-purple-500/25 flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tạo Banner Mới
        </button>
      </div>

      {/* Position Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['all', 'dashboard_top', 'login', 'popup', 'landing'].map((pos) => (
          <button
            key={pos}
            onClick={() => setSelectedPosition(pos)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              selectedPosition === pos
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {pos === 'all' ? 'Tất cả vị trí' : getPositionLabel(pos)}
          </button>
        ))}
      </div>

      {/* Grid of Banners */}
      {loading ? (
        <div className="p-12 text-center text-slate-400">Đang tải danh sách banner...</div>
      ) : filteredBanners.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400">
          Chưa có banner nào. Hãy bấm "Tạo Banner Mới" để phát hành quảng cáo đầu tiên!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBanners.map((b) => (
            <div
              key={b.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col justify-between hover:shadow-md transition group"
            >
              <div>
                {/* Banner Image Preview */}
                <div className="relative h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <img
                    src={b.imageUrl}
                    alt={b.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-black/70 text-white backdrop-blur-md">
                      {getPositionLabel(b.position)}
                    </span>
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                      b.isActive ? 'bg-emerald-600 text-white' : 'bg-slate-600 text-white'
                    }`}>
                      {b.isActive ? 'ĐANG CHẠY' : 'TẠM ẨN'}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white line-clamp-1">{b.title}</h3>
                  {b.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{b.description}</p>
                  )}

                  {/* Performance metrics */}
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-center">
                    <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-[10px] text-slate-400 block">Lượt Xem</span>
                      <strong className="text-xs text-slate-700 dark:text-slate-300">{b.impressions}</strong>
                    </div>
                    <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-[10px] text-slate-400 block">Lượt Click</span>
                      <strong className="text-xs text-purple-600 dark:text-purple-400">{b.clicks}</strong>
                    </div>
                    <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                      <span className="text-[10px] text-slate-400 block">CTR</span>
                      <strong className="text-xs text-emerald-600 dark:text-emerald-400">{b.ctr}%</strong>
                    </div>
                  </div>

                  {/* Schedule details */}
                  <div className="text-[11px] text-slate-500 space-y-1 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Khung giờ: <strong>{b.displayTimeRange || 'Cả ngày (24/7)'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Thời hạn: <strong>{b.startDate?.substring(0, 10) || 'Bắt đầu ngay'} &rarr; {b.endDate?.substring(0, 10) || 'Không giới hạn'}</strong></span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-4 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <button
                  onClick={() => setPreviewPlacementBanner(b)}
                  className="flex-1 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <Laptop className="w-3.5 h-3.5 text-purple-500" />
                  Xem Mockup Vị Trí
                </button>
                <button
                  onClick={() => handleOpenEdit(b)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 hover:bg-white dark:hover:bg-slate-800 transition"
                  title="Chỉnh sửa"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDeleteBanner(b.id, b.title)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition"
                  title="Xóa"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Live Placement Mockup Preview Modal */}
      {previewPlacementBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-600/20 text-purple-400 flex items-center justify-center font-bold">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Mô Phỏng Hiển Thị Thực Tế Trên Client ({getPositionLabel(previewPlacementBanner.position)})
                  </h3>
                  <p className="text-xs text-slate-400">{previewPlacementBanner.title}</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewPlacementBanner(null)}
                className="p-2 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto bg-slate-950 flex flex-col items-center justify-center min-h-[400px]">
              {/* Mockup Container based on Position */}
              {previewPlacementBanner.position === 'dashboard_top' && (
                <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4">
                  {/* Topbar Client */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs text-slate-400">
                    <span className="font-bold text-purple-400">ViChat Omnichannel</span>
                    <div className="flex gap-2">
                      <div className="w-4 h-4 rounded-full bg-slate-700" />
                      <div className="w-4 h-4 rounded-full bg-purple-500" />
                    </div>
                  </div>

                  {/* The Banner Placement */}
                  <div className="relative rounded-xl overflow-hidden border-2 border-purple-500 shadow-lg shadow-purple-500/20 group">
                    <img
                      src={previewPlacementBanner.imageUrl}
                      alt="Banner Mockup"
                      className="w-full h-32 object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                      <div>
                        <h4 className="text-white font-bold text-sm">{previewPlacementBanner.title}</h4>
                        <p className="text-slate-300 text-xs">{previewPlacementBanner.description}</p>
                      </div>
                    </div>
                  </div>

                  {/* Dummy Dashboard content */}
                  <div className="grid grid-cols-3 gap-3 pt-2 opacity-50 pointer-events-none">
                    <div className="h-16 bg-slate-800 rounded-xl" />
                    <div className="h-16 bg-slate-800 rounded-xl" />
                    <div className="h-16 bg-slate-800 rounded-xl" />
                  </div>
                </div>
              )}

              {previewPlacementBanner.position === 'login' && (
                <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
                  <div className="text-center">
                    <h4 className="text-lg font-bold text-white">Đăng Nhập ViChat</h4>
                    <p className="text-xs text-slate-400">Nền tảng quản lý tin nhắn đa kênh</p>
                  </div>

                  <div className="rounded-xl overflow-hidden border-2 border-purple-500 shadow-md">
                    <img
                      src={previewPlacementBanner.imageUrl}
                      alt="Login Banner Mockup"
                      className="w-full h-32 object-cover"
                    />
                  </div>

                  <div className="space-y-2 opacity-50 pointer-events-none">
                    <div className="h-9 bg-slate-800 rounded-lg" />
                    <div className="h-9 bg-slate-800 rounded-lg" />
                    <div className="h-9 bg-purple-600 rounded-lg" />
                  </div>
                </div>
              )}

              {previewPlacementBanner.position === 'popup' && (
                <div className="relative w-full max-w-sm bg-slate-900 border-2 border-purple-500 rounded-2xl overflow-hidden shadow-2xl p-4 text-center space-y-3 animate-in zoom-in-95">
                  <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-800 text-white flex items-center justify-center text-xs">
                    ✕
                  </div>
                  <img
                    src={previewPlacementBanner.imageUrl}
                    alt="Popup Mockup"
                    className="w-full h-36 object-cover rounded-xl"
                  />
                  <h4 className="text-white font-bold text-base">{previewPlacementBanner.title}</h4>
                  <p className="text-slate-400 text-xs">{previewPlacementBanner.description}</p>
                  <button className="w-full py-2 bg-purple-600 text-white font-bold text-xs rounded-xl shadow-md">
                    Xem Ngay &rarr;
                  </button>
                </div>
              )}

              {previewPlacementBanner.position === 'landing' && (
                <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
                  <img
                    src={previewPlacementBanner.imageUrl}
                    alt="Landing Mockup"
                    className="w-full h-48 object-cover"
                  />
                  <div className="p-4 text-center">
                    <h4 className="text-white font-bold text-sm">{previewPlacementBanner.title}</h4>
                    <p className="text-slate-400 text-xs">{previewPlacementBanner.description}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setPreviewPlacementBanner(null)}
                className="px-5 py-2 rounded-xl bg-purple-600 text-white font-semibold text-xs"
              >
                Đóng Xem Thử
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white text-lg">
                {editBanner ? 'Chỉnh Sửa Banner Quảng Cáo' : 'Tạo Banner Quảng Cáo Mới'}
              </h3>
              <button onClick={() => setIsCreateModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tiêu Đề Banner *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ví dụ: Ưu Đãi Mở Rộng 50% Gói Doanh Nghiệp Pro"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Mô Tả / Phụ Đề
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Áp dụng cho tất cả khách hàng nâng cấp trong tháng này"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Link Ảnh Banner (URL) *
                </label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Link Ảnh Mặc Định / Fallback (Hiển thị khi hết hạn hoặc lỗi ảnh)
                </label>
                <input
                  type="url"
                  value={formData.fallbackImageUrl}
                  onChange={(e) => setFormData({ ...formData, fallbackImageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Vị Trí Hiển Thị
                  </label>
                  <select
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="dashboard_top">Đầu trang Dashboard Client</option>
                    <option value="login">Trang Đăng Nhập</option>
                    <option value="popup">Popup Nổi Bật</option>
                    <option value="landing">Landing Page</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Đối Tượng Mục Tiêu
                  </label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="all">Tất cả khách hàng</option>
                    <option value="free_only">Chỉ gói Free</option>
                    <option value="pro_only">Chỉ gói Pro</option>
                    <option value="enterprise_only">Chỉ gói Enterprise</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Khung Giờ Vàng Hiển Thị (Từ - Đến)
                  </label>
                  <input
                    type="text"
                    value={formData.displayTimeRange}
                    onChange={(e) => setFormData({ ...formData, displayTimeRange: e.target.value })}
                    placeholder="08:00-22:00"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Link Đích Khi Click (Tùy chọn)
                  </label>
                  <input
                    type="url"
                    value={formData.linkUrl}
                    onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Ngày Bắt Đầu
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Ngày Kết Thúc
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActiveBanner"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="isActiveBanner" className="text-sm font-medium cursor-pointer">
                  Kích hoạt hiển thị ngay
                </label>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-md"
                >
                  {editBanner ? 'Lưu Thay Đổi' : 'Tạo Banner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
