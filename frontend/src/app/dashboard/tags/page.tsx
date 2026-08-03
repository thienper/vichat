'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { TagService, TagItem, IndustryTagTemplate } from '@/services/tag.service';
import {
  Tag, MessageSquare, Plus, Edit3, Trash2, ChevronDown, ChevronUp,
  X, Check, Search, Filter, Sparkles, Users, Globe, Eye, ArrowRight,
} from 'lucide-react';

const accountsList = [
  { id: 'acc-1', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-2', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

const colorSwatches = [
  '#0d6efd', '#198754', '#ffc107', '#dc3545', '#6f42c1',
  '#0dcaf0', '#d63384', '#20c997', '#6c757d', '#fd7e14',
];

export default function TagsPage() {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  // Form States — Create / Edit Tag
  const [editingTag, setEditingTag] = useState<TagItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState('#0d6efd');
  const [formAccounts, setFormAccounts] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Modal State — Gán nhãn từ chat
  const [isAutoTagModalOpen, setIsAutoTagModalOpen] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedAccountFilter, setSelectedAccountFilter] = useState('all');
  const [selectedTargetTagId, setSelectedTargetTagId] = useState<string>('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string; name: string; phone: string }>>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const industryTemplates = TagService.getIndustryTemplates();

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await TagService.getTags();
        setTags(data);
        if (data.length > 0) setSelectedTargetTagId(data[0].id);
      } catch (err) {
        console.error('Failed to load tags', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleOpenEdit = (t: TagItem) => {
    setEditingTag(t);
    setFormName(t.name);
    setFormColor(t.color);
    setFormAccounts(t.allowedAccounts || []);
  };

  const handleResetForm = () => {
    setEditingTag(null);
    setFormName('');
    setFormColor('#0d6efd');
    setFormAccounts([]);
  };

  const handleSaveTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    setSubmitting(true);
    try {
      if (editingTag) {
        setTags(
          tags.map((t) =>
            t.id === editingTag.id
              ? {
                  ...t,
                  name: formName,
                  color: formColor,
                  allowedAccounts: formAccounts,
                  scope: formAccounts.length > 0 ? 'specific' : 'all',
                }
              : t,
          ),
        );
      } else {
        const created = await TagService.createTag({
          name: formName,
          color: formColor,
          allowedAccounts: formAccounts,
        });
        setTags([...tags, created]);
      }
      handleResetForm();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTag = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá nhãn này?')) {
      setTags(tags.filter((t) => t.id !== id));
    }
  };

  const handleAddTemplateTag = async (tpl: IndustryTagTemplate) => {
    const created = await TagService.createTag({
      name: tpl.name,
      color: tpl.color,
    });
    setTags([...tags, created]);
  };

  const handlePerformKeywordSearch = () => {
    if (!searchKeyword.trim()) return;
    setHasSearched(true);
    setSearchResults([
      { id: 'c-1', name: 'Nguyễn Văn Nam', phone: '0901234567' },
      { id: 'c-2', name: 'Trần Thị Mai', phone: '0987654321' },
    ]);
  };

  const handleApplyTagBulk = () => {
    alert(`Đã gán nhãn hàng loạt cho ${searchResults.length} khách hàng khớp từ khoá!`);
    setIsAutoTagModalOpen(false);
  };

  return (
    <>
      <Topbar title="Quản lý Nhãn" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Notice Subtext Header */}
        <div className="text-xs text-slate-500 font-medium leading-relaxed bg-blue-50/70 p-3.5 rounded-2xl border border-blue-100 shadow-2xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary-500 shrink-0" />
            <span>
              <strong>Nhãn khách hàng:</strong> Phân loại KH theo nhãn (vd: VIP, Đã chốt, Báo giá...) — nhãn dùng để lọc nhanh trong Hộp thư & Pipeline.
            </span>
          </div>
        </div>

        {/* Top Action Banner 1: Bulk Auto-Tagging */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-4 flex-wrap">
          <button
            onClick={() => setIsAutoTagModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
          >
            <MessageSquare className="w-4 h-4" /> Gán nhãn từ nội dung chat
          </button>
          <span className="text-xs text-slate-500 font-medium">
            Tìm KH có tin nhắn chứa từ khoá (vd đơn hàng, báo giá) ➔ gán 1 nhãn hàng loạt.
          </span>
        </div>

        {/* Top Action Banner 2: Industry Tag Library */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2 text-xs">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span className="font-bold text-slate-800">
                Thư viện nhãn theo ngành nghề —{' '}
                <span className="text-slate-500 font-normal">
                  chọn ngành, bấm + Thêm để đưa nhãn (đã set màu) vào danh sách
                </span>
              </span>
            </div>

            <button
              onClick={() => setIsLibraryOpen(!isLibraryOpen)}
              className="px-3 py-1 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1"
            >
              {isLibraryOpen ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Thu gọn
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Mở thư viện
                </>
              )}
            </button>
          </div>

          {isLibraryOpen && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/50">
              <div className="flex items-center gap-2 flex-wrap">
                {industryTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white flex items-center gap-2 text-xs shadow-2xs"
                  >
                    <span
                      className="px-2.5 py-0.5 rounded-full text-white font-bold text-[11px]"
                      style={{ backgroundColor: tpl.color }}
                    >
                      {tpl.name}
                    </span>
                    <button
                      onClick={() => handleAddTemplateTag(tpl)}
                      className="text-primary-600 font-bold hover:underline cursor-pointer flex items-center gap-0.5 text-[11px]"
                    >
                      <Plus className="w-3 h-3" /> Thêm
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Main Grid: Left Create Form + Right Tags List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: ➕ Tạo nhãn mới (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Plus className="w-4 h-4 text-primary-500" />
              <span>{editingTag ? 'Sửa nhãn' : 'Tạo nhãn mới'}</span>
            </h4>

            <form onSubmit={handleSaveTag} className="space-y-4">
              {/* Tag Name */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                  <span>Tên nhãn</span>
                  <span className="text-slate-400 font-normal">(tối đa 25 ký tự)</span>
                </div>
                <input
                  type="text"
                  required
                  maxLength={25}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="VD: VIP, Khách quen..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />
              </div>

              {/* Color Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Chọn màu</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {colorSwatches.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFormColor(c)}
                      className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                        formColor === c ? 'scale-110 ring-2 ring-offset-2 ring-primary-500' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="w-7 h-7 rounded-full cursor-pointer border border-slate-200 p-0 overflow-hidden"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-bold text-slate-500">Mã màu:</span>
                  <input
                    type="text"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 font-mono text-xs font-bold w-24 text-slate-700"
                  />
                </div>
              </div>

              {/* Account Scope Checklist */}
              <div className="space-y-2 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50">
                <label className="text-xs font-bold text-slate-700 block">
                  Phạm vi <span className="text-slate-400 font-normal">(tick nhiều TK — không tick = dùng chung)</span>
                </label>

                <div className="space-y-2">
                  {accountsList.map((acc) => {
                    const isChecked = formAccounts.includes(acc.name);
                    return (
                      <label
                        key={acc.id}
                        className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setFormAccounts(formAccounts.filter((a) => a !== acc.name));
                            } else {
                              setFormAccounts([...formAccounts, acc.name]);
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-primary-500"
                        />
                        <div
                          className={`w-5 h-5 rounded-full ${acc.color} flex items-center justify-center text-white text-[10px] font-bold`}
                        >
                          {acc.avatar}
                        </div>
                        <span>{acc.name}</span>
                      </label>
                    );
                  })}
                </div>

                <span className="text-[11px] text-slate-400 block leading-tight pt-1">
                  ⓘ Không tick TK nào = dùng chung mọi TK. Tick 1+ TK = nhãn chỉ hiện ở các TK đó.
                </span>
              </div>

              {/* Live Preview */}
              <div className="space-y-1 pt-1">
                <span className="text-[11px] font-bold text-slate-500 block">Xem trước:</span>
                <div className="inline-block">
                  <span
                    className="px-3 py-1 rounded-full text-white text-xs font-bold shadow-2xs"
                    style={{ backgroundColor: formColor }}
                  >
                    {formName || 'Tên nhãn'}
                  </span>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center gap-2 pt-2">
                {editingTag && (
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
                  >
                    Huỷ
                  </button>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingTag ? 'Cập nhật nhãn' : 'Thêm nhãn'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: 🏷️ Đã có (6 nhãn) (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary-500" />
                <span>Đã có ({tags.length} nhãn)</span>
              </h4>

              <button
                onClick={() => setIsLibraryOpen(!isLibraryOpen)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Tag className="w-3.5 h-3.5" /> Thư viện nhãn
              </button>
            </div>

            {/* Tag Cards Grid (2 cols) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {tags.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-3 py-1 rounded-full text-white text-xs font-extrabold shadow-2xs"
                      style={{ backgroundColor: t.color }}
                    >
                      {t.name}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(t)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer"
                        title="Sửa nhãn"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteTag(t.id)}
                        className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 transition cursor-pointer"
                        title="Xoá nhãn"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" /> {t.customerCount} KH
                    </span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      <Globe className="w-3 h-3 text-slate-400" />{' '}
                      {t.scope === 'all' ? 'Chung (mọi TK)' : 'Riêng TK'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= MODAL: GÁN NHÃN TỪ CHAT (IMAGE 2) ================= */}
      {isAutoTagModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[680px] w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary-500" /> Gán NHÃN cho KH theo nội dung chat
              </h3>
              <button
                onClick={() => setIsAutoTagModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Account Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">🗄️ Tài khoản:</span>
              <select
                value={selectedAccountFilter}
                onChange={(e) => setSelectedAccountFilter(e.target.value)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
              >
                <option value="all">— Tất cả TK —</option>
                {accountsList.map((acc) => (
                  <option key={acc.id} value={acc.name}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Keyword Search Row */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Từ khoá... vd: đơn hàng, báo giá, tên/SĐT khách"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />

                <select className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                  <option value="both">Cả 2 chiều</option>
                </select>

                <select className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                  <option value="all">Toàn bộ</option>
                </select>

                <button
                  onClick={handlePerformKeywordSearch}
                  className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5" /> Tìm
                </button>
              </div>

              <span className="text-[11px] text-slate-400 block leading-tight font-medium">
                Tìm trong <strong>nội dung chat</strong> lẫn <strong>tên / SĐT khách</strong>. Nhiều từ khoá cách nhau dấu phẩy = <strong>HOẶC</strong>. Chọn TK ở trên để tìm đúng phạm vi (mặc định: tất cả TK).
              </span>
            </div>

            {/* Search Results Container */}
            <div className="border border-slate-200 rounded-2xl p-8 text-center bg-slate-50/50 min-h-[160px] flex items-center justify-center">
              {hasSearched ? (
                <div className="w-full text-left space-y-2">
                  <span className="text-xs font-bold text-slate-700">
                    Tìm thấy {searchResults.length} khách hàng khớp từ khoá:
                  </span>
                  <div className="divide-y divide-slate-100 bg-white rounded-xl border border-slate-200 overflow-hidden text-xs">
                    {searchResults.map((r) => (
                      <div key={r.id} className="p-2.5 flex justify-between items-center">
                        <span className="font-bold text-slate-800">{r.name}</span>
                        <span className="font-mono text-slate-500">{r.phone}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 font-medium">
                  Nhập từ khoá rồi bấm <strong>Tìm</strong> để xem danh sách KH khớp.
                </p>
              )}
            </div>

            {/* Footer Tag Selector & Assign Button */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <select
                value={selectedTargetTagId}
                onChange={(e) => setSelectedTargetTagId(e.target.value)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
              >
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>

              <button
                onClick={handleApplyTagBulk}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-emerald-500/20 flex items-center gap-1.5"
              >
                <ArrowRight className="w-4 h-4" /> Gán
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
