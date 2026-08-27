'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import React, { useEffect, useCallback, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Code,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
  variables?: string[];
  isHtmlMode?: boolean;
  onToggleHtmlMode?: (htmlMode: boolean) => void;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Nhập nội dung thư của bạn tại đây...',
  minHeight = 260,
  variables = ['{{userName}}', '{{tenantName}}', '{{packageName}}', '{{expiryDate}}'],
  isHtmlMode = false,
  onToggleHtmlMode,
}: RichTextEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        bulletList: { keepMarks: true, keepAttributes: false },
        orderedList: { keepMarks: true, keepAttributes: false },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          class: 'text-purple-600 dark:text-purple-400 underline cursor-pointer',
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html === '<p></p>' ? '' : html);
    },
  });

  // Sync external changes when switching mode or loading data
  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    const normalized = current === '<p></p>' ? '' : current;
    if (value !== normalized && !editor.isFocused) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [value, editor]);

  const setLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href as string;
    const url = window.prompt('Nhập đường dẫn liên kết (URL):', previousUrl || 'https://');
    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  }, [editor]);

  // Insert variable at cursor position
  const handleInsertVariable = (varName: string) => {
    if (isHtmlMode) {
      const textarea = textareaRef.current;
      if (!textarea) {
        onChange(value + varName);
        return;
      }

      const startPos = textarea.selectionStart;
      const endPos = textarea.selectionEnd;
      const before = value.substring(0, startPos);
      const after = value.substring(endPos, value.length);
      const newValue = before + varName + after;

      onChange(newValue);

      // Restore and update cursor position right after the inserted variable
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(startPos + varName.length, startPos + varName.length);
      }, 10);
    } else {
      if (!editor) return;
      editor.chain().focus().insertContent(varName).run();
    }
    toast.success(`Đã chèn biến ${varName} tại con trỏ`);
  };

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm bg-white dark:bg-slate-900 focus-within:ring-2 focus-within:ring-purple-500 focus-within:border-transparent transition-all">
      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
        {/* Formatting Toolbar */}
        {!isHtmlMode && editor ? (
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('bold')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="In đậm (Bold)"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('italic')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="In nghiêng (Italic)"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('underline')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Gạch chân (Underline)"
            >
              <UnderlineIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('strike')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Gạch ngang (Strikethrough)"
            >
              <Strikethrough className="w-4 h-4" />
            </button>

            <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                editor.isActive('heading', { level: 2 })
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Tiêu đề H2"
            >
              H2
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                editor.isActive('heading', { level: 3 })
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Tiêu đề H3"
            >
              H3
            </button>

            <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('bulletList')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Danh sách không thứ tự"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('orderedList')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Danh sách có thứ tự"
            >
              <ListOrdered className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('blockquote')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Trích dẫn"
            >
              <Quote className="w-4 h-4" />
            </button>

            <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign('left').run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive({ textAlign: 'left' })
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Căn trái"
            >
              <AlignLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign('center').run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive({ textAlign: 'center' })
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Căn giữa"
            >
              <AlignCenter className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().setTextAlign('right').run()}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive({ textAlign: 'right' })
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Căn phải"
            >
              <AlignRight className="w-4 h-4" />
            </button>

            <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1" />

            <button
              type="button"
              onClick={setLink}
              className={`p-1.5 rounded-lg text-xs transition ${
                editor.isActive('link')
                  ? 'bg-purple-100 dark:bg-purple-950 text-purple-700'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Chèn liên kết"
            >
              <LinkIcon className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="text-xs text-slate-500 font-mono flex items-center gap-1.5">
            <Code className="w-4 h-4 text-purple-600" />
            Chế độ chỉnh sửa trực tiếp mã nguồn HTML
          </div>
        )}

        {/* Visual / HTML Mode Switcher */}
        {onToggleHtmlMode && (
          <div className="flex bg-slate-200/80 dark:bg-slate-800 rounded-xl p-0.5 border border-slate-300 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onToggleHtmlMode(false)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                !isHtmlMode
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Visual Editor
            </button>
            <button
              type="button"
              onClick={() => onToggleHtmlMode(true)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                isHtmlMode
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              HTML Code
            </button>
          </div>
        )}
      </div>

      {/* Dynamic Variable Chips Bar */}
      {variables && variables.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-purple-50/50 dark:bg-purple-950/20 border-b border-purple-100 dark:border-purple-900/30 text-xs">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            Chèn biến tại con trỏ:
          </span>
          {variables.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => handleInsertVariable(v)}
              className="text-[11px] bg-purple-100/90 hover:bg-purple-200 dark:bg-purple-900/60 dark:hover:bg-purple-800 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-700 px-2 py-0.5 rounded-lg transition font-mono whitespace-nowrap active:scale-95 shadow-2xs"
            >
              {v}
            </button>
          ))}
        </div>
      )}

      {/* Main Editor Body */}
      {!isHtmlMode ? (
        <div className="p-2">
          <EditorContent editor={editor} style={{ minHeight }} />
        </div>
      ) : (
        <div className="p-3">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={16}
            placeholder="<html>...</html>"
            className="w-full p-4 rounded-xl font-mono text-xs bg-slate-950 text-emerald-400 border border-slate-800 focus:ring-2 focus:ring-purple-500 focus:outline-none leading-relaxed shadow-inner resize-y"
            required
          />
        </div>
      )}
    </div>
  );
}
