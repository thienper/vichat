'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { OrderDestinationService, OrderEndpoint } from '@/services/order-destination.service';
import {
  Building2, Plus, ArrowLeft, Check, X, ShieldAlert, Key, Database,
  FileText, Link2, Info, CheckCircle2, Play, Trash2, Edit3, Globe,
} from 'lucide-react';

export default function OrderDestinationSettingsPage() {
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list');
  const [endpoints, setEndpoints] = useState<OrderEndpoint[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [destinationType, setDestinationType] = useState('crm');
  const [systemName, setSystemName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [orderPath, setOrderPath] = useState('/orders');
  const [productPath, setProductPath] = useState('/products');
  const [bankPath, setBankPath] = useState('/banks');
  const [authType, setAuthType] = useState('apiKey');
  const [headerName, setHeaderName] = useState('X-Api-Key');
  const [headerValue, setHeaderValue] = useState('');
  const [connectionString, setConnectionString] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [showInternalNotesInForm, setShowInternalNotesInForm] = useState(true);

  // Form Field Visibility Checkboxes
  const [showHcmCheckbox, setShowHcmCheckbox] = useState(false);
  const [showSameDayInstall, setShowSameDayInstall] = useState(false);
  const [showSecondaryPhone, setShowSecondaryPhone] = useState(false);
  const [showPaymentSection, setShowPaymentSection] = useState(false);
  const [sqlSchema, setSqlSchema] = useState('lock');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await OrderDestinationService.getEndpoints();
        setEndpoints(data);
      } catch (err) {
        console.error('Failed to load order endpoints', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!systemName.trim() || !baseUrl.trim()) return;

    try {
      const created = await OrderDestinationService.createEndpoint({
        name: systemName,
        baseUrl,
        authType,
      });
      setEndpoints([...endpoints, created]);
      setViewMode('list');
      // Reset form
      setSystemName('');
      setBaseUrl('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <Topbar title="Hệ thống đơn hàng đích" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* ================= VIEW 1: LIST VIEW (IMAGE 1) ================= */}
        {viewMode === 'list' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Notice Subtext Header Banner */}
            <div className="text-xs text-slate-500 font-medium leading-relaxed bg-blue-50/70 p-4 rounded-2xl border border-blue-100 shadow-2xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary-500 shrink-0" />
                <span>
                  <strong>Hệ thống đơn hàng đích:</strong> Cấu hình các website/CRM nhận đơn của shop bạn. Mỗi tài khoản Zalo có thể link tới 1 hệ thống đích. Khi nhân viên/AI tạo đơn từ chat ➔ VieChat đẩy đơn tới endpoint này.
                </span>
              </div>
            </div>

            {/* Primary Action Button */}
            <div className="flex justify-end">
              <button
                onClick={() => setViewMode('create')}
                className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Thêm endpoint mới
              </button>
            </div>

            {/* Endpoints Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[750px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN</th>
                      <th className="py-2.5 px-4">BASE URL</th>
                      <th className="py-2.5 px-4">AUTH</th>
                      <th className="py-2.5 px-4">ĐANG DÙNG</th>
                      <th className="py-2.5 px-4">ĐƠN ĐÃ TẠO</th>
                      <th className="py-2.5 px-4">TRẠNG THÁI</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {endpoints.length > 0 ? (
                      endpoints.map((ep) => (
                        <tr key={ep.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 font-bold text-slate-800">{ep.name}</td>
                          <td className="py-3.5 px-4 font-mono text-blue-600 font-semibold">{ep.baseUrl}</td>
                          <td className="py-3.5 px-4 text-slate-600">{ep.authType}</td>
                          <td className="py-3.5 px-4">
                            {ep.isDefault ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-primary-600 font-bold text-[10px]">
                                Mặc định
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{ep.ordersCreatedCount} đơn</td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              {ep.status === 'active' ? 'Hoạt động' : 'Tắt'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right pr-6 space-x-2">
                            <button className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button className="p-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có endpoint nào — bấm <strong>+ Thêm endpoint mới</strong>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= VIEW 2: FORM CREATE VIEW (IMAGE 2) ================= */}
        {viewMode === 'create' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Top Back Link */}
            <button
              onClick={() => setViewMode('list')}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" /> Danh sách
            </button>

            <h3 className="font-extrabold text-base text-slate-800">Thêm endpoint mới</h3>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Form Fields (8 Cols) */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                <form onSubmit={handleCreateEndpoint} className="space-y-5">
                  {/* Destination Type */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Loại đích đến *</label>
                    <select
                      value={destinationType}
                      onChange={(e) => setDestinationType(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="crm">CRM / Website (POST JSON) — đẩy đơn sang web của bạn</option>
                      <option value="gsheet">Google Sheet (ghi thẳng vào bảng tính — không lập trình)</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      CRM: đẩy đơn sang backend có sẵn. Google Sheet: đơn ghi thẳng vào bảng tính, không cần lập trình.
                    </span>
                  </div>

                  {/* System Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Tên hệ thống *</label>
                    <input
                      type="text"
                      required
                      value={systemName}
                      onChange={(e) => setSystemName(e.target.value)}
                      placeholder="vd: Website bán hàng"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Tên dễ nhớ cho admin (không phải URL)
                    </span>
                  </div>

                  {/* Base URL */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Base URL *</label>
                    <input
                      type="text"
                      required
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      placeholder="https://shop-cua-ban.com/api"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Không có dấu / cuối. CRM sẽ ghép thêm path bên dưới.
                    </span>
                  </div>

                  {/* Order Path & Product Path Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Path tạo đơn</label>
                      <input
                        type="text"
                        value={orderPath}
                        onChange={(e) => setOrderPath(e.target.value)}
                        placeholder="/orders"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        POST &#123;baseUrl&#125;&#123;path&#125; với JSON body
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Path danh sách SP <span className="font-normal text-slate-400">(tuỳ chọn)</span></label>
                      <input
                        type="text"
                        value={productPath}
                        onChange={(e) => setProductPath(e.target.value)}
                        placeholder="/products"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        GET — để CRM fetch SP cho dropdown picker
                      </span>
                    </div>
                  </div>

                  {/* Bank Path */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Path danh sách TK ngân hàng <span className="font-normal text-slate-400">(tuỳ chọn)</span></label>
                    <input
                      type="text"
                      value={bankPath}
                      onChange={(e) => setBankPath(e.target.value)}
                      placeholder="/banks"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      GET — để CRM dropdown chọn TK chuyển khoản khi tạo đơn. Để trống = ẩn dropdown.
                    </span>
                  </div>

                  {/* Section: 🔑 Xác thực */}
                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      🔑 Xác thực
                    </h4>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 block">Loại xác thực</label>
                      <select
                        value={authType}
                        onChange={(e) => setAuthType(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="apiKey">API Key (custom header)</option>
                        <option value="bearer">Bearer Token</option>
                        <option value="basic">Basic Auth</option>
                      </select>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 block">Tên header <span className="font-normal text-slate-400">(chỉ cho ApiKey)</span></label>
                          <input
                            type="text"
                            value={headerName}
                            onChange={(e) => setHeaderName(e.target.value)}
                            placeholder="X-Api-Key"
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 block">Giá trị <span className="font-normal text-slate-400">(key/token/user:pass)</span></label>
                          <input
                            type="password"
                            value={headerValue}
                            onChange={(e) => setHeaderValue(e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none bg-slate-50/50"
                          />
                          <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                            Mã hoá AES-256 trước khi lưu DB. Không hiển thị lại sau khi save.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section: 💾 DB sản phẩm (để đồng bộ giá) */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      💾 DB sản phẩm <span className="font-normal text-slate-500">(để đồng bộ giá)</span>
                    </h4>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">
                        SQL Server Connection String <span className="font-normal text-slate-400">(tuỳ chọn)</span>
                      </label>
                      <input
                        type="text"
                        value={connectionString}
                        onChange={(e) => setConnectionString(e.target.value)}
                        placeholder="Data Source=...;Initial Catalog=...;User ID=...;Password=..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        Conn string thuần (không phải EDMX). Mã hoá AES-256 trước khi lưu DB. Nút "Đồng bộ giá" trong trang SP nối bắt sẻ query bảng <code className="text-slate-700 bg-slate-100 px-1 font-bold">PProduct</code> qua conn này.
                      </span>
                    </div>
                  </div>

                  {/* Section: Ghi chú nội bộ */}
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-700 block">Ghi chú nội bộ</label>
                    <textarea
                      rows={3}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  {/* General Checkboxes */}
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-primary-500"
                      />
                      <span>Active — cho phép gọi endpoint này</span>
                    </label>

                    <div className="pl-6.5 space-y-0.5">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                        <input
                          type="checkbox"
                          checked={showInternalNotesInForm}
                          onChange={(e) => setShowInternalNotesInForm(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-primary-500"
                        />
                        <span>Hiện ô "Ghi chú nội bộ" trong form tạo đơn</span>
                      </label>
                      <span className="text-[11px] text-slate-400 block font-medium">
                        Tắt nếu shop ít dùng ghi chú nội bộ (vd lắp đặt nhanh chuẩn). Bật cho shop hay có note đặc biệt (vd két sắt cần xác nhận trước khi giao).
                      </span>
                    </div>
                  </div>

                  {/* Section: 📝 Form tạo đơn — hiện/ẩn field */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <h4 className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                      📝 Form tạo đơn — hiện/ẩn field
                    </h4>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Chọn các field xuất hiện trong form "📝 Tạo đơn" cho endpoint này. Mỗi field đều tuỳ chọn — đơn vẫn tạo được dù ẩn.
                    </p>

                    <div className="space-y-3 pl-2">
                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showHcmCheckbox}
                            onChange={(e) => setShowHcmCheckbox(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện checkbox "Đơn ở Hồ Chí Minh"</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật cho shop giao 2 miền khác giá (vd khoá cửa). Tắt nếu toàn quốc 1 giá.
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showSameDayInstall}
                            onChange={(e) => setShowSameDayInstall(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện checkbox "Lắp luôn (trong ngày)"</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật cho shop lắp đặt nhanh trong ngày. Tắt nếu luôn giao/lắp theo hẹn (vd két sắt).
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showSecondaryPhone}
                            onChange={(e) => setShowSecondaryPhone(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện ô "SĐT phụ"</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật khi KH hay có người trung gian nhận hàng (vd két sắt).
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                          <input
                            type="checkbox"
                            checked={showPaymentSection}
                            onChange={(e) => setShowPaymentSection(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500"
                          />
                          <span>Hiện section "Thanh toán" (đặt cọc / PTTT / COD / VAT 8%)</span>
                        </label>
                        <span className="text-[11px] text-slate-400 block pl-6 font-medium">
                          Bật cho shop có đặt cọc + COD + VAT (vd két sắt). Tắt cho đơn giản (khoá cửa).
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Schema cột SQL khi "Đồng bộ giá DB" */}
                  <div className="space-y-1 pt-2 border-t border-slate-100">
                    <label className="text-xs font-bold text-slate-700 block">Schema cột SQL khi "Đồng bộ giá DB"</label>
                    <select
                      value={sqlSchema}
                      onChange={(e) => setSqlSchema(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="lock">Khoá cửa — ChatLieu, M+ (vân tay/mặt mã/face...)</option>
                      <option value="core">Core — mặc định chung</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Quyết định cột nào query từ bảng <code className="text-slate-700 font-bold bg-slate-100 px-1">PProduct</code>. Chọn "Core" nếu DB của bạn không có các cột đặc thù của khoá cửa/két sắt.
                    </span>
                  </div>

                  {/* Submit Action Buttons */}
                  <div className="flex items-center gap-3 pt-3">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Tạo endpoint
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                    >
                      Huỷ
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Column: Guidance Sidebar (4 Cols - Image 2) */}
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Info className="w-4 h-4 text-primary-500" /> Hướng dẫn nhanh
                </h4>

                <div className="space-y-3 text-xs text-slate-700 leading-relaxed font-medium">
                  <div>
                    <strong>1. Cấu hình endpoint</strong> — nhập URL + auth của hệ thống đích (website/CRM của bạn).
                  </div>
                  <div>
                    <strong>2. Test ping</strong> — sau khi save, bấm "Test" ở danh sách để verify URL + auth chạy.
                  </div>
                  <div>
                    <strong>3. Link Zalo account</strong> — vào trang Tài khoản Zalo, chọn endpoint cho từng acc.
                  </div>
                  <div>
                    <strong>4. Tạo đơn</strong> — trong chat: bấm "📝 Tạo đơn" ➔ form pre-fill ➔ confirm ➔ CRM POST sang đích.
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 leading-relaxed font-medium pt-3">
                  Phía hệ thống đích cần có sẵn một endpoint nhận POST JSON. Nếu website của bạn chưa có, hãy liên hệ bộ phận hỗ trợ để nhận code mẫu. Shop không có website/backend thì chọn <strong>Google Sheet</strong> ở trên — không cần lập trình.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
