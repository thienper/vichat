'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, X } from 'lucide-react';

interface EmojiPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
}

interface EmojiCategory {
  label: string;
  icon: string;
  emojis: string[];
}

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    label: 'Hay dùng',
    icon: '🕐',
    emojis: [], // populated from localStorage
  },
  {
    label: 'Mặt cười',
    icon: '😊',
    emojis: [
      '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','😊',
      '😇','🥰','😍','🤩','😘','😗','😚','😙','🥲','😋',
      '😛','😜','🤪','😝','🤑','🤗','🤭','🫢','🤫','🤔',
      '🫡','🤐','🤨','😐','😑','😶','🫥','😏','😒','🙄',
      '😬','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕',
      '🤢','🤮','🥵','🥶','🥴','😵','🤯','🤠','🥳','🥸',
      '😎','🤓','🧐','😕','🫤','😟','🙁','😮','😯','😲',
      '😳','🥺','🥹','😦','😧','😨','😰','😥','😢','😭',
      '😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡',
      '😠','🤬','😈','👿','💀','☠️','💩','🤡','👹','👺',
    ],
  },
  {
    label: 'Cử chỉ',
    icon: '👋',
    emojis: [
      '👋','🤚','🖐️','✋','🖖','🫱','🫲','🫳','🫴','👌',
      '🤌','🤏','✌️','🤞','🫰','🤟','🤘','🤙','👈','👉',
      '👆','🖕','👇','☝️','🫵','👍','👎','✊','👊','🤛',
      '🤜','👏','🙌','🫶','👐','🤲','🤝','🙏','✍️','💪',
      '🦾','🦿','🦵','🦶','👂','🦻','👃','🧠','🫀','🫁',
      '🦷','🦴','👀','👁️','👅','👄',
    ],
  },
  {
    label: 'Tim & Biểu tượng',
    icon: '❤️',
    emojis: [
      '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔',
      '❤️‍🔥','❤️‍🩹','❣️','💕','💞','💓','💗','💖','💘','💝',
      '💟','☮️','✝️','☪️','🕉️','☸️','✡️','🔯','🕎','☯️',
      '⭐','🌟','✨','💫','🔥','💥','💢','💯','✅','❌',
      '⚠️','🚫','♻️','💤','💬','💭','🗯️','💡','🎵','🎶',
    ],
  },
  {
    label: 'Động vật',
    icon: '🐶',
    emojis: [
      '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐻‍❄️','🐨',
      '🐯','🦁','🐮','🐷','🐸','🐵','🙈','🙉','🙊','🐔',
      '🐧','🐦','🐤','🦆','🦅','🦉','🦇','🐺','🐗','🐴',
      '🦄','🐝','🪱','🐛','🦋','🐌','🐞','🐜','🪰','🪲',
      '🐢','🐍','🦎','🦂','🦀','🦑','🐙','🪸','🐠','🐟',
      '🐬','🐳','🐋','🦈','🐊','🐅','🐆','🦓','🦍','🦧',
    ],
  },
  {
    label: 'Đồ ăn',
    icon: '🍔',
    emojis: [
      '🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐',
      '🍈','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🍆','🥑',
      '🥦','🥬','🌶️','🫑','🌽','🥕','🫒','🧄','🧅','🥔',
      '🍠','🥐','🍞','🥖','🥨','🧀','🥚','🍳','🧈','🥞',
      '🧇','🥓','🥩','🍗','🍖','🌭','🍔','🍟','🍕','🫓',
      '🥙','🧆','🌮','🌯','🫔','🥗','🥘','🫕','🍝','🍜',
      '🍲','🍛','🍣','🍱','🥟','🦪','🍤','🍙','🍚','🍘',
      '☕','🍵','🧋','🥤','🍶','🍺','🍻','🥂','🍷','🍸',
    ],
  },
  {
    label: 'Đồ vật',
    icon: '⚽',
    emojis: [
      '⚽','🏀','🏈','⚾','🥎','🎾','🏐','🏉','🥏','🎱',
      '🪀','🏓','🏸','🏒','🥍','🏏','🪃','🥅','⛳','🪁',
      '🎯','🎮','🕹️','🎰','🎲','🧩','🎭','🎨','🧵','🪡',
      '🎸','🎹','🪗','🥁','🪘','🎺','🎷','🎻','🪕','🎙️',
      '📱','📲','💻','⌨️','🖥️','🖨️','🖱️','🖲️','💾','💿',
      '📷','📸','📹','🎥','📽️','🎬','📺','📻','🎧','🎤',
      '💡','🔦','🕯️','📦','📫','📮','📝','📁','📎','🔒',
      '🔑','🔨','🪓','⛏️','🛠️','🧲','🪜','🧯','💰','💳',
    ],
  },
];

