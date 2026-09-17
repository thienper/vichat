'use client';

import React, { useEffect, useCallback, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Image as ImageIcon,
  Upload,
  Code,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { AdminBlogService } from '@/services/admin-blog.service';
import toast from 'react-hot-toast';

interface BlogRichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: number;
}

export default function BlogRichTextEditor({
  value,
  onChange,
  placeholder = 'Nội dung chi tiết bài viết...',
  minHeight = 420,
}: BlogRichTextEditorProps) {
  const [isHtmlMode, setIsHtmlMode] = useState<boolean>(false);
  const [htmlCode, setHtmlCode] = useState<string>(value);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        bulletList: { keepMarks: true, keepAttributes: false },
        orderedList: { keepMarks: true, keepAttributes: false },
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          class: 'text-blue-600 dark:text-blue-400 underline cursor-pointer',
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
      const cleanHtml = html === '<p></p>' ? '' : html;
      onChange(cleanHtml);
      setHtmlCode(cleanHtml);
    },
  });

  // Keep external value synced
  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    const normalized = current === '<p></p>' ? '' : current;
    if (value !== normalized && !editor.isFocused) {
      editor.commands.setContent(value || '', { emitUpdate: false });
      setHtmlCode(value || '');
    }
  }, [value, editor]);

  // Handle link insert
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

  // Insert image via HTML
  const insertImage = (url: string, alt = 'Blog image') => {
    if (!editor) return;
    const imgHtml = `<p><img src="${url}" alt="${alt}" class="rounded-xl my-4 max-w-full h-auto mx-auto shadow-sm" /></p><p></p>`;
    editor.chain().focus().insertContent(imgHtml).run();
  };

  // Handle URL Image Prompt
  const handleInsertImageUrl = () => {
    const url = window.prompt('Dán liên kết (URL) hình ảnh:');
    if (url && url.trim()) {
      insertImage(url.trim());
      toast.success('Đã chèn ảnh vào bài viết');
    }
  };

  // Handle File Upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingImage(true);
      const res = await AdminBlogService.uploadContentImage(file);
      insertImage(res.url, file.name);
      toast.success('Đã tải ảnh lên thành công');
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Tải ảnh thất bại');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Handle direct Paste with Image from Clipboard
  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          try {
            setIsUploadingImage(true);
            toast('Đang tải ảnh từ clipboard...', { icon: '⏳' });
            const res = await AdminBlogService.uploadContentImage(file);
            insertImage(res.url, 'Pasted image');
            toast.success('Đã dán ảnh vào bài viết');
          } catch (err: unknown) {
            const error = err as Error;
            toast.error(error.message || 'Tải ảnh từ clipboard thất bại');
          } finally {
            setIsUploadingImage(false);
          }
          break;
        }
      }
    }
  };

  const toggleHtmlMode = () => {
    if (isHtmlMode) {
      // Switching from HTML to Visual
      if (editor) {
        editor.commands.setContent(htmlCode || '', { emitUpdate: true });
      }
      onChange(htmlCode);
      setIsHtmlMode(false);
    } else {
      // Switching from Visual to HTML
      if (editor) {
        setHtmlCode(editor.getHTML());
      }
      setIsHtmlMode(true);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs focus-within:border-blue-500 transition-colors">
      {/* Hidden File Input for Image Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-1 p-2 bg-slate-50 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-0.5">
          {/* Text Styles */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('bold') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-bold' : ''
            }`}
            title="In đậm (Ctrl+B)"
          >
            <Bold className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('italic') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400' : ''
            }`}
            title="In nghiêng (Ctrl+I)"
          >
            <Italic className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('underline') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400' : ''
            }`}
            title="Gạch chân (Ctrl+U)"
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('strike') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400' : ''
            }`}
            title="Gạch ngang chữ"
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Headings */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
            disabled={!editor || isHtmlMode}
            className={`px-2 py-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition ${
              editor?.isActive('heading', { level: 1 }) ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Tiêu đề H1"
          >
            H1
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
            disabled={!editor || isHtmlMode}
            className={`px-2 py-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition ${
              editor?.isActive('heading', { level: 2 }) ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Tiêu đề H2"
          >
            H2
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
            disabled={!editor || isHtmlMode}
            className={`px-2 py-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition ${
              editor?.isActive('heading', { level: 3 }) ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Tiêu đề H3"
          >
            H3
          </button>

          <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Alignments */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().setTextAlign('left').run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive({ textAlign: 'left' }) ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Căn trái"
          >
            <AlignLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().setTextAlign('center').run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive({ textAlign: 'center' }) ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Căn giữa"
          >
            <AlignCenter className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().setTextAlign('right').run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive({ textAlign: 'right' }) ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Căn phải"
          >
            <AlignRight className="w-4 h-4" />
          </button>

          <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Lists & Quote */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('bulletList') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Danh sách dấu chấm"
          >
            <List className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('orderedList') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Danh sách số thứ tự"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('blockquote') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Trích dẫn"
          >
            <Quote className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={setLink}
            disabled={!editor || isHtmlMode}
            className={`p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition ${
              editor?.isActive('link') ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-600' : ''
            }`}
            title="Chèn liên kết"
          >
            <LinkIcon className="w-4 h-4" />
          </button>

          <div className="w-[1px] h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

          {/* Upload Image from PC */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingImage || isHtmlMode}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 border border-blue-200 dark:border-blue-800/60 font-medium transition cursor-pointer"
            title="Tải ảnh từ máy tính chèn vào bài viết"
          >
            {isUploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>Tải ảnh</span>
          </button>

          {/* Paste Image URL */}
          <button
            type="button"
            onClick={handleInsertImageUrl}
            disabled={isHtmlMode}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium transition cursor-pointer"
            title="Dán link ảnh trực tiếp"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Dán URL ảnh</span>
          </button>
        </div>

        {/* Mode Switcher */}
        <button
          type="button"
          onClick={toggleHtmlMode}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
            isHtmlMode
              ? 'bg-amber-500 text-white border-amber-600'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
          }`}
        >
          <Code className="w-3.5 h-3.5" />
          <span>{isHtmlMode ? 'Quay lại soạn thảo' : '</> Sửa Mã HTML'}</span>
        </button>
      </div>

      {/* Tip message */}
      <div className="px-3 py-1.5 bg-slate-50/50 dark:bg-slate-850/50 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800/60 flex items-center gap-1.5">
        <span>💡 Mẹo: Bạn có thể nhấn <strong>Ctrl + V</strong> để dán trực tiếp ảnh từ bộ nhớ tạm vào bài viết.</span>
      </div>

      {/* Content Area */}
      {isHtmlMode ? (
        <textarea
          value={htmlCode}
          onChange={(e) => {
            setHtmlCode(e.target.value);
            onChange(e.target.value);
          }}
          placeholder="<h1>Nhập mã HTML tùy biến...</h1>"
          style={{ minHeight: `${minHeight}px` }}
          className="w-full p-4 font-mono text-xs leading-relaxed bg-slate-950 text-emerald-400 outline-none resize-y"
        />
      ) : (
        <div onPaste={handlePaste} style={{ minHeight: `${minHeight}px` }} className="p-4 sm:p-6 cursor-text">
          <EditorContent
            editor={editor}
            className="prose prose-slate dark:prose-invert max-w-none text-sm focus:outline-none min-h-[360px]"
          />
        </div>
      )}
    </div>
  );
}
