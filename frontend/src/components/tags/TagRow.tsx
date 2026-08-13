'use client';

import React from 'react';
import {
  Edit3,
  Archive,
  RotateCcw,
  Trash2,
  Lock,
  FolderTree,
  Globe,
  Layers,
} from 'lucide-react';
import TagBadge from './TagBadge';
import type { Tag } from '../../types/tag';

interface TagRowProps {
  index: number;
  tag: Tag;
  canManage: boolean;
  onEdit: () => void;
  onArchive: () => void;
  onRestore: () => void;
  onHardDelete: () => void;
}

/**
 * TagRow — 1 dòng trong table admin.
 * Pure presentational. Mọi logic RBAC + disabled state đã được enforce tại đây.
 */
export default function TagRow({
  index,
  tag,
  canManage,
  onEdit,
  onArchive,
  onRestore,
  onHardDelete,
}: TagRowProps) {
  const isArchived = !!tag.archivedAt;
  const isSystem = tag.isSystem;
  const hasUsage = tag.usageCount > 0;

  return (
    <tr
      className={[
        'hover:bg-slate-50/70 transition-colors',
        isArchived ? 'bg-slate-50/40' : '',
      ].join(' ')}
    >
      {/* Index */}
      <td className="py-3.5 px-4 text-xs font-bold text-slate-400">{index}</td>

      {/* Tên nhãn */}
      <td className="py-3.5 px-4">
        <div className="flex items-center gap-2 flex-wrap">
          <TagBadge
            name={tag.name}
            color={tag.color}
            variant={isArchived ? 'subtle' : 'filled'}
            size="md"
            static
          />
          {isSystem ? (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-extrabold"
              title="Nhãn hệ thống — không thể xoá"
            >
              <Lock size={10} />
              HỆ THỐNG
            </span>
          ) : null}
        </div>
        {tag.description ? (
          <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
            {tag.description}
          </p>
        ) : null}
      </td>

      {/* Nhóm */}
      <td className="py-3.5 px-4">
        {tag.group ? (
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border"
            style={{
              borderColor: tag.group.color || '#cbd5e1',
              color: tag.group.color || '#475569',
              backgroundColor: (tag.group.color || '#cbd5e1') + '10',
            }}
          >
            <FolderTree size={11} />
            {tag.group.name}
          </span>
        ) : (
          <span className="text-xs text-slate-400 font-medium">—</span>
        )}
      </td>

      {/* Phase 3: Phạm vi kênh — global vs scoped */}
      <td className="py-3.5 px-4">
        {(() => {
          const channelIds = tag.channelIds ?? [];
          if (channelIds.length === 0) {
            return (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-extrabold border border-slate-200"
                title="Tag toàn cục — hiển thị ở mọi kênh"
              >
                <Globe size={10} />
                Toàn cục
              </span>
            );
          }
          return (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-extrabold border border-indigo-200"
              title={`Áp dụng cho ${channelIds.length} kênh`}
            >
              <Layers size={10} />
              {channelIds.length} kênh
            </span>
          );
        })()}
      </td>

      {/* Sử dụng */}
      <td className="py-3.5 px-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-extrabold text-slate-800">
            {tag.usageCount}
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            {tag.customerCount} KH · {tag.conversationCount} hội thoại
          </span>
        </div>
      </td>

      {/* Trạng thái */}
      <td className="py-3.5 px-4">
        {isArchived ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-extrabold border border-amber-200">
            Đã lưu trữ
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-extrabold border border-emerald-200">
            Đang dùng
          </span>
        )}
      </td>

      {/* Thao tác */}
      <td className="py-3.5 px-4 text-right pr-6">
        {canManage ? (
          <div className="flex items-center justify-end gap-1.5">
            {/* Edit */}
            <button
              type="button"
              onClick={onEdit}
              disabled={isSystem}
              title={
                isSystem
                  ? 'Nhãn hệ thống không thể sửa'
                  : `Sửa "${tag.name}"`
              }
              className="w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-800 transition cursor-pointer flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>

            {/* Archive / Restore */}
            {isArchived ? (
              <button
                type="button"
                onClick={onRestore}
                title={`Khôi phục "${tag.name}"`}
                className="w-8 h-8 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition cursor-pointer flex items-center justify-center"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onArchive}
                disabled={isSystem}
                title={
                  isSystem
                    ? 'Nhãn hệ thống không thể lưu trữ'
                    : `Lưu trữ "${tag.name}"`
                }
                className="w-8 h-8 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition cursor-pointer flex items-center justify-center shadow-sm shadow-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Archive className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Hard delete */}
            {!isSystem ? (
              <button
                type="button"
                onClick={onHardDelete}
                disabled={hasUsage}
                title={
                  hasUsage
                    ? `Không thể xoá: nhãn đang được gán cho ${tag.usageCount} đối tượng. Lưu trữ trước.`
                    : `Xoá cứng "${tag.name}"`
                }
                className="w-8 h-8 rounded-lg bg-red-600 hover:bg-red-700 text-white transition cursor-pointer flex items-center justify-center shadow-sm shadow-red-600/20 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        ) : (
          <span className="text-[11px] text-slate-400 font-medium">
            Chỉ đọc
          </span>
        )}
      </td>
    </tr>
  );
}
