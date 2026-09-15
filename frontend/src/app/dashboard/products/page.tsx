'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { ProductService, Product, ProductAttribute } from '@/services/product.service';
import { FrontendInboxService } from '@/services/inbox.service';
import { ChannelService } from '@/services/channel.service';
import ProductImportModal from '@/components/product/ProductImportModal';
import {
  Search, Plus, FileSpreadsheet, LayoutGrid, List, Star, Image as ImageIcon,
  Edit3, Copy, Trash2, ChevronDown, ChevronUp, X, Check, Info, Database,
  Sliders, Link2, Sparkles, MessageCircle, Loader2, Key, Smartphone, Radio, Upload,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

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

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form States — Create / Edit Product
  const [formOwnerAccount, setFormOwnerAccount] = useState('Công ty');
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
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
  const [isSyncingVectors, setIsSyncingVectors] = useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await ProductService.getProducts();
      setProducts(data);
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSyncVectors = async () => {
    setIsSyncingVectors(true);
    const toastId = toast.loading('Đang tính toán vector ngữ nghĩa AI cho toàn bộ kho sản phẩm...');
    try {
      const res = await ProductService.syncEmbeddings();
      if (res.success === 0 && res.total > 0) {
        toast.error(
          `Chưa thể đồng bộ (0/${res.total} SP): Bạn chưa cấu hình API Key AI. Vui lòng vào "Cài đặt AI" để nhập API Key (Gemini/OpenAI)!`,
          { id: toastId, duration: 6000 }
        );
      } else {
        toast.success(`Đã đồng bộ AI Vector thành công: ${res.success}/${res.total} sản phẩm!`, { id: toastId });
      }
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi đồng bộ vector AI', { id: toastId });
    } finally {
      setIsSyncingVectors(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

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
    setFormDescription('');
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
    setFormDescription(p.description || '');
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

  // Duplicate Product
  const handleDuplicateProduct = (p: Product) => {
    setEditingProduct(null);
    setFormOwnerAccount(p.ownerAccount || 'Công ty');
    setFormCode(p.code + '_COPY');
    setFormName(p.name + ' (Bản sao)');
    setFormDescription(p.description || '');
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

      if (formImageFiles.length > 0) {
        const uploadPromises = formImageFiles.map((file) => FrontendInboxService.uploadMedia(file));
        const uploadResults = await Promise.all(uploadPromises);
        uploadedUrls = uploadResults.map((r) => r.mediaUrl);
      }

      const allImageUrls = [...formImageUrls, ...uploadedUrls];

      const payload: Partial<Product> = {
        code: formCode.trim() || 'SP' + Math.floor(100 + Math.random() * 900),
        name: formName.trim(),
        description: formDescription.trim() || undefined,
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
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {/* Notice Subtext Header */}
        <div className="text-[11px] sm:text-xs text-muted-foreground font-normal leading-relaxed bg-muted/40 p-3 sm:p-3.5 rounded-xl border border-border">
          Quản lý sản phẩm: thêm/sửa, upload ảnh (gửi nhanh bằng <code className="text-primary font-mono font-bold">/sp &lt;mã&gt;</code> trong chat), gắn <strong>Nổi bật</strong> để AI ưu tiên gợi ý, chọn chia sẻ <strong>riêng tài khoản</strong> hay <strong>cả công ty</strong>.
        </div>

        {/* Filter & Action Controls Bar */}
        <Card className="border-border bg-card p-3 sm:p-4 shadow-xs">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-2 flex-1 w-full sm:w-auto flex-wrap sm:flex-nowrap">
              <div className="relative flex-1 min-w-[140px] sm:max-w-[280px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm mã / tên SP..."
                  className="pl-9 text-xs h-9"
                />
              </div>

              {/* Account Selector */}
              <div className="w-full sm:w-[180px]">
                <Select value={selectedAccountFilter} onValueChange={setSelectedAccountFilter}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="— Tất cả tài khoản —" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all" className="text-xs">— Tất cả tài khoản —</SelectItem>
                    <SelectItem value="Công ty" className="text-xs">🏢 Dùng chung</SelectItem>
                    {channels.map((ch) => (
                      <SelectItem key={ch.id} value={ch.name} className="text-xs">
                        {ch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Action Buttons Right */}
            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto justify-between sm:justify-end">
              <Button
                onClick={handleOpenCreateModal}
                size="sm"
                className="text-xs font-medium gap-1.5 h-8 sm:h-9 flex-1 sm:flex-none cursor-pointer"
              >
                <Plus className="w-4 h-4" /> <span>Thêm SP</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsImportModalOpen(true)}
                className="text-xs font-medium gap-1.5 h-8 sm:h-9 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 cursor-pointer shadow-2xs flex-1 sm:flex-none"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> <span>Nhập Excel</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncVectors}
                disabled={isSyncingVectors}
                className="text-xs font-medium gap-1.5 h-8 sm:h-9 text-purple-600 border-purple-200 hover:bg-purple-50 dark:hover:bg-purple-950/30 flex-1 sm:flex-none"
                title="Tính toán vector ngữ nghĩa AI để tìm kiếm thông minh"
              >
                {isSyncingVectors ? (
                  <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                ) : (
                  <Sparkles className="w-4 h-4 text-purple-600 fill-purple-200" />
                )}
                <span className="hidden sm:inline">Đồng bộ</span> AI
              </Button>

              <Badge variant="outline" className="text-xs font-medium shrink-0">
                {filteredProducts.length} SP
              </Badge>

              {/* View Mode Toggle */}
              <div className="flex items-center bg-muted/40 p-0.5 rounded-lg border border-border">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="icon"
                  onClick={() => setViewMode('grid')}
                  className="h-7 w-7 rounded-md"
                  title="Xem dạng Lưới"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="icon"
                  onClick={() => setViewMode('list')}
                  className="h-7 w-7 rounded-md"
                  title="Xem dạng Danh sách"
                >
                  <List className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Customer Message Template Banner */}
        <Card className="border-border bg-card shadow-xs overflow-hidden">
          <div className="px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <MessageCircle className="w-4 h-4 text-primary" />
              <span className="font-semibold text-foreground">
                Mẫu gửi khách —{' '}
                <span className="text-muted-foreground font-normal">
                  gắn theo tài khoản; dùng khi /sp, AI tư vấn & đăng Facebook
                </span>
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsTemplateBannerOpen(!isTemplateBannerOpen)}
              className="text-xs font-medium gap-1 h-7"
            >
              {isTemplateBannerOpen ? (
                <>
                  <ChevronUp className="w-3 h-3" /> Thu gọn
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3" /> Mở
                </>
              )}
            </Button>
          </div>

          {isTemplateBannerOpen && (
            <div className="p-4 border-t border-border bg-muted/20 text-xs text-muted-foreground leading-relaxed font-mono">
              [SP] - giá: [Giá]đ (gốc [GiáGốc]đ)<br />
              🔓 Mở khoá: [MởKhoá]<br />
              📍 [ThuộcTính]
            </div>
          )}
        </Card>

        {/* Products Grid / Table View */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : filteredProducts.length > 0 ? (
          viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="border border-border bg-card rounded-2xl overflow-hidden shadow-xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  {/* Product Card Image Container */}
                  <div className="relative aspect-4/3 bg-muted overflow-hidden">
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
                    <Badge variant="secondary" className="absolute bottom-2 left-2 font-mono text-[9px] px-1.5 py-0 bg-background/80 backdrop-blur-xs">
                      {p.code}
                    </Badge>
                  </div>

                  {/* Card Content */}
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="font-semibold text-xs text-foreground line-clamp-2 leading-snug">
                        {p.name}
                      </h4>
                      {p.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-1 italic mt-0.5" title={p.description}>
                          {p.description}
                        </p>
                      )}

                      {/* Price */}
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {p.price.toLocaleString('vi-VN')}đ
                        </span>
                        {p.originalPrice && p.originalPrice > p.price && (
                          <span className="text-[11px] text-muted-foreground line-through font-medium">
                            {p.originalPrice.toLocaleString('vi-VN')}đ
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Metadata Badges */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="font-medium text-foreground">{p.ownerAccount}</span>
                        <span>·</span>
                        <span className="flex items-center gap-0.5 text-primary font-medium">
                          <ImageIcon className="w-3 h-3" /> {p.imageCount} ảnh
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
                          {p.sharingScope === 'private' ? 'Riêng TK' : 'Cả công ty'}
                        </Badge>
                        {p.isEmbedded ? (
                          <Badge variant="secondary" className="text-[9px] px-1.5 py-0 font-medium bg-purple-50 dark:bg-purple-950/40 text-purple-600 border border-purple-200">
                            ✨ AI Ready
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-normal text-muted-foreground">
                            Chưa đồng bộ AI
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-3 gap-1 pt-2 border-t border-border">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditModal(p)}
                        className="h-7 text-[11px] font-medium gap-1 px-1"
                      >
                        <Edit3 className="w-3 h-3" /> Sửa
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDuplicateProduct(p)}
                        className="h-7 text-[11px] font-medium gap-1 px-1"
                      >
                        <Copy className="w-3 h-3" /> Nhân bản
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="h-7 text-[11px] font-medium gap-1 px-1 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3 h-3" /> Xoá
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Table View */
            <Card className="border-border bg-card shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead className="w-[80px] pl-6 font-semibold text-xs">Ảnh</TableHead>
                      <TableHead className="font-semibold text-xs">Mã SP</TableHead>
                      <TableHead className="font-semibold text-xs">Tên sản phẩm</TableHead>
                      <TableHead className="font-semibold text-xs">Giá bán</TableHead>
                      <TableHead className="font-semibold text-xs">Tài khoản</TableHead>
                      <TableHead className="font-semibold text-xs">Phạm vi</TableHead>
                      <TableHead className="font-semibold text-xs">AI Search</TableHead>
                      <TableHead className="text-right pr-6 font-semibold text-xs">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProducts.map((p) => (
                      <TableRow key={p.id} className="hover:bg-muted/30">
                        <TableCell className="pl-6 py-3">
                          <div className="w-10 h-10 rounded-md bg-muted overflow-hidden">
                            <img
                              src={p.imageUrl || 'https://images.unsplash.com/photo-1558002038-1055907df827?w=100&auto=format&fit=crop&q=60'}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-3.5 font-mono font-semibold text-xs text-primary">{p.code}</TableCell>
                        <TableCell className="px-5 py-3.5 font-medium text-xs text-foreground">
                          <div>{p.name}</div>
                          {p.description && (
                            <div className="text-[11px] text-muted-foreground line-clamp-1 truncate max-w-[220px] font-normal" title={p.description}>
                              {p.description}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="px-5 py-3.5 font-bold text-xs text-emerald-600 dark:text-emerald-400">
                          {p.price.toLocaleString('vi-VN')}đ
                        </TableCell>
                        <TableCell className="px-5 py-3.5 text-xs text-muted-foreground">{p.ownerAccount}</TableCell>
                        <TableCell className="px-5 py-3.5">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-normal">
                            {p.sharingScope === 'private' ? 'Riêng TK' : 'Cả công ty'}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-5 py-3.5">
                          {p.isEmbedded ? (
                            <Badge variant="secondary" className="text-[9px] px-1.5 py-0 font-medium bg-purple-50 dark:bg-purple-950/40 text-purple-600 border border-purple-200">
                              ✨ AI Ready
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-normal text-muted-foreground">
                              Chưa đồng bộ
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="px-5 py-3.5 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenEditModal(p)}
                              className="h-7 text-xs font-medium"
                            >
                              Sửa
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteProduct(p.id)}
                              className="h-7 text-xs font-medium"
                            >
                              Xoá
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )
        ) : (
          <Card className="border-border p-12 text-center text-xs text-muted-foreground">
            Không tìm thấy sản phẩm nào.
          </Card>
        )}
      </div>

      {/* ================= MODAL: THÊM / SỬA SẢN PHẨM ================= */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[680px] max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              <span>{editingProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-5">
            {/* Basic Info */}
            <div className="space-y-3.5 p-4 rounded-lg border border-border bg-muted/20">
              <div className="flex items-center gap-2 text-xs font-semibold text-primary border-b border-border pb-2">
                <Info className="w-3.5 h-3.5" />
                <span>Thông tin sản phẩm</span>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Tài khoản sở hữu *</Label>
                <Select value={formOwnerAccount} onValueChange={setFormOwnerAccount}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Chọn tài khoản" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Công ty" className="text-xs">🏢 Dùng chung</SelectItem>
                    {channels.map((ch) => (
                      <SelectItem key={ch.id} value={ch.name} className="text-xs">
                        {ch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Mã sản phẩm</Label>
                  <Input
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="VD: SP001"
                    className="text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tên sản phẩm *</Label>
                  <Input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Nhập tên sản phẩm"
                    className="text-xs"
                  />
                </div>
              </div>

              {/* Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2 p-2 rounded-md border border-border bg-card cursor-pointer">
                  <Checkbox
                    checked={formIsFeatured}
                    onCheckedChange={(checked) => setFormIsFeatured(!!checked)}
                  />
                  <span className="text-xs font-medium">
                    Nổi bật <span className="text-muted-foreground font-normal">(AI ưu tiên)</span>
                  </span>
                </label>

                <label className="flex items-center gap-2 p-2 rounded-md border border-border bg-card cursor-pointer">
                  <Checkbox
                    checked={formIsSelling}
                    onCheckedChange={(checked) => setFormIsSelling(!!checked)}
                  />
                  <span className="text-xs font-medium">
                    Đang bán <span className="text-muted-foreground font-normal">(kinh doanh)</span>
                  </span>
                </label>
              </div>

              {/* Prices */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Giá đang bán (đ)</Label>
                  <Input
                    type="number"
                    value={formSellingPrice}
                    onChange={(e) => setFormSellingPrice(Number(e.target.value))}
                    className="text-xs font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Giá niêm yết (đ)</Label>
                  <Input
                    type="number"
                    value={formOriginalPrice}
                    onChange={(e) => setFormOriginalPrice(Number(e.target.value))}
                    className="text-xs font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Nhóm sản phẩm</Label>
                <Input
                  value={formCategoryGroup}
                  onChange={(e) => setFormCategoryGroup(e.target.value)}
                  placeholder="vd: Thiết bị số, Phụ kiện..."
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium">Mô tả sản phẩm</Label>
                  <span className="text-[11px] text-muted-foreground">(Giúp AI hiểu sâu về SP, không gửi kèm thẻ khách)</span>
                </div>
                <Textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Nhập thông tin chi tiết về sản phẩm, chất liệu, tính năng, đối tượng phù hợp... để AI tư vấn chuẩn xác nhất."
                  rows={3}
                  className="text-xs resize-none"
                />
              </div>
            </div>

            {/* Custom Attributes */}
            <div className="space-y-3.5 p-4 rounded-lg border border-border bg-muted/20">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Thuộc tính tùy chỉnh</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addCustomAttribute}
                  className="h-7 text-xs font-medium gap-1"
                >
                  <Plus className="w-3 h-3" /> Thêm
                </Button>
              </div>

              <div className="space-y-2">
                {formCustomAttributes.map((attr, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      placeholder="Tên trường (vd: Màu sắc)"
                      value={attr.name}
                      onChange={(e) => updateCustomAttribute(idx, 'name', e.target.value)}
                      className="flex-1 text-xs"
                    />
                    <Input
                      placeholder="Giá trị (vd: Đen titan)"
                      value={attr.value}
                      onChange={(e) => updateCustomAttribute(idx, 'value', e.target.value)}
                      className="flex-1 text-xs"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeCustomAttribute(idx)}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Image section */}
            <div className="space-y-3.5 p-4 rounded-lg border border-border bg-muted/20">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Ảnh sản phẩm ({formImageUrls.length + formImageFiles.length})</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant={imageTabMode === 'upload' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setImageTabMode('upload')}
                    className="h-7 text-xs font-medium"
                  >
                    Tải từ máy
                  </Button>
                  <Button
                    type="button"
                    variant={imageTabMode === 'url' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setImageTabMode('url')}
                    className="h-7 text-xs font-medium"
                  >
                    Link URL
                  </Button>
                </div>
              </div>

              {imageTabMode === 'upload' ? (
                <div className="space-y-2">
                  <Input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files) {
                        setFormImageFiles((prev) => [...prev, ...Array.from(e.target.files || [])]);
                      }
                    }}
                    className="text-xs cursor-pointer"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Input
                    type="url"
                    value={formNewImageUrl}
                    onChange={(e) => setFormNewImageUrl(e.target.value)}
                    placeholder="Dán link ảnh (https://...)"
                    className="text-xs flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      if (formNewImageUrl.trim()) {
                        setFormImageUrls((prev) => [...prev, formNewImageUrl.trim()]);
                        setFormNewImageUrl('');
                        toast.success('Đã thêm link ảnh');
                      }
                    }}
                    className="text-xs"
                  >
                    Thêm
                  </Button>
                </div>
              )}

              {/* Previews */}
              {(formImageUrls.length > 0 || formImageFiles.length > 0) && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-2">
                  {formImageUrls.map((url, idx) => (
                    <div key={`url-${idx}`} className="relative aspect-square rounded-md overflow-hidden border border-border bg-card">
                      <img src={url} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormImageUrls(formImageUrls.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 bg-destructive text-destructive-foreground p-0.5 rounded-full"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {formImageFiles.map((file, idx) => (
                    <div key={`file-${idx}`} className="relative aspect-square rounded-md overflow-hidden border border-border bg-card">
                      <img src={URL.createObjectURL(file)} alt={`File Preview ${idx}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setFormImageFiles(formImageFiles.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 bg-destructive text-destructive-foreground p-0.5 rounded-full"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter className="pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submitting}
                className="text-xs gap-1.5"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{editingProduct ? 'Cập nhật' : 'Tạo sản phẩm'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Product Bulk Import Modal (Excel / CSV) */}
      <ProductImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={loadData}
      />
    </>
  );
}
