'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import {
  Search, Plus, RefreshCw, ClipboardList, Settings, Pencil, Trash2,
  Wifi, FlaskConical,
} from 'lucide-react';

const channels = [
  {
    id: 47, name: 'Trang của Thiện', uid: '1231875834668747', platform: 'facebook',
    status: 'connected', aiEnabled: false, aiLevel: 'Tắt', owner: 'Chủ shop PRO', ownerRole: 'Ngại',
    avatar: 'T', color: 'bg-blue-500',
  },
  {
    id: 31, name: 'Chí Thiện', uid: '5736373487', uidSub: '58974022859', platform: 'zalo',
    status: 'connected', aiEnabled: false, aiLevel: 'Tắt', owner: 'Chủ shop PRO', ownerRole: 'Ngại',
    avatar: 'C', color: 'bg-amber-500',
  },
  {
    id: 12, name: 'Nguyen Thi Ha', uid: '8220517553009834?1', uidSub: '081360183859', platform: 'telegram',
    status: 'connected', aiEnabled: false, aiLevel: 'Tắt', owner: 'Chủ shop PRO', ownerRole: 'Ngại',
    avatar: 'N', color: 'bg-emerald-500',
  },
];

const platformInfo: Record<string, { bg: string; text: string; label: string }> = {
  zalo: { bg: 'bg-green-100', text: 'text-green-700', label: 'Zalo' },
  facebook: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'Facebook' },
  telegram: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Telegram' },
};

export default function ChannelsPage() {
  const [activeFilter, setActiveFilter] = useState('all');

  const filters = [
    { id: 'all', label: 'Tất cả', count: 3 },
    { id: 'zalo', label: 'Zalo', count: 1 },
    { id: 'facebook', label: 'Facebook', count: 1 },
    { id: 'telegram', label: 'Telegram', count: 1 },
  ];

  const filteredChannels = activeFilter === 'all'
    ? channels
    : channels.filter(c => c.platform === activeFilter);

  return (
    <>
      <Topbar title="Tài khoản kênh (Zalo · Facebook · Telegram)" />
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Tìm tên / SĐT / UID tài khoản..."
                className="w-[280px] pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 transition" />
            </div>
            <button className="px-4 py-2 rounded-lg bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5">
              <Search className="w-4 h-4" /> Tìm
            </button>
            <div className="flex gap-2">
              {filters.map(f => (
                <button key={f.id} onClick={() => setActiveFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium cursor-pointer transition border ${
                    activeFilter === f.id ? 'bg-primary-500 text-white border-primary-500' : 'bg-white text-slate-500 border-slate-200 hover:border-primary-300 hover:text-primary-500'}`}>
                  {f.label} <span className="font-bold ml-1">{f.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition cursor-pointer flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Liên kết Zalo mới
            </button>
            <button className="px-4 py-2 rounded-lg bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5">
              <Plus className="w-4 h-4" /> Liên kết Telegram
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  {['#', 'Tài khoản', 'UID', 'Trạng thái', 'AI tự động', 'Thông báo', 'Hệ thống đơn', 'Owner', 'Thao tác'].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredChannels.map((ch) => {
                  const pf = platformInfo[ch.platform];
                  return (
                    <tr key={ch.id} className="border-b border-slate-50 hover:bg-primary-50/50 transition">
                      <td className="px-4 py-3.5 text-sm text-slate-400">{ch.id}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-full ${ch.color} flex items-center justify-center text-white text-sm font-bold shrink-0`}>
                            {ch.avatar}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-sm text-slate-700">{ch.name}</span>
                              {pf && <span className={`${pf.bg} ${pf.text} text-[9px] font-semibold px-1.5 py-0.5 rounded`}>{pf.label}</span>}
                            </div>
                            {ch.uidSub && <span className="text-xs text-slate-400 mt-0.5 block">Tel: {ch.uidSub}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-500 font-mono">{ch.uid}</td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-semibold">
                          <Wifi className="w-3 h-3" /> connected
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className={`relative w-9 h-5 rounded-full cursor-pointer transition-colors ${ch.aiEnabled ? 'bg-primary-500' : 'bg-slate-200'}`}>
                            <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${ch.aiEnabled ? 'translate-x-4' : ''}`} />
                          </div>
                          <span className="text-xs text-slate-400">{ch.aiLevel}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><span className="text-slate-400">—</span></td>
                      <td className="px-4 py-3.5"><span className="text-slate-400">—</span></td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <span className="text-sm text-slate-600">→ {ch.owner}</span>
                          <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-500 text-[10px] font-bold w-fit">{ch.ownerRole}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex gap-1">
                          <button className="px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-500 text-xs font-medium hover:bg-slate-50 hover:border-primary-300 hover:text-primary-500 transition cursor-pointer">
                            Phân quyền
                          </button>
                          {ch.platform === 'zalo' && (
                            <>
                              <button className="w-7 h-7 rounded flex items-center justify-center text-emerald-500 hover:bg-emerald-50 cursor-pointer" title="Đồng bộ"><RefreshCw className="w-3.5 h-3.5" /></button>
                              <button className="w-7 h-7 rounded flex items-center justify-center text-blue-500 hover:bg-blue-50 cursor-pointer" title="Danh bạ"><ClipboardList className="w-3.5 h-3.5" /></button>
                            </>
                          )}
                          {ch.platform === 'telegram' && (
                            <button className="px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-500 text-xs font-medium hover:bg-slate-50 transition cursor-pointer flex items-center gap-1">
                              <FlaskConical className="w-3 h-3" /> Test
                            </button>
                          )}
                          <button className="w-7 h-7 rounded flex items-center justify-center text-primary-500 hover:bg-primary-50 cursor-pointer" title="Cài đặt"><Settings className="w-3.5 h-3.5" /></button>
                          <button className="w-7 h-7 rounded flex items-center justify-center text-amber-500 hover:bg-amber-50 cursor-pointer" title="Đổi tên"><Pencil className="w-3.5 h-3.5" /></button>
                          <button className="w-7 h-7 rounded flex items-center justify-center text-red-500 hover:bg-red-50 cursor-pointer" title="Xóa"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
