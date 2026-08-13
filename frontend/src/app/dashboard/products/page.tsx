'use client';

import React, { useState, useEffect, useRef } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { ProductService, Product, ProductAttribute } from '@/services/product.service';
import { FrontendInboxService } from '@/services/inbox.service';
import { ChannelService } from '@/services/channel.service';
import {
  Search, Plus, FileSpreadsheet, LayoutGrid, List, Star, Image as ImageIcon,
  Edit3, Copy, Trash2, ChevronDown, ChevronUp, X, Check, Info, Database,
  Sliders, Link2, Sparkles, MessageCircle, Loader2, Key, Smartphone, Radio, Upload,
} from 'lucide-react';

const unlockOptions = [
  'Vân tay',
  'Mật mã',
  'Face 3D',
  'Thẻ từ',
  'Chìa cơ',
  'App điện thoại cài đặt',
  'App điện thoại mở từ xa +1tr',
  'Remote +1tr',
];

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [channels, setChannels] = useState<Array<{ id: string; name: string; platform: string; avatarUrl?: string | null }>>([]);

  useEffect(() => {
    ChannelService.getChannels().then((chs) => {
      setChannels(chs.filter((c) => c.isConnected));
    }).catch(() => { });
  }, []);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAccountFilter, setSelectedAccountFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isTemplateBannerOpen, setIsTemplateBannerOpen] = useState(false);
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [ownerDropdownOpen, setOwnerDropdownOpen] = useState(false);

  // Close dropdowns on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-dropdown="filter"]')) setFilterDropdownOpen(false);
      if (!target.closest('[data-dropdown="owner"]')) setOwnerDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form States — Create / Edit Product
  const [formOwnerAccount, setFormOwnerAccount] = useState('Công ty');
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formIsFeatured, setFormIsFeatured] = useState(false);
  const [formIsSelling, setFormIsSelling] = useState(true);
  const [formSellingPrice, setFormSellingPrice] = useState<number>(0);
  const [formOriginalPrice, setFormOriginalPrice] = useState<number>(0);
  const [formCategoryGroup, setFormCategoryGroup] = useState('');
  const [formUnlockFeatures, setFormUnlockFeatures] = useState<string[]>([]);
  const [formCustomAttributes, setFormCustomAttributes] = useState<ProductAttribute[]>([]);
  const [formImageFiles, setFormImageFiles] = useState<File[]>([]);
  const [formImageUrls, setFormImageUrls] = useState<string[]>([]);
  const [formNewImageUrl, setFormNewImageUrl] = useState('');
  const [imageTabMode, setImageTabMode] = useState<'upload' | 'url'>('upload');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await ProductService.getProducts();
        setProducts(data);
      } catch (err) {
        console.error('Failed to load products', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter Products
  const filteredProducts = products.filter((p) => {
    if (selectedAccountFilter !== 'all' && p.ownerAccount !== selectedAccountFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
    }
    return true;
  });

  // Toggle Unlock Feature checkbox
  const toggleUnlockFeature = (feature: string) => {
    if (formUnlockFeatures.includes(feature)) {
      setFormUnlockFeatures(formUnlockFeatures.filter((f) => f !== feature));
    } else {
      setFormUnlockFeatures([...formUnlockFeatures, feature]);
    }
  };

  // Custom attributes management
  const addCustomAttribute = () => {
    setFormCustomAttributes([...formCustomAttributes, { name: '', value: '' }]);
  };

  const updateCustomAttribute = (index: number, key: 'name' | 'value', val: string) => {
    const next = [...formCustomAttributes];
    next[index][key] = val;
    setFormCustomAttributes(next);
  };

  const removeCustomAttribute = (index: number) => {
    setFormCustomAttributes(formCustomAttributes.filter((_, idx) => idx !== index));
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingProduct(null);
    setFormOwnerAccount('Công ty');
    setFormCode('');
    setFormName('');
    setFormIsFeatured(false);
    setFormIsSelling(true);
    setFormSellingPrice(0);
    setFormOriginalPrice(0);
    setFormCategoryGroup('');
    setFormUnlockFeatures([]);
    setFormCustomAttributes([]);
    setFormImageFiles([]);
    setFormImageUrls([]);
    setFormNewImageUrl('');
    setImageTabMode('upload');
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormOwnerAccount(p.ownerAccount || 'Công ty');
    setFormCode(p.code);
    setFormName(p.name);
    setFormIsFeatured(p.isFeatured);
    setFormIsSelling(p.isSelling);
    setFormSellingPrice(p.price);
    setFormOriginalPrice(p.originalPrice || 0);
    setFormCategoryGroup(p.categoryGroup || '');
    setFormUnlockFeatures(p.unlockFeatures || []);
    setFormCustomAttributes(p.customAttributes || []);
    setFormImageFiles([]);
    setFormImageUrls(p.imageUrls && p.imageUrls.length > 0 ? p.imageUrls : p.imageUrl ? [p.imageUrl] : []);
    setFormNewImageUrl('');
    setImageTabMode('upload');
    setIsModalOpen(true);
  };

  // Delete product
  const handleDeleteProduct = async (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá sản phẩm này?')) {
      try {
        await ProductService.deleteProduct(id);
        setProducts((prev) => prev.filter((p) => p.id !== id));
        toast.success('Đã xóa sản phẩm thành công!');
      } catch (err: any) {
        toast.error(err?.message || 'Không thể xóa sản phẩm');
      }
    }
  };

  // Copy Product Code
  const handleCopyProduct = (p: Product) => {
    navigator.clipboard.writeText(`/sp ${p.code}`);
    toast.success(`Đã sao chép lệnh gửi nhanh: /sp ${p.code}`);
  };

  // Form Submit Handler (Create & Edit)
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      toast.error('Vui lòng nhập tên sản phẩm');
      return;
    }

    setSubmitting(true);
    const toastId = toast.loading(editingProduct ? 'Đang cập nhật sản phẩm...' : 'Đang tạo sản phẩm mới...');

    try {
      let uploadedUrls: string[] = [];

      // Upload ảnh tệp mới từ máy tính lên R2 (nếu người dùng có chọn file)
      if (formImageFiles.length > 0) {
        const uploadPromises = formImageFiles.map((file) => FrontendInboxService.uploadMedia(file));
        const uploadResults = await Promise.all(uploadPromises);
        uploadedUrls = uploadResults.map((r) => r.mediaUrl);
      }

      // Tổng hợp ảnh: Ảnh URL nhập tay + Ảnh vừa upload tệp lên R2
      const allImageUrls = [...formImageUrls, ...uploadedUrls];

      const payload: Partial<Product> = {
        code: formCode.trim() || 'SP' + Math.floor(100 + Math.random() * 900),
        name: formName.trim(),
        price: Number(formSellingPrice) || 0,
        originalPrice: Number(formOriginalPrice) || 0,
        ownerAccount: formOwnerAccount,
        isFeatured: formIsFeatured,
        isSelling: formIsSelling,
        categoryGroup: formCategoryGroup.trim() || undefined,
        unlockFeatures: formUnlockFeatures,
        customAttributes: formCustomAttributes.filter((a) => a.name.trim() && a.value.trim()),
        sharingScope: formOwnerAccount === 'Công ty' ? 'company' : 'private',
        imageUrls: allImageUrls,
        imageCount: allImageUrls.length > 0 ? allImageUrls.length : 1,
      };

      if (editingProduct) {
        const updated = await ProductService.updateProduct(editingProduct.id, payload);
        setProducts((prev) => prev.map((p) => (p.id === editingProduct.id ? updated : p)));
        toast.success('Đã cập nhật sản phẩm thành công!', { id: toastId });
      } else {
        const created = await ProductService.createProduct(payload);
        setProducts((prev) => [created, ...prev]);
        toast.success('Đã tạo sản phẩm mới thành công!', { id: toastId });
      }

      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Submit product error:', err);
      toast.error(err?.message || 'Không thể lưu sản phẩm', { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Topbar title="Quản lý Sản phẩm" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Notice Subtext Header */}
        <div className="text-xs text-slate-500 font-medium leading-relaxed bg-white/80 p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs">
          Quản lý sản phẩm: thêm/sửa, upload ảnh (gửi nhanh bằng <code className="text-red-500 font-mono font-bold">/sp &lt;mã&gt;</code> trong chat), gắn <strong className="text-slate-700">Nổi bật</strong> để AI ưu tiên gợi ý, chọn chia sẻ <strong className="text-slate-700">riêng tài khoản</strong> hay <strong className="text-slate-700">cả công ty</strong>.
        </div>

        {/* Filter & Action Controls Bar */}
        <div className="flex items-center justify-between gap-4 flex-wrap bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center gap-2 flex-1 min-w-[280px]">
            <div className="relative flex-1 max-w-[320px]">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã / tên SP..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50"
              />
            </div>

            <button className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs">
              <Search className="w-3.5 h-3.5" /> Tìm
            </button>

            {/* Account Selector — Custom dropdown with avatar */}
            <div className="relative" data-dropdown="filter">
              <button
                type="button"
                onClick={() => setFilterDropdownOpen(!filterDropdownOpen)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-slate-300 transition min-w-[180px]"
              >
                {selectedAccountFilter === 'all' ? (
                  <span>— Tất cả tài khoản —</span>
                ) : selectedAccountFilter === 'Công ty' ? (
                  <><span>🏢</span><span>Dùng chung</span></>
                ) : (
                  <>
                    {(() => { const ch = channels.find(c => c.name === selectedAccountFilter); return ch?.avatarUrl ? <img src={ch.avatarUrl} alt="" className="w-5 h-5 rounded-full object-cover shrink-0" /> : <span className="w-5 h-5 rounded-full bg-slate-400 flex items-center justify-center text-[10px] text-white font-bold shrink-0">{selectedAccountFilter.charAt(0)}</span>; })()}
                    <span className="truncate">{selectedAccountFilter}</span>
                  </>
                )}
                <ChevronDown className="w-3.5 h-3.5 ml-auto text-slate-400" />
              </button>
              {filterDropdownOpen && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg py-1 max-h-60 overflow-y-auto">
                  <button type="button" onClick={() => { setSelectedAccountFilter('all'); setFilterDropdownOpen(false); }} className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-slate-50 ${selectedAccountFilter === 'all' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700'}`}>
                    <span className="text-sm">📋</span><span>— Tất cả tài khoản —</span>
                  </button>
                  <button type="button" onClick={() => { setSelectedAccountFilter('Công ty'); setFilterDropdownOpen(false); }} className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-slate-50 ${selectedAccountFilter === 'Công ty' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700'}`}>
                    <span className="text-sm">🏢</span><span>Dùng chung</span>
                  </button>
                  {channels.map((ch) => (
                    <button key={ch.id} type="button" onClick={() => { setSelectedAccountFilter(ch.name); setFilterDropdownOpen(false); }} className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-slate-50 ${selectedAccountFilter === ch.name ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700'}`}>
                      {ch.avatarUrl ? <img src={ch.avatarUrl} alt="" className="w-5 h-5 rounded-full object-cover shrink-0" /> : <span className="w-5 h-5 rounded-full bg-slate-400 flex items-center justify-center text-[10px] text-white font-bold shrink-0">{ch.name.charAt(0)}</span>}
                      <span className="truncate">{ch.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons Right */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenCreateModal}
              className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Thêm sản phẩm
            </button>

            <button className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer shadow-2xs flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Nhập Excel/CSV
            </button>

            <span className="text-xs text-slate-400 font-semibold ml-2">
              {filteredProducts.length} sản phẩm
            </span>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${viewMode === 'grid' ? 'bg-primary-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                title="Xem dạng Lưới"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition cursor-pointer ${viewMode === 'list' ? 'bg-primary-500 text-white shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                title="Xem dạng Danh sách"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Customer Message Template Banner */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-3 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2 text-xs">
              <MessageCircle className="w-4 h-4 text-primary-500" />
              <span className="font-bold text-slate-800">
                Mẫu gửi khách —{' '}
                <span className="text-slate-500 font-normal">
                  gắn theo tài khoản; dùng khi /sp, AI tư vấn & đăng Facebook
                </span>
              </span>
            </div>

            <button
              onClick={() => setIsTemplateBannerOpen(!isTemplateBannerOpen)}
              className="px-3 py-1 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1"
            >
              {isTemplateBannerOpen ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Thu gọn
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Mở
                </>
              )}
            </button>
          </div>

          {isTemplateBannerOpen && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600 leading-relaxed font-mono">
              [SP] - giá: [Giá]đ (gốc [GiáGốc]đ)<br />
              🔓 Mở khoá: [MởKhoá]<br />
              📍 [ThuộcTính]
            </div>
          )}
        </div>

        {/* Products Grid View */}
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
            Đang tải danh sách sản phẩm...
          </div>
        ) : filteredProducts.length > 0 ? (
          viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-primary-300 transition-all flex flex-col justify-between group"
                >
                  {/* Product Card Image Container */}
                  <div className="relative aspect-4/3 bg-slate-100 overflow-hidden">
                    <img
                      src={p.imageUrl || 'https://images.unsplash.com/photo-1558002038-1055907df827?w=500&auto=format&fit=crop&q=60'}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {/* AI Priority Star */}
                    {p.isFeatured && (
                      <div className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-amber-400 text-white flex items-center justify-center shadow-md">
                        <Star className="w-3.5 h-3.5 fill-white" />
                      </div>
                    )}

                    {/* Code Badge */}
                    <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-xs text-white font-mono font-bold text-[10px]">
                      {p.code}
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-bold text-xs text-slate-800 line-clamp-2 leading-snug">
                        {p.name}
                      </h4>

                      {/* Price */}
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-sm font-extrabold text-emerald-600">
                          {p.price.toLocaleString('vi-VN')}đ
                        </span>
                        {p.originalPrice && p.originalPrice > p.price && (
                          <span className="text-[11px] text-slate-400 line-through font-semibold">
                            {p.originalPrice.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Metadata Badges */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span className="font-bold text-slate-700">{p.ownerAccount}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5 text-blue-600 font-semibold">
                          <ImageIcon className="w-3 h-3" /> {p.imageCount} ảnh
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${p.sharingScope === 'private'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-blue-50 text-primary-600 border-primary-100'
                            }`}
                        >
                          {p.sharingScope === 'private' ? 'Riêng TK' : 'Cả công ty'}
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleOpenEditModal(p)}
                        className="py-1 px-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                      >
                        <Edit3 className="w-3 h-3" /> Sửa
                      </button>
                      <button
                        onClick={() => handleCopyProduct(p)}
                        className="py-1 px-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                        title="Copy lệnh /sp mã"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="py-1 px-2 rounded-lg bg-red-600 text-white hover:bg-red-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Table View */
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-5">MÃ SP</th>
                      <th className="py-3.5 px-5">TÊN SẢN PHẨM</th>
                      <th className="py-3.5 px-5">GIÁ BÁN</th>
                      <th className="py-3.5 px-5">TÀI KHOẢN SỞ HỮU</th>
                      <th className="py-3.5 px-5">PHẠM VI</th>
                      <th className="py-3.5 px-5 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-5 font-mono font-bold text-blue-600">{p.code}</td>
                        <td className="py-3.5 px-5 font-bold text-slate-800">{p.name}</td>
                        <td className="py-3.5 px-5 font-bold text-emerald-600">
                          {p.price.toLocaleString('vi-VN')}đ
                        </td>
                        <td className="py-3.5 px-5 font-semibold text-slate-700">{p.ownerAccount}</td>
                        <td className="py-3.5 px-5">
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px]">
                            {p.sharingScope === 'private' ? 'Riêng TK' : 'Cả công ty'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditModal(p)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 font-bold hover:bg-slate-50"
                            >
                              Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700"
                            >
                              Xoá
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 font-medium">
            Không tìm thấy sản phẩm nào.
          </div>
        )}
      </div>

      {/* ================= MODAL: THÊM SẢN PHẨM (IMAGES 2 & 3) ================= */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[760px] w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-primary-600">
                <Database className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  {editingProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Content */}
            <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* SECTION 1: ⓘ Thông tin sản phẩm */}
              <div className="space-y-4 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-bold text-primary-600 border-b border-slate-100 pb-2">
                  <Info className="w-4 h-4" />
                  <span>Thông tin sản phẩm</span>
                </div>

                {/* Owner Account Dropdown — Custom with avatar */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tài khoản sở hữu <span className="text-red-500">*</span>
                  </label>
                  <div className="relative" data-dropdown="owner">
                    <button
                      type="button"
                      onClick={() => setOwnerDropdownOpen(!ownerDropdownOpen)}
                      className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-slate-300 transition"
                    >
                      {formOwnerAccount === 'Công ty' ? (
                        <><span>🏢</span><span>Dùng chung</span></>
                      ) : (
                        <>
                          {(() => { const ch = channels.find(c => c.name === formOwnerAccount); return ch?.avatarUrl ? <img src={ch.avatarUrl} alt="" className="w-5 h-5 rounded-full object-cover shrink-0" /> : <span className="w-5 h-5 rounded-full bg-slate-400 flex items-center justify-center text-[10px] text-white font-bold shrink-0">{formOwnerAccount.charAt(0)}</span>; })()}
                          <span className="truncate">{formOwnerAccount}</span>
                        </>
                      )}
                      <ChevronDown className="w-3.5 h-3.5 ml-auto text-slate-400" />
                    </button>
                    {ownerDropdownOpen && (
                      <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg py-1 max-h-60 overflow-y-auto">
                        <button type="button" onClick={() => { setFormOwnerAccount('Công ty'); setOwnerDropdownOpen(false); }} className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-slate-50 ${formOwnerAccount === 'Công ty' ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700'}`}>
                          <span className="text-sm">🏢</span><span>Dùng chung</span>
                        </button>
                        {channels.map((ch) => (
                          <button key={ch.id} type="button" onClick={() => { setFormOwnerAccount(ch.name); setOwnerDropdownOpen(false); }} className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-slate-50 ${formOwnerAccount === ch.name ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-700'}`}>
                            {ch.avatarUrl ? <img src={ch.avatarUrl} alt="" className="w-5 h-5 rounded-full object-cover shrink-0" /> : <span className="w-5 h-5 rounded-full bg-slate-400 flex items-center justify-center text-[10px] text-white font-bold shrink-0">{ch.name.charAt(0)}</span>}
                            <span className="truncate">{ch.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 block pt-0.5">
                    Tài khoản Zalo dùng để lưu ảnh sản phẩm (mỗi tài khoản 1 thư mục riêng).
                  </span>
                </div>

                {/* Product Code & Product Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Mã sản phẩm</label>
                    <input
                      type="text"
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      placeholder="VD: SP001"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold outline-none focus:border-primary-500"
                    />
                    <span className="text-[11px] text-slate-400 block">
                      Để gõ <code className="text-red-500 font-bold">/sp &lt;mã&gt;</code> gửi nhanh trong chat.
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Tên sản phẩm <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Nhập tên sản phẩm"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-primary-500"
                    />
                  </div>
                </div>

                {/* AI Priority & Selling Status Checkboxes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={formIsFeatured}
                      onChange={(e) => setFormIsFeatured(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      Nổi bật — <span className="font-normal text-slate-500">AI ưu tiên gợi ý SP này cho khách</span>
                    </span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={formIsSelling}
                      onChange={(e) => setFormIsSelling(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400"
                    />
                    <span className="text-xs font-bold text-slate-700">
                      Đang bán — <span className="font-normal text-slate-500">bỏ tích nếu ngừng kinh doanh</span>
                    </span>
                  </label>
                </div>

                {/* Prices */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Giá đang bán (đ) — <span className="font-normal text-slate-500">giá hiện với khách</span>
                    </label>
                    <input
                      type="number"
                      value={formSellingPrice}
                      onChange={(e) => setFormSellingPrice(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none focus:border-primary-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Giá niêm yết (đ) — <span className="font-normal text-slate-500">giá gốc, tối đa 1 tỷ</span>
                    </label>
                    <input
                      type="number"
                      value={formOriginalPrice}
                      onChange={(e) => setFormOriginalPrice(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none focus:border-primary-500"
                    />
                  </div>
                </div>

                {/* Category Group */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Nhóm sản phẩm <span className="font-normal text-slate-500">(gom SP khi gửi /sp)</span>
                  </label>
                  <input
                    type="text"
                    value={formCategoryGroup}
                    onChange={(e) => setFormCategoryGroup(e.target.value)}
                    placeholder="vd: Khóa vân tay, Khóa khác..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-primary-500"
                  />
                </div>
              </div>



              {/* SECTION 3: 🎛️ Thuộc tính tùy chỉnh */}
              <div className="space-y-3 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center gap-2 text-xs font-bold text-primary-600 border-b border-slate-100 pb-2">
                  <Sliders className="w-4 h-4" />
                  <span>Thuộc tính tùy chỉnh</span>
                  <span className="text-[11px] font-normal text-slate-400">(cấu trúc trường riêng của bạn)</span>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">
                  Thêm trường RIÊNG của bạn (ngoài thông số có sẵn). Tất cả thuộc tính ở đây sẽ <strong className="text-slate-700">tự ghép vào nội dung gửi khách</strong> khi gõ <code className="text-red-500 font-bold">/sp</code> hoặc AI tư vấn.
                </p>

                {/* Attribute rows */}
                <div className="space-y-2">
                  {formCustomAttributes.map((attr, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Tên trường (vd Trọng lượng)"
                        value={attr.name}
                        onChange={(e) => updateCustomAttribute(idx, 'name', e.target.value)}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Giá trị (vd 50kg)"
                        value={attr.value}
                        onChange={(e) => updateCustomAttribute(idx, 'value', e.target.value)}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeCustomAttribute(idx)}
                        className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addCustomAttribute}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm thuộc tính
                  </button>
                </div>
              </div>



              {/* SECTION 5: 🖼️ Ảnh sản phẩm (Upload File hoặc Nhập Link + Xem trước Live Preview) */}
              <div className="space-y-3 border border-slate-200/90 rounded-2xl p-4.5 bg-slate-50/40">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-primary-600">
                    <ImageIcon className="w-4 h-4" />
                    <span>Ảnh sản phẩm</span>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {formImageUrls.length + formImageFiles.length} ảnh
                  </span>
                </div>

                {/* Switcher Tab: Tải ảnh từ máy | Nhập link ảnh */}
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                  <button
                    type="button"
                    onClick={() => setImageTabMode('upload')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${imageTabMode === 'upload'
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    <Upload className="w-3.5 h-3.5" /> Tải tệp từ máy
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageTabMode('url')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${imageTabMode === 'url'
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    <Link2 className="w-3.5 h-3.5" /> Nhập link ảnh URL
                  </button>
                </div>

                {/* Tab Content 1: Upload File */}
                {imageTabMode === 'upload' && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      Chọn file ảnh từ máy tính
                    </label>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files) {
                          const newFiles = Array.from(e.target.files);
                          setFormImageFiles((prev) => [...prev, ...newFiles]);
                        }
                      }}
                      className="w-full p-2 border border-slate-200 rounded-xl bg-white text-xs font-medium cursor-pointer"
                    />
                    <span className="text-[11px] text-slate-400 block">
                      Hỗ trợ JPG, PNG, WEBP. Tự động upload lên Cloudflare R2.
                    </span>
                  </div>
                )}

                {/* Tab Content 2: Add URL Link */}
                {imageTabMode === 'url' && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      Nhập đường dẫn hình ảnh (URL)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={formNewImageUrl}
                        onChange={(e) => setFormNewImageUrl(e.target.value)}
                        placeholder="Dán link ảnh (vd: https://images.unsplash.com/...)"
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-primary-500"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (formNewImageUrl.trim()) {
                              setFormImageUrls((prev) => [...prev, formNewImageUrl.trim()]);
                              setFormNewImageUrl('');
                              toast.success('Đã thêm link ảnh thành công');
                            }
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (formNewImageUrl.trim()) {
                            setFormImageUrls((prev) => [...prev, formNewImageUrl.trim()]);
                            setFormNewImageUrl('');
                            toast.success('Đã thêm link ảnh thành công');
                          } else {
                            toast.error('Vui lòng nhập link ảnh hợp lệ');
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-4 h-4" /> Thêm link
                      </button>
                    </div>
                  </div>
                )}

                {/* Live Preview Grid */}
                {(formImageUrls.length > 0 || formImageFiles.length > 0) && (
                  <div className="pt-2 space-y-2 border-t border-slate-200/80">
                    <span className="text-xs font-bold text-slate-700 block">
                      🖼️ Xem trước hình ảnh ({formImageUrls.length + formImageFiles.length}):
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-48 overflow-y-auto p-1">
                      {/* Render URL images */}
                      {formImageUrls.map((url, idx) => (
                        <div key={`url-${idx}`} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white shadow-2xs">
                          <img src={url} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setFormImageUrls(formImageUrls.filter((_, i) => i !== idx))}
                            className="absolute top-1 right-1 bg-red-500/90 hover:bg-red-600 text-white p-1 rounded-full opacity-90 group-hover:opacity-100 transition cursor-pointer shadow-md"
                            title="Xóa ảnh này"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1 py-0.5 rounded font-mono">
                            Link
                          </span>
                        </div>
                      ))}

                      {/* Render Local Files */}
                      {formImageFiles.map((file, idx) => {
                        const previewSrc = URL.createObjectURL(file);
                        return (
                          <div key={`file-${idx}`} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white shadow-2xs">
                            <img src={previewSrc} alt={`File Preview ${idx}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setFormImageFiles(formImageFiles.filter((_, i) => i !== idx))}
                              className="absolute top-1 right-1 bg-red-500/90 hover:bg-red-600 text-white p-1 rounded-full opacity-90 group-hover:opacity-100 transition cursor-pointer shadow-md"
                              title="Xóa ảnh tệp này"
                            >
                              <X className="w-3 h-3" />
                            </button>
                            <span className="absolute bottom-1 left-1 bg-emerald-600/90 text-white text-[9px] px-1 py-0.5 rounded font-mono">
                              Tệp máy
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>{editingProduct ? 'Cập nhật' : 'Tạo sản phẩm'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
