'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { CustomerService, Customer } from '@/services/customer.service';
import {
  Search, Users, MessageCircle, FileText, Eye, Filter, Save,
  ChevronLeft, ChevronRight, Plus, UserPlus, Tag, Check, Layers,
} from 'lucide-react';

const pipelineStageFilters = [
  { id: 'all', label: 'Tất cả', count: 21, color: 'bg-primary-500 text-white' },
  { id: 'new', label: 'Mới', count: 15, dot: 'bg-blue-500' },
  { id: 'contacted', label: 'Đã liên hệ', count: 2, dot: 'bg-violet-500' },
  { id: 'interested', label: 'Quan tâm', count: 2, dot: 'bg-amber-500' },
  { id: 'quoted', label: 'Đã báo giá', count: 1, dot: 'bg-orange-500' },
  { id: 'closed', label: 'Đã chốt', count: 1, dot: 'bg-emerald-500' },
  { id: 'lost', label: 'Mất', count: 0, dot: 'bg-red-500' },
];

const accountBadges = [
  { id: 'all', name: 'Tất cả TK', count: null },
  { id: 'acc-1', name: 'Chí Thiện 🔥', count: 15, avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-2', name: 'Nguyen Thi Ha', count: 5, avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-3', name: 'Trang của Thiện', count: 1, avatar: 'T', color: 'bg-blue-500' },
];

