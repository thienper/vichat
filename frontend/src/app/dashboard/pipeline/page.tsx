'use client';

import React, { useState } from 'react';
import Topbar from '@/components/layout/Topbar';
import { Search, MessageCircle, Eye, ClipboardList, GripVertical } from 'lucide-react';

interface CustomerCard {
  id: string;
  name: string;
  status: string;
  avatar?: string;
  color: string;
}

interface StageColumn {
  id: string;
  name: string;
  color: string;
  dotColor: string;
  countBg: string;
  customers: CustomerCard[];
}

const initialStages: StageColumn[] = [
  {
    id: 'new',
    name: 'Mới',
    color: 'border-t-blue-500',
    dotColor: 'bg-blue-500',
    countBg: 'bg-blue-50 text-blue-600',
    customers: [
      { id: 'c-1', name: 'Nguyễn Thị Kim Linh', status: 'Chưa định giá', color: 'bg-pink-500' },
      { id: 'c-2', name: 'Nguyễn Thanh Nhàn', status: 'Chưa định giá', color: 'bg-violet-500' },
      { id: 'c-3', name: 'Quỳnh Hương', status: 'Chưa định giá', color: 'bg-emerald-500' },
      { id: 'c-4', name: 'Nghiêm Chí Thiện', status: 'Chưa định giá', color: 'bg-amber-500' },
      { id: 'c-5', name: 'Anh My', status: 'Chưa định giá', color: 'bg-blue-500' },
      { id: 'c-6', name: 'Hạ Vy', status: 'Chưa định giá', color: 'bg-red-500' },
    ],
  },
  {
    id: 'contacted',
    name: 'Đã liên hệ',
    color: 'border-t-violet-500',
    dotColor: 'bg-violet-500',
    countBg: 'bg-violet-50 text-violet-600',
    customers: [
      { id: 'c-7', name: 'Chí Thiện', status: 'Chưa định giá', avatar: 'C', color: 'bg-amber-500' },
    ],
  },
  {
    id: 'interested',
    name: 'Quan tâm',
    color: 'border-t-amber-500',
    dotColor: 'bg-amber-500',
    countBg: 'bg-amber-50 text-amber-600',
    customers: [
      { id: 'c-8', name: 'Thanh Dinh', status: 'Chưa định giá', avatar: 'T', color: 'bg-violet-500' },
      { id: 'c-9', name: 'Ngọc Hân', status: 'Chưa định giá', color: 'bg-emerald-500' },
    ],
  },
  {
    id: 'quoted',
    name: 'Đã báo giá',
    color: 'border-t-orange-500',
    dotColor: 'bg-orange-500',
    countBg: 'bg-orange-50 text-orange-600',
    customers: [
      { id: 'c-10', name: 'Nguyễn Thành', status: 'Chưa định giá', avatar: 'N', color: 'bg-blue-500' },
    ],
  },
  {
    id: 'closed',
    name: 'Đã chốt',
    color: 'border-t-emerald-500',
    dotColor: 'bg-emerald-500',
    countBg: 'bg-emerald-50 text-emerald-600',
    customers: [
      { id: 'c-11', name: 'Nguyen Tien Dung', status: 'Chưa định giá', avatar: 'N', color: 'bg-emerald-500' },
    ],
  },
  {
    id: 'lost',
    name: 'Mất',
    color: 'border-t-red-500',
    dotColor: 'bg-red-500',
    countBg: 'bg-red-50 text-red-600',
    customers: [],
  },
];

const staffTabs = [
  { name: 'Tất cả TK', count: null },
  { name: 'Nguyen Thi Ha', count: 5 },
  { name: 'Trang của Thiện', count: 1 },
  { name: 'Chí Thiện', count: 15 },
];

export default function PipelinePage() {
  const [stages, setStages] = useState<StageColumn[]>(initialStages);
  const [activeStaff, setActiveStaff] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  // Drag and drop states
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [draggedFromStageId, setDraggedFromStageId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  // Drag Handlers
  const handleDragStart = (e: React.DragEvent, cardId: string, fromStageId: string) => {
    setDraggedCardId(cardId);
    setDraggedFromStageId(fromStageId);
    e.dataTransfer.setData('text/plain', JSON.stringify({ cardId, fromStageId }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStageId !== stageId) {
      setDragOverStageId(stageId);
    }
  };

  const handleDragLeave = (e: React.DragEvent, stageId: string) => {
    // Only clear if leaving the main stage container
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (
      e.clientX <= rect.left ||
      e.clientX >= rect.right ||
      e.clientY <= rect.top ||
      e.clientY >= rect.bottom
    ) {
      if (dragOverStageId === stageId) {
        setDragOverStageId(null);
      }
    }
  };

  const handleDrop = (e: React.DragEvent, targetStageId: string) => {
    e.preventDefault();
    setDragOverStageId(null);

    if (!draggedCardId || !draggedFromStageId || draggedFromStageId === targetStageId) {
      setDraggedCardId(null);
      setDraggedFromStageId(null);
      return;
    }

    setStages((prevStages) => {
      let cardToMove: CustomerCard | undefined;

      // Remove from source stage
      const newStages = prevStages.map((stage) => {
        if (stage.id === draggedFromStageId) {
          const filtered = stage.customers.filter((c) => {
            if (c.id === draggedCardId) {
              cardToMove = c;
              return false;
            }
            return true;
          });
          return { ...stage, customers: filtered };
        }
        return stage;
      });

      // Add to target stage
      if (cardToMove) {
        return newStages.map((stage) => {
          if (stage.id === targetStageId) {
            return { ...stage, customers: [...stage.customers, cardToMove!] };
          }
          return stage;
        });
      }

      return prevStages;
    });

    setDraggedCardId(null);
    setDraggedFromStageId(null);
  };

  const handleDragEnd = () => {
    setDraggedCardId(null);
    setDraggedFromStageId(null);
    setDragOverStageId(null);
  };

  return (
    <>
      <Topbar title="Pipeline khách hàng" />
      <div className="flex flex-col h-[calc(100vh-56px)] overflow-hidden p-6 pb-0 select-none">
        {/* Toolbar */}
        <div className="flex items-center justify-between mb-3 shrink-0">
          <div className="flex gap-2">
            {staffTabs.map((tab, idx) => (
              <button
                key={idx}
                onClick={() => setActiveStaff(idx)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition border ${
                  activeStaff === idx
                    ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300 hover:text-primary-500'
                }`}
              >
                {tab.name}
                {tab.count !== null && <span className="ml-1 opacity-80">· {tab.count}</span>}
              </button>
            ))}
          </div>
          <button className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition cursor-pointer flex items-center gap-2 shadow-xs">
            <ClipboardList className="w-4 h-4" /> Gán KH từ nội dung chat
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 mb-4 shrink-0">
          <div className="relative max-w-[360px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm khách trên bảng (tên / SĐT)..."
              className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs font-medium focus:border-primary-400 focus:ring-2 focus:ring-primary-100 outline-none transition bg-white"
            />
          </div>
          <button className="px-3.5 py-1.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer flex items-center gap-1.5 shadow-xs">
            <Search className="w-3.5 h-3.5" /> Tìm
          </button>
          <span className="text-xs text-slate-400 ml-2">Bỏ tên/SĐT bấm Tìm để lọc thẻ.</span>
        </div>

        {/* Kanban Board Container */}
        <div className="flex gap-3.5 flex-1 overflow-x-auto pb-4 items-start">
          {stages.map((stage) => {
            const filteredCustomers = stage.customers.filter((c) =>
              searchQuery ? c.name.toLowerCase().includes(searchQuery.toLowerCase()) : true,
            );
            const isTargetHover = dragOverStageId === stage.id;

            return (
              <div
                key={stage.id}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={(e) => handleDragLeave(e, stage.id)}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`min-w-[240px] flex-1 flex flex-col max-h-full rounded-2xl transition-all duration-150 ${
                  isTargetHover
                    ? 'ring-2 ring-primary-500 shadow-lg scale-[1.01]'
                    : ''
                }`}
              >
                {/* Stage Header */}
                <div
                  className={`flex items-center justify-between px-4 py-3 bg-white rounded-t-2xl border border-slate-200 border-t-4 ${stage.color} border-b-0 shadow-xs`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${stage.dotColor}`} />
                    <span className="font-bold text-xs text-slate-800">{stage.name}</span>
                  </div>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${stage.countBg}`}>
                    {filteredCustomers.length}
                  </span>
                </div>

                {/* Column Droppable Area */}
                <div
                  className={`flex-1 overflow-y-auto border border-slate-200 border-t-0 rounded-b-2xl p-2.5 space-y-2.5 transition-colors ${
                    isTargetHover
                      ? 'bg-primary-50/60 border-primary-300'
                      : 'bg-slate-50/70'
                  }`}
                  style={{ minHeight: '380px' }}
                >
                  {filteredCustomers.length > 0 ? (
                    filteredCustomers.map((customer) => {
                      const isBeingDragged = draggedCardId === customer.id;

                      return (
                        <div
                          key={customer.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, customer.id, stage.id)}
                          onDragEnd={handleDragEnd}
                          className={`bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-xs cursor-grab active:cursor-grabbing hover:shadow-md hover:border-primary-300 transition-all group ${
                            isBeingDragged ? 'opacity-30 scale-95 border-dashed border-primary-500' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2 mb-1">
                              {customer.avatar ? (
                                <div
                                  className={`w-7 h-7 rounded-full ${customer.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0 shadow-2xs`}
                                >
                                  {customer.avatar}
                                </div>
                              ) : null}
                              <span className="font-bold text-xs text-slate-800 leading-tight">
                                {customer.name}
                              </span>
                            </div>
                            <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-400 transition" />
                          </div>

                          <span className="text-[11px] text-slate-400 block font-medium">
                            {customer.status}
                          </span>

                          <div className="flex gap-2 pt-2">
                            <button
                              onClick={() => (window.location.href = '/dashboard/inbox')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-bold hover:bg-emerald-600 transition cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <MessageCircle className="w-3 h-3" /> Chat
                            </button>
                            <button className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[11px] font-semibold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1">
                              <Eye className="w-3 h-3 text-slate-400" /> Xem
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div
                      className={`flex flex-col items-center justify-center min-h-[140px] border-2 border-dashed rounded-xl transition ${
                        isTargetHover
                          ? 'border-primary-400 bg-primary-50/50 text-primary-600 font-bold'
                          : 'border-slate-200 bg-white/60 text-slate-400'
                      }`}
                    >
                      <span className="text-xs font-semibold">
                        {isTargetHover ? 'Thả thẻ vào đây' : 'Kéo thẻ vào đây'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
