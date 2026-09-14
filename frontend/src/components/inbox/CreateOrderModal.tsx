'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  ShoppingBag,
  Plus,
  Trash2,
  Search,
  Package,
  CheckCircle2,
  DollarSign,
  User,
  Phone,
  MapPin,
  FileText,
  CreditCard,
  Truck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ProductService, Product } from '@/services/product.service';
import { OrderService, CreateOrderPayload } from '@/services/order.service';
import { toast } from 'react-hot-toast';

interface OrderItemRow {
  productId?: string;
  productCode: string;
  productName: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversation?: any | null;
  customer?: { id?: string; name?: string; phone?: string | null; address?: string | null } | null;
  onOrderCreated?: (order: any) => void;
}

export function CreateOrderModal({
  isOpen,
  onClose,
  conversation,
  customer,
  onOrderCreated,
}: CreateOrderModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [note, setNote] = useState('');
  const [staffNote, setStaffNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // Danh sách sản phẩm trong đơn
  const [items, setItems] = useState<OrderItemRow[]>([]);

  // Dữ liệu kho sản phẩm
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false);

  // Trạng thái submit
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Điền tự động thông tin khách từ conversation/customer khi modal mở
  useEffect(() => {
    if (isOpen) {
      const initialName =
        customer?.name ||
        conversation?.customer?.name ||
        conversation?.title ||
        '';
      const initialPhone =
        customer?.phone ||
        conversation?.customer?.phone ||
        '';
      const initialAddress =
        customer?.address ||
        conversation?.customer?.address ||
        '';

      setCustomerName(initialName);
      setCustomerPhone(initialPhone);
      setCustomerAddress(initialAddress);
      setNote('');
      setStaffNote('');
      setPaymentMethod('COD');
      setShippingFee(0);
      setDiscountAmount(0);
      setItems([]);
      setProductSearch('');
      setIsProductPickerOpen(false);

      // Tải danh sách sản phẩm từ kho
      loadProducts();
    }
  }, [isOpen, conversation, customer]);

  const loadProducts = async () => {
    try {
      setLoadingProducts(true);
      const data = await ProductService.getProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load products for order creation:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Lọc sản phẩm tìm kiếm
  const filteredProducts = useMemo(() => {
    if (!productSearch.trim()) return products.slice(0, 8);
    const q = productSearch.toLowerCase().trim();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.categoryGroup?.toLowerCase().includes(q),
    ).slice(0, 10);
  }, [products, productSearch]);

  // Thêm sản phẩm vào giỏ
  const handleAddProduct = (p: Product) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex((item) => item.productCode === p.code);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx].quantity += 1;
        return next;
      }
      return [
        ...prev,
        {
          productId: p.id,
          productCode: p.code,
          productName: p.name,
          price: Number(p.price) || 0,
          quantity: 1,
          imageUrl: p.imageUrl || (p.imageUrls && p.imageUrls[0]),
        },
      ];
    });
    setProductSearch('');
    setIsProductPickerOpen(false);
  };

  // Thêm sản phẩm thủ công (không có trong kho)
  const handleAddCustomItem = () => {
    setItems((prev) => [
      ...prev,
      {
        productCode: `SP-${Date.now().toString().slice(-4)}`,
        productName: 'Sản phẩm mới',
        price: 100000,
        quantity: 1,
      },
    ]);
  };

  // Cập nhật số lượng
  const handleUpdateQuantity = (index: number, delta: number) => {
    setItems((prev) => {
      const next = [...prev];
      const newQty = Math.max(1, next[index].quantity + delta);
      next[index].quantity = newQty;
      return next;
    });
  };

  // Cập nhật giá sản phẩm
  const handleUpdatePrice = (index: number, newPrice: number) => {
    setItems((prev) => {
      const next = [...prev];
      next[index].price = Math.max(0, newPrice);
      return next;
    });
  };

  // Xóa sản phẩm
  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Tính tổng tiền
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);
  }, [items]);

  const finalAmount = useMemo(() => {
    return Math.max(0, subtotal + (Number(shippingFee) || 0) - (Number(discountAmount) || 0));
  }, [subtotal, shippingFee, discountAmount]);

  const formatVND = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  // Xử lý tạo đơn hàng
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim()) {
      toast.error('Vui lòng nhập tên khách hàng');
      return;
    }
    if (!customerPhone.trim()) {
      toast.error('Vui lòng nhập số điện thoại');
      return;
    }
    if (items.length === 0) {
      toast.error('Đơn hàng cần có ít nhất 1 sản phẩm');
      return;
    }

    try {
      setIsSubmitting(true);

      const payload: CreateOrderPayload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim() || undefined,
        channelId: conversation?.channelId,
        conversationId: conversation?.id,
        customerId: customer?.id || conversation?.customerId,
        items: items.map((it) => ({
          productCode: it.productCode,
          productName: it.productName,
          price: it.price,
          quantity: it.quantity,
          imageUrl: it.imageUrl,
        })),
        shippingFee: Number(shippingFee) || 0,
        discountAmount: Number(discountAmount) || 0,
        paymentMethod,
        note: note.trim() || undefined,
        staffNote: staffNote.trim() || undefined,
      };

      const newOrder = await OrderService.createOrder(payload);
      toast.success(`Đã tạo đơn hàng [${newOrder.orderCode}] thành công!`);

      // Thông báo cho Sidebar cập nhật badge
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('order_updated'));
      }

      if (onOrderCreated) {
        onOrderCreated(newOrder);
      }
      onClose();
    } catch (err: any) {
      console.error('Error creating order:', err);
      toast.error(err?.response?.data?.message || err?.message || 'Không thể tạo đơn hàng');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 shadow-xs">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Tạo Đơn Hàng Mới
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 rounded-full">
                  Nhân viên chốt đơn
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Chốt đơn trực tiếp từ hội thoại chat và lưu vào danh sách đơn hàng
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Thông tin người nhận */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <User className="w-3.5 h-3.5 text-primary" />
              <span>1. Thông tin người nhận</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Họ và tên khách hàng <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="mt-1 h-9 text-xs"
                  required
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Số điện thoại người nhận <span className="text-red-500">*</span>
                </Label>
                <Input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Ví dụ: 0974122850"
                  className="mt-1 h-9 text-xs"
                  required
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Địa chỉ giao hàng
              </Label>
              <Input
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                className="mt-1 h-9 text-xs"
              />
            </div>
          </div>

          {/* Chọn sản phẩm */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Package className="w-3.5 h-3.5 text-amber-500" />
                <span>2. Danh sách sản phẩm</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsProductPickerOpen(!isProductPickerOpen)}
                  className="h-7 text-xs px-2.5 gap-1 border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Chọn từ kho
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleAddCustomItem}
                  className="h-7 text-xs px-2.5 gap-1 text-slate-500 hover:text-slate-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm tùy biến
                </Button>
              </div>
            </div>

            {/* Dropdown tìm kiếm từ kho */}
            {isProductPickerOpen && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 animate-in fade-in slide-in-from-top-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Tìm theo tên hoặc mã sản phẩm..."
                    className="pl-8 h-8 text-xs bg-white dark:bg-slate-900"
                    autoFocus
                  />
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1">
                  {loadingProducts ? (
                    <div className="text-center py-4 text-xs text-slate-400">Đang tải sản phẩm...</div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="text-center py-4 text-xs text-slate-400">Không tìm thấy sản phẩm nào</div>
                  ) : (
                    filteredProducts.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => handleAddProduct(p)}
                        className="flex items-center justify-between p-2 rounded-lg hover:bg-white dark:hover:bg-slate-900 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 cursor-pointer transition text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {p.imageUrl ? (
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="w-7 h-7 rounded object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                            />
                          ) : (
                            <div className="w-7 h-7 rounded bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500 shrink-0">
                              <Package className="w-3.5 h-3.5" />
                            </div>
                          )}
                          <div className="truncate">
                            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                              {p.name}
                            </div>
                            <div className="text-[10px] text-slate-400">Mã: {p.code}</div>
                          </div>
                        </div>
                        <div className="font-bold text-amber-600 dark:text-amber-400 shrink-0 ml-2">
                          {formatVND(p.price)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Bảng sản phẩm đã chọn */}
            {items.length === 0 ? (
              <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center text-slate-400 dark:text-slate-500">
                <Package className="w-8 h-8 mx-auto mb-1.5 opacity-40" />
                <p className="text-xs font-medium">Chưa có sản phẩm nào trong đơn hàng</p>
                <p className="text-[11px] mt-0.5">Bấm "Chọn từ kho" hoặc "Thêm tùy biến" ở trên</p>
              </div>
            ) : (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.productName}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                          <Package className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <Input
                          value={item.productName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItems((prev) => {
                              const next = [...prev];
                              next[idx].productName = val;
                              return next;
                            });
                          }}
                          className="h-7 text-xs font-semibold border-transparent hover:border-slate-200 focus:border-primary px-1.5"
                        />
                        <div className="text-[10px] text-slate-400 px-1.5">Mã: {item.productCode}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {/* Đơn giá */}
                      <div className="w-28">
                        <Input
                          type="number"
                          value={item.price}
                          onChange={(e) => handleUpdatePrice(idx, Number(e.target.value))}
                          className="h-7 text-xs text-right font-medium"
                          title="Đơn giá"
                        />
                      </div>

                      {/* Bộ chỉnh số lượng */}
                      <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden h-7">
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, -1)}
                          className="w-6 h-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateQuantity(idx, 1)}
                          className="w-6 h-full flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600"
                        >
                          +
                        </button>
                      </div>

                      {/* Thành tiền */}
                      <div className="w-24 text-right text-xs font-bold text-slate-700 dark:text-slate-200">
                        {formatVND(item.price * item.quantity)}
                      </div>

                      {/* Nút xóa */}
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Thanh toán & Phí */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="space-y-3">
              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Phương thức thanh toán
                </Label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium focus:ring-1 focus:ring-primary"
                >
                  <option value="COD">Thanh toán khi nhận hàng (COD)</option>
                  <option value="CHUYEN_KHOAN">Chuyển khoản ngân hàng</option>
                  <option value="TIEN_MAT">Tiền mặt tại quầy</option>
                </select>
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ghi chú cho khách / giao hàng
                </Label>
                <Input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
                  className="mt-1 h-8 text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ghi chú nội bộ nhân viên
                </Label>
                <Input
                  value={staffNote}
                  onChange={(e) => setStaffNote(e.target.value)}
                  placeholder="Ghi chú thêm cho bộ phận đóng gói / kế toán..."
                  className="mt-1 h-8 text-xs"
                />
              </div>
            </div>

            {/* Bảng tính tổng tiền */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Tạm tính tiền hàng:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{formatVND(subtotal)}</span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Phí vận chuyển:</span>
                <div className="w-28">
                  <Input
                    type="number"
                    value={shippingFee}
                    onChange={(e) => setShippingFee(Number(e.target.value))}
                    className="h-6 text-xs text-right bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Giảm giá / Chiết khấu:</span>
                <div className="w-28">
                  <Input
                    type="number"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(Number(e.target.value))}
                    className="h-6 text-xs text-right bg-white dark:bg-slate-900 text-red-600"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  Tổng thanh toán:
                </span>
                <span className="text-base font-extrabold text-amber-600 dark:text-amber-400">
                  {formatVND(finalAmount)}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 text-xs"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || items.length === 0}
              className="h-9 text-xs font-bold gap-1.5 bg-amber-500 hover:bg-amber-600 text-white shadow-xs"
            >
              {isSubmitting ? (
                <>Đang lưu đơn...</>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Xác nhận tạo đơn hàng
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
