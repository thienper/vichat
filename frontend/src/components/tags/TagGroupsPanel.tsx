'use client';

import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
  X,
  Loader2,
  Tag as TagIcon,
} from 'lucide-react';
import TagColorPicker from './TagColorPicker';
import type { TagGroup } from '../../types/tag';

interface TagGroupsPanelProps {
  groups: TagGroup[];
  canManage: boolean;
  submitting?: boolean;
  onCreate: (payload: { name: string; color: string }) => Promise<void>;
  onRename: (id: number, payload: { name?: string; color?: string }) => Promise<void>;
  onReorder: (id: number, direction: 'up' | 'down') => Promise<void>;
  onDelete: (id: number) => void;
}

/**
 * TagGroupsPanel — UI CRUD cho TagGroup.
 * - Header + inline create row (ẩn với Staff).
 * - Vertical card list sắp theo `position` ASC.
 * - Rename inline, reorder up/down, delete (ConfirmModal drive từ page).
 */
export default function TagGroupsPanel({
  groups,
  canManage,
  submitting = false,
  onCreate,
  onRename,
  onReorder,
  onDelete,
}: TagGroupsPanelProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#6366F1');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#6366F1');

  const sortedGroups = [...groups].sort((a, b) => a.position - b.position);

  const resetCreate = () => {
    setShowCreate(false);
    setNewName('');
    setNewColor('#6366F1');
  };

  const handleSubmitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await onCreate({ name: newName.trim(), color: newColor });
      resetCreate();
    } catch {
      // toast handled at page
    }
  };

  const startEdit = (g: TagGroup) => {
    setEditingId(g.id);
    setEditName(g.name);
    setEditColor(g.color || '#6366F1');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditColor('#6366F1');
  };

  const submitEdit = async (id: number) => {
    if (!editName.trim()) return;
    try {
      await onRename(id, { name: editName.trim(), color: editColor });
      cancelEdit();
    } catch {
      // toast handled at page
    }
  };

  return (
    <div className="space-y-3">
      {/* Header + create trigger */}
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
          <TagIcon className="w-4 h-4 text-primary-500" />
          <span>Nhóm nhãn ({groups.length})</span>
        </h4>
        {canManage && !showCreate ? (
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Tạo nhóm
          </button>
        ) : null}
      </div>

      {/* Inline create form */}
      {canManage && showCreate ? (
        <form
          onSubmit={handleSubmitCreate}
          className="bg-slate-50/60 border border-slate-200 rounded-2xl p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                Tên nhóm
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="VD: Khách VIP, Quan tâm..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetCreate}
                disabled={submitting}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer disabled:opacity-60"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                Lưu
              </button>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">
              Màu nhóm
            </label>
            <TagColorPicker value={newColor} onChange={setNewColor} />
          </div>
        </form>
      ) : null}

      {/* Empty state */}
      {sortedGroups.length === 0 ? (
        <div className="py-12 text-center text-slate-400">
          <TagIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
          <p className="text-xs font-bold">
            Chưa có nhóm nhãn nào.
          </p>
          <p className="text-[11px] mt-1">
            {canManage
              ? 'Bấm "Tạo nhóm" để phân loại nhãn theo nhóm.'
              : 'Liên hệ Quản lý để được tạo nhóm.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedGroups.map((g, idx) => {
            const isEditing = editingId === g.id;
            const isFirst = idx === 0;
            const isLast = idx === sortedGroups.length - 1;
            const groupColor = g.color || '#94a3b8';

            if (isEditing) {
              return (
                <div
                  key={g.id}
                  className="bg-blue-50/40 border border-primary-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">
                        Đổi tên
                      </label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100 transition"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                      >
                        Huỷ
                      </button>
                      <button
                        type="button"
                        onClick={() => submitEdit(g.id)}
                        disabled={submitting}
                        className="px-4 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        Lưu
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Đổi màu
                    </label>
                    <TagColorPicker value={editColor} onChange={setEditColor} />
                  </div>
                </div>
              );
            }

            return (
              <div
                key={g.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 hover:border-slate-300 transition flex items-center gap-3"
              >
                {/* Color swatch */}
                <div
                  className="w-10 h-10 rounded-xl shrink-0 shadow-2xs border border-slate-200"
                  style={{ backgroundColor: groupColor }}
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-800 truncate">
                    {g.name}
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                    {g.tagCount} nhãn · vị trí {g.position + 1}
                  </p>
                </div>

                {/* Actions */}
                {canManage ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onReorder(g.id, 'up')}
                      disabled={isFirst || submitting}
                      title="Lên"
                      className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition cursor-pointer flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder(g.id, 'down')}
                      disabled={isLast || submitting}
                      title="Xuống"
                      className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 transition cursor-pointer flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(g)}
                      title="Đổi tên"
                      className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer flex items-center justify-center"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(g.id)}
                      title="Xoá nhóm"
                      className="w-8 h-8 rounded-lg bg-red-600 hover:bg-red-700 text-white transition cursor-pointer flex items-center justify-center shadow-sm shadow-red-600/20"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
