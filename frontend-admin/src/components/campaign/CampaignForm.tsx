'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Mail,
  Users,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import RichTextEditor from '@/components/editor/RichTextEditor';
import toast from 'react-hot-toast';

interface TenantOption {
  id: string;
  name: string;
  slug: string;
}

interface CampaignFormProps {
  initialId?: string;
}

export default function CampaignForm({ initialId }: CampaignFormProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [availableTenants, setAvailableTenants] = useState<TenantOption[]>([]);
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [showLivePreview, setShowLivePreview] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState<string>('all');
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([]);
  const [tenantSearchInput, setTenantSearchInput] = useState('');
  const [recurrence, setRecurrence] = useState<string>('none');
  const [nextRunAt, setNextRunAt] = useState('');

  // Clean default initial content for Visual Editor
  const defaultSampleContent = `<h2>Xin chào {{userName}},</h2>
<p>Chúng tôi có thông báo quan trọng dành riêng cho doanh nghiệp <strong>{{tenantName}}</strong>.</p>
<blockquote>
  <p><strong>Gói cước hiện tại:</strong> {{packageName}}<br><strong>Thời hạn sử dụng:</strong> {{expiryDate}}</p>
</blockquote>
<p>Hệ thống ViChat vừa cập nhật nhiều kịch bản mẫu AI tư vấn chốt đơn tự động theo ngành nghề và tính năng kết nối đa kênh mạng xã hội.</p>
<p>Hãy truy cập ngay bảng điều khiển ViChat để kích hoạt và trải nghiệm các tính năng mới nhất!</p>
<p>Trân trọng,<br><strong>Đội ngũ ViChat SaaS</strong></p>`;

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await AdminApiService.request<{ items: TenantOption[] }>('/admin/tenants?limit=100');
        setAvailableTenants(res.items || []);
      } catch {
        // ignore
      }
    };
    fetchTenants();

    if (initialId) {
      const loadCampaign = async () => {
        try {
          setLoading(true);
          const camp = await AdminApiService.request<{
            name: string;
            subject: string;
            htmlContent: string;
            targetAudience?: string;
            specificTenantIds?: string[];
            recurrence?: string;
            nextRunAt?: string;
          }>(`/admin/email/campaigns/${initialId}`);

          setName(camp.name || '');
          setSubject(camp.subject || '');
          setContent(camp.htmlContent || '');
          setTargetAudience(camp.targetAudience || 'all');
          setSelectedTenantIds(camp.specificTenantIds || []);
          setRecurrence(camp.recurrence || 'none');

          if (camp.nextRunAt) {
            const date = new Date(camp.nextRunAt);
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            setNextRunAt(`${year}-${month}-${day}T${hours}:${minutes}`);
          }
        } catch (err: unknown) {
          toast.error(err instanceof Error ? err.message : 'Không thể tải chi tiết chiến dịch');
        } finally {
          setLoading(false);
        }
      };
      loadCampaign();
    } else {
      setContent(defaultSampleContent);
      // Next day 09:00 AM default
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      const year = tomorrow.getFullYear();
      const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
      const day = String(tomorrow.getDate()).padStart(2, '0');
      const hours = String(tomorrow.getHours()).padStart(2, '0');
      const minutes = String(tomorrow.getMinutes()).padStart(2, '0');
      setNextRunAt(`${year}-${month}-${day}T${hours}:${minutes}`);
    }
  }, [initialId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim() || !content.trim()) {
      toast.error('Vui lòng điền đầy đủ các thông tin bắt buộc');
      return;
    }

    if (targetAudience === 'custom_tenants' && selectedTenantIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất một Doanh nghiệp mục tiêu');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        subject: subject.trim(),
        htmlContent: content,
        targetAudience,
        specificTenantIds: selectedTenantIds,
        recurrence,
        campaignType: 'scheduled',
        nextRunAt: nextRunAt ? new Date(nextRunAt).toISOString() : new Date().toISOString(),
      };

      if (initialId) {
        await AdminApiService.request(`/admin/email/campaigns/${initialId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast.success('Cập nhật chiến dịch thành công');
      } else {
        await AdminApiService.request('/admin/email/campaigns', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast.success('Tạo chiến dịch email mới thành công');
      }

      router.push('/admin/email-campaigns');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi lưu chiến dịch');
    } finally {
      setSaving(false);
    }
  };

  const filteredTenants = availableTenants.filter((t) => {
    if (selectedTenantIds.includes(t.id)) return false;
    const term = tenantSearchInput.toLowerCase();
    return t.name.toLowerCase().includes(term) || t.slug.toLowerCase().includes(term);
  });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
        <span className="text-slate-400 text-sm">Đang tải dữ liệu chiến dịch...</span>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto min-h-screen space-y-6 animate-in fade-in-50 duration-300">
      {/* Header section with actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <Link
            href="/admin/email-campaigns"
            className="text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 transition flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại danh sách
          </Link>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {initialId ? 'Chỉnh Sửa Chiến Dịch' : 'Tạo Chiến Dịch Mới'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Thiết lập cấu hình nội dung, nhóm khách hàng mục tiêu và lịch gửi email tự động.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/email-campaigns"
            className="px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm"
          >
            Hủy
          </Link>
          <button
            type="submit"
            form="campaign-form"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-xl transition shadow-lg shadow-purple-500/25 flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang lưu...
              </>
            ) : (
              'Lưu Chiến Dịch'
            )}
          </button>
        </div>
      </div>

      <form id="campaign-form" onSubmit={handleSave}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left Column: Details & WYSIWYG Content Editor (2/3) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Card 1: Thông Tin Cơ Bản */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Thông Tin Cơ Bản
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Tên chiến dịch <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập tên chiến dịch (Ví dụ: Email chào mừng plan Free)"
                  required
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:outline-none text-sm transition-all"
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Tên hiển thị nội bộ để bạn dễ dàng quản lý và theo dõi các chiến dịch.
                </p>
              </div>
            </div>

            {/* Card 2: WYSIWYG Editor */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-6">
              <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Nội Dung Thư
              </h2>

              {/* Tiêu đề Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Tiêu đề email <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ví dụ: Quà tặng đặc biệt dành cho {{userName}}! 🎉"
                  required
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-purple-500 focus:outline-none text-sm transition-all"
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Tiêu đề xuất hiện trong hộp thư đến của khách hàng. Bạn có thể sử dụng các biến như{' '}
                  <code className="text-purple-600 bg-purple-50 dark:bg-purple-950/60 px-1 py-0.5 rounded font-mono text-xs">
                    {'{{userName}}'}
                  </code>.
                </p>
              </div>

              {/* Real WYSIWYG Rich Text Editor */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Nội dung email (Visual WYSIWYG / HTML Code) <span className="text-red-500">*</span>
                </label>

                <RichTextEditor
                  value={content}
                  onChange={setContent}
                  isHtmlMode={isHtmlMode}
                  onToggleHtmlMode={setIsHtmlMode}
                  variables={['{{userName}}', '{{tenantName}}', '{{packageName}}', '{{expiryDate}}']}
                />

                {/* Optional HTML Live Preview Accordion */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowLivePreview(!showLivePreview)}
                    className="text-xs font-semibold text-purple-600 hover:text-purple-700 dark:text-purple-400 flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {showLivePreview ? 'Ẩn bản xem trước Email' : 'Xem trước bản render Email thực tế'}
                  </button>

                  {showLivePreview && (
                    <div className="mt-3 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 animate-in fade-in-50">
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm max-w-xl mx-auto">
                        <div
                          className="prose dark:prose-invert max-w-none text-sm leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: content }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Audience & Scheduling (1/3) */}
          <div className="space-y-6">
            {/* Card 1: Đối Tượng Nhận Tin */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-base border-b border-slate-100 dark:border-slate-800 pb-3">
                <Users className="w-5 h-5" />
                Đối Tượng Nhận Tin
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Nhóm đối tượng
                </label>
                <select
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                >
                  <option value="all">Tất cả khách hàng</option>
                  <option value="new_users">Người mới tải app (&le; 7 ngày)</option>
                  <option value="long_time_free">Khách dùng lâu vẫn gói Free (&gt; 7 ngày)</option>
                  <option value="pro_users">Khách hàng gói Pro</option>
                  <option value="enterprise_users">Khách hàng gói Enterprise</option>
                  <option value="near_expiration">Gói sắp hết hạn (trong 7 ngày)</option>
                  <option value="custom_tenants">Danh sách doanh nghiệp cụ thể</option>
                </select>
              </div>

              {/* Custom Tenants picker */}
              {targetAudience === 'custom_tenants' && (
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Chọn Doanh Nghiệp ({selectedTenantIds.length} đã chọn)
                  </label>
                  <input
                    type="text"
                    value={tenantSearchInput}
                    onChange={(e) => setTenantSearchInput(e.target.value)}
                    placeholder="Tìm theo tên shop..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="max-h-36 overflow-y-auto space-y-1 p-1">
                    {filteredTenants.slice(0, 8).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTenantIds([...selectedTenantIds, t.id])}
                        className="w-full text-left p-2 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-950/40 text-xs flex justify-between items-center"
                      >
                        <span>{t.name}</span>
                        <span className="text-[10px] text-purple-600 font-mono">+ Chọn</span>
                      </button>
                    ))}
                  </div>

                  {selectedTenantIds.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {selectedTenantIds.map((id) => {
                        const t = availableTenants.find((item) => item.id === id);
                        return (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1 bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[11px] px-2 py-0.5 rounded-full"
                          >
                            {t?.name || id}
                            <button
                              type="button"
                              onClick={() => setSelectedTenantIds(selectedTenantIds.filter((item) => item !== id))}
                              className="hover:text-red-500 font-bold"
                            >
                              &times;
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Card 2: Lịch Gửi Email */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-5">
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-bold text-base border-b border-slate-100 dark:border-slate-800 pb-3">
                <Calendar className="w-5 h-5" />
                Lịch Gửi Email
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Vòng lặp gửi
                </label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                >
                  <option value="none">Không lặp (Gửi 1 lần)</option>
                  <option value="daily">Hàng ngày (Daily)</option>
                  <option value="weekly">Hàng tuần (Weekly)</option>
                  <option value="monthly">Hàng tháng (Monthly)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                  Lần gửi tiếp theo <span className="text-red-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={nextRunAt}
                  onChange={(e) => setNextRunAt(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Thời gian chạy lần đầu (theo múi giờ địa phương của bạn).
                </p>
              </div>

              <div className="pt-2 space-y-2.5">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-bold transition shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Lưu Chiến Dịch'}
                </button>
                <Link
                  href="/admin/email-campaigns"
                  className="w-full block text-center py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition"
                >
                  Hủy và Quay lại
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