const RECENT_KEY = 'vichat_recent_emojis';
const MAX_RECENT = 24;

function getRecentEmojis(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addRecentEmoji(emoji: string): void {
  const recent = getRecentEmojis().filter((e) => e !== emoji);
  recent.unshift(emoji);
  if (recent.length > MAX_RECENT) recent.length = MAX_RECENT;
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
  } catch {
    // ignore
  }
}

export const EmojiPicker: React.FC<EmojiPickerProps> = ({ isOpen, onClose, onSelectEmoji }) => {
  const [activeTab, setActiveTab] = useState(1); // default to Mặt cười
  const [searchQuery, setSearchQuery] = useState('');
  const [recentEmojis, setRecentEmojis] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load recent emojis
  useEffect(() => {
    if (isOpen) {
      setRecentEmojis(getRecentEmojis());
      setSearchQuery('');
    }
  }, [isOpen]);

  // Click outside to close
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  const handleSelect = (emoji: string) => {
    addRecentEmoji(emoji);
    setRecentEmojis(getRecentEmojis());
    onSelectEmoji(emoji);
  };

  // Build categories with recent emojis injected
  const categories = useMemo(() => {
    const cats = [...EMOJI_CATEGORIES];
    cats[0] = { ...cats[0], emojis: recentEmojis };
    return cats;
  }, [recentEmojis]);

  // Search filter
  const displayEmojis = useMemo(() => {
    if (!searchQuery.trim()) {
      return categories[activeTab]?.emojis || [];
    }
    // Search through all categories (except recent)
    const all: string[] = [];
    for (let i = 1; i < categories.length; i++) {
      all.push(...categories[i].emojis);
    }
    return [...new Set(all)];
  }, [searchQuery, activeTab, categories]);

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      className="absolute bottom-full left-0 mb-2 w-[320px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Search Bar */}
      <div className="p-2 border-b border-slate-100 dark:border-slate-800">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm biểu tượng cảm xúc..."
            className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary-400 text-slate-700 dark:text-slate-200 placeholder-slate-400"
            autoFocus
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Tabs */}
      {!searchQuery && (
        <div className="flex items-center gap-0.5 px-2 py-1 border-b border-slate-100 dark:border-slate-800 overflow-x-auto scrollbar-none">
          {categories.map((cat, idx) => (
            <button
              key={idx}
              onClick={() => setActiveTab(idx)}
              className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm transition shrink-0 cursor-pointer ${
                activeTab === idx
                  ? 'bg-primary-100 dark:bg-primary-900/40 scale-110'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 opacity-60 hover:opacity-100'
              }`}
              title={cat.label}
            >
              {cat.icon}
            </button>
          ))}
        </div>
      )}

      {/* Emoji Grid */}
      <div className="h-[200px] overflow-y-auto p-2">
        {activeTab === 0 && recentEmojis.length === 0 && !searchQuery ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 text-xs gap-1.5">
            <span className="text-2xl">🕐</span>
            <span className="font-medium">Chưa có emoji nào gần đây</span>
            <span className="text-[11px]">Chọn emoji để lưu vào đây</span>
          </div>
        ) : displayEmojis.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 text-xs gap-1.5">
            <span className="text-2xl">🔍</span>
            <span className="font-medium">Không tìm thấy emoji</span>
          </div>
        ) : (
          <div className="grid grid-cols-8 gap-0.5">
            {displayEmojis.map((emoji, idx) => (
              <button
                key={`${emoji}-${idx}`}
                onClick={() => handleSelect(emoji)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer hover:scale-110"
                title={emoji}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Label Footer */}
      <div className="px-3 py-1.5 border-t border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
        {searchQuery ? 'Tất cả emoji' : categories[activeTab]?.label}
      </div>
    </div>
  );
};