const sourcePill: Record<string, { bg: string; text: string; label: string }> = {
  telegram: { bg: 'bg-sky-500 text-white', text: 'Telegram', label: 'Telegram' },
  zalo: { bg: 'bg-blue-600 text-white', text: 'Zalo', label: 'Zalo' },
  facebook: { bg: 'bg-indigo-600 text-white', text: 'Facebook', label: 'Facebook' },
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState('all');
  const [selectedAccount, setSelectedAccount] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const res = await CustomerService.getCustomers();
        setCustomers(res.customers);
      } catch (err) {
        console.error('Failed to load customers', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Filter customers by stage & account & search query
  const filteredCustomers = customers.filter((c) => {
    if (selectedStage !== 'all' && c.pipelineStage !== selectedStage) return false;
    if (selectedAccount !== 'all') {
      const accObj = accountBadges.find((a) => a.id === selectedAccount);
      if (accObj && !c.accountName.includes(accObj.name.replace(' 🔥', ''))) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q));
    }
    return true;
  });

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredCustomers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCustomers.map((c) => c.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  return (
    <>
      <Topbar title="Quản lý khách hàng" />
      <div className="flex-1 overflow-y-auto p-5 space-y-4 select-none bg-slate-50/50">
        {/* Notice Header Banner */}
        <div className="bg-blue-50/70 border border-blue-100/90 rounded-2xl p-3.5 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-slate-800">Khách hàng</span>
                <span className="text-xs text-slate-500 font-semibold">
                  Tổng {filteredCustomers.length} KH — KH tự xuất hiện khi nhắn vào lần đầu
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                💡 Click thẳng vào Pipeline / Nhãn / NV để sửa nhanh
              </p>
            </div>
          </div>
        </div>

        {/* Pipeline Stage Filter Tabs (Row 1) */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {pipelineStageFilters.map((tab) => {
            const isSelected = selectedStage === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedStage(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  isSelected
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                {tab.dot && <span className={`w-2 h-2 rounded-full ${tab.dot}`} />}
                <span>{tab.label}</span>
                <span
                  className={`min-w-[18px] h-4.5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Channel / Account Badges (Row 2) */}
        <div className="flex items-center gap-2 flex-wrap">
          {accountBadges.map((acc) => {
            const isSelected = selectedAccount === acc.id;
            return (
              <button
                key={acc.id}
                onClick={() => setSelectedAccount(acc.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {acc.avatar ? (
                  <div
                    className={`w-5 h-5 rounded-full ${acc.color} flex items-center justify-center text-white text-[10px] font-extrabold`}
                  >
                    {acc.avatar}
                  </div>
                ) : (
                  <Layers className="w-4 h-4 text-slate-400" />
                )}
                <span>{acc.name}</span>
                {acc.count !== null && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {acc.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search, Filter Bar & Segment Tag */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-1 min-w-[300px]">
              <div className="relative flex-1 max-w-[420px]">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên hoặc số điện thoại..."
                  className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition bg-slate-50/50"
                />
              </div>

              {/* Tag filter selector */}
              <div className="relative">
                <button className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer transition">
                  <Tag className="w-3.5 h-3.5 text-amber-500" />
                  <span>Tất cả nhãn</span>
                </button>
              </div>

              <button className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs">
                <Filter className="w-3.5 h-3.5" /> Lọc
              </button>
            </div>

            {/* Save Segment button */}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-400" /> Đối tượng: Khách VIP (0)
              </span>
              <button className="px-3.5 py-1.5 rounded-xl border border-primary-300 text-primary-600 bg-primary-50 text-xs font-bold hover:bg-primary-500 hover:text-white transition cursor-pointer flex items-center gap-1.5 shadow-2xs">
                <Save className="w-3.5 h-3.5" /> Lưu đối tượng
              </button>
            </div>
          </div>
        </div>

        {/* Customer Data Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1000px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === filteredCustomers.length && filteredCustomers.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                    />
                  </th>
                  <th className="py-3 px-4 min-w-[200px]">KHÁCH HÀNG</th>
                  <th className="py-3 px-4">NGUỒN</th>
                  <th className="py-3 px-4">PIPELINE</th>
                  <th className="py-3 px-4">NHÃN</th>
                  <th className="py-3 px-4 min-w-[150px]">TÀI KHOẢN · NV</th>
                  <th className="py-3 px-4">NGÀY TẠO</th>
                  <th className="py-3 px-4 text-right pr-6">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                      Đang tải danh sách khách hàng...
                    </td>
                  </tr>
                ) : filteredCustomers.length > 0 ? (
                  filteredCustomers.map((cust) => {
                    const isSelected = selectedIds.includes(cust.id);
                    const sourceInfo = sourcePill[cust.source] || sourcePill.telegram;

                    return (
                      <tr
                        key={cust.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isSelected ? 'bg-primary-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectRow(cust.id)}
                            className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-400 cursor-pointer"
                          />
                        </td>

                        {/* Customer Info */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-9 h-9 rounded-full ${
                                cust.color || 'bg-primary-500'
                              } flex items-center justify-center text-white font-extrabold text-xs shrink-0 shadow-2xs`}
                            >
                              {cust.avatar || cust.name.charAt(0)}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-slate-800 truncate">{cust.name}</span>
                                {cust.tagBadge && (
                                  <span className="px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold border border-slate-200">
                                    {cust.tagBadge}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {cust.phone || 'Chưa có SĐT'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Source */}
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase ${sourceInfo.bg}`}
                          >
                            {sourceInfo.label}
                          </span>
                        </td>

                        {/* Pipeline Stage */}
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-block cursor-pointer hover:opacity-90 transition ${cust.pipelineStageColor}`}
                          >
                            {cust.pipelineStageLabel}
                          </span>
                        </td>

                        {/* Tags */}
                        <td className="py-3 px-4">
                          {cust.tags && cust.tags.length > 0 ? (
                            <div className="flex gap-1 flex-wrap">
                              {cust.tags.map((t, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <button className="text-slate-400 hover:text-primary-500 text-[11px] font-semibold flex items-center gap-0.5 cursor-pointer">
                              + Thêm nhãn
                            </button>
                          )}
                        </td>

                        {/* Account / Assigned Staff */}
                        <td className="py-3 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-700">{cust.accountName}</span>
                            <button className="text-[11px] text-slate-400 hover:text-primary-500 font-semibold text-left cursor-pointer">
                              + Gán NV
                            </button>
                          </div>
                        </td>

                        {/* Created Date */}
                        <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                          {cust.createdAt}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => (window.location.href = '/dashboard/inbox')}
                              className="w-8 h-8 rounded-lg bg-primary-500 text-white flex items-center justify-center hover:bg-primary-600 transition cursor-pointer shadow-2xs"
                              title="Mở nhắn tin"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                            <button
                              className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer"
                              title="Ghi chú"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                            <button
                              className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer"
                              title="Xem chi tiết"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                      Không tìm thấy khách hàng phù hợp.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50">
            <span className="text-xs text-slate-500 font-medium">
              {filteredCustomers.length} khách hàng · trang 1/2
            </span>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                <span>Hiện</span>
                <select className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none">
                  <option value="20">20</option>
                  <option value="50">50</option>
                  <option value="100">100</option>
                </select>
                <span>/ trang</span>
              </div>

              <div className="flex items-center gap-1">
                <button className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-400 hover:bg-slate-50 cursor-pointer disabled:opacity-50">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button className="w-7 h-7 rounded-lg bg-primary-500 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                  1
                </button>
                <button className="w-7 h-7 rounded-lg border border-slate-200 bg-white font-bold text-xs flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer">
                  2
                </button>
                <button className="w-7 h-7 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
