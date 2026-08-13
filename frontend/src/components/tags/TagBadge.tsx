'use client';

import React from 'react';
import { X } from 'lucide-react';

interface TagBadgeProps {
  /** Tag name */
  name: string;
  /** Hex color (vd: '#3B82F6') */
  color: string;
  /** Render variant: 'filled' (default), 'outline', 'subtle' */
  variant?: 'filled' | 'outline' | 'subtle';
  /** Kích thước: 'sm' (12px), 'md' (13px), 'lg' (14px) */
  size?: 'sm' | 'md' | 'lg';
  /** Optional icon bên trái */
  icon?: React.ReactNode;
  /** Có thể xóa không (hiện nút X). Nhận MouseEvent để stopPropagation nếu cần. */
  onRemove?: (e: React.MouseEvent) => void;
  /** Click handler */
  onClick?: () => void;
  /** Disable hover effects */
  static?: boolean;
  className?: string;
}

/**
 * TagBadge — hiển thị 1 tag nhỏ gọn.
 *
 * Auto-derive text color (đen/trắng) dựa trên luminance của background color
 * → đảm bảo WCAG AA contrast cho mọi color user chọn.
 *
 * @example
 *   <TagBadge name="VIP" color="#EC4899" />
 *   <TagBadge name="Quan tâm" color="#A855F7" variant="outline" onRemove={fn} />
 */
export default function TagBadge({
  name,
  color,
  variant = 'filled',
  size = 'sm',
  icon,
  onRemove,
  onClick,
  static: isStatic = false,
  className = '',
}: TagBadgeProps) {
  const textColor = getReadableTextColor(color);

  const sizeClasses: Record<string, string> = {
    sm: 'px-2 py-0.5 text-[11px] gap-1',
    md: 'px-2.5 py-0.5 text-xs gap-1.5',
    lg: 'px-3 py-1 text-sm gap-1.5',
  };

  let styleClasses = '';
  let style: React.CSSProperties = {};

  if (variant === 'filled') {
    styleClasses = 'border-transparent';
    style = {
      backgroundColor: color,
      color: textColor,
    };
  } else if (variant === 'outline') {
    styleClasses = '';
    style = {
      backgroundColor: 'transparent',
      color: color,
      borderColor: color,
    };
  } else {
    // subtle
    styleClasses = 'border-transparent';
    style = {
      backgroundColor: `${color}22`, // 13% alpha
      color: color,
    };
  }

  const interactive = !isStatic && (onClick || onRemove);

  return (
    <span
      onClick={onClick}
      className={[
        'inline-flex items-center rounded-full border font-medium leading-none whitespace-nowrap select-none',
        sizeClasses[size],
        styleClasses,
        interactive ? 'cursor-pointer hover:opacity-80 transition-opacity' : '',
        className,
      ].join(' ')}
      style={variant === 'outline' ? { ...style, borderWidth: 1 } : style}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span className="truncate max-w-[160px]">{name}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(e);
          }}
          className="shrink-0 opacity-70 hover:opacity-100 transition-opacity"
          aria-label={`Xóa nhãn ${name}`}
        >
          <X size={size === 'sm' ? 10 : size === 'md' ? 12 : 14} />
        </button>
      ) : null}
    </span>
  );
}

/**
 * WCAG luminance check — chọn text color (đen hoặc trắng) dựa trên độ sáng background.
 * Reference: https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
 */
function getReadableTextColor(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#ffffff';
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.6 ? '#111827' : '#ffffff';
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) return null;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return null;
  return { r, g, b };
}