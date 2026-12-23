"use client"
import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Link from "@tiptap/extension-link"
import Image from "@tiptap/extension-image"
import Placeholder from "@tiptap/extension-placeholder"
import Typography from "@tiptap/extension-typography"
import TaskList from "@tiptap/extension-task-list"
import TaskItem from "@tiptap/extension-task-item"
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight"
import Highlight from "@tiptap/extension-highlight"
import Underline from "@tiptap/extension-underline"
import TextAlign from "@tiptap/extension-text-align"
import { TextStyle } from "@tiptap/extension-text-style"
import { Color } from "@tiptap/extension-color"
import { Table } from "@tiptap/extension-table"
import TableRow from "@tiptap/extension-table-row"
import TableCell from "@tiptap/extension-table-cell"
import TableHeader from "@tiptap/extension-table-header"
import { common, createLowlight } from "lowlight"
import { useEffect, useRef, useState } from "react"
import { PromptDialog } from "@/components/ui/Dialog"
import { useToast } from "@/components/ui/Toast"
import { useLang } from "@/lib/lang-context"
import { BubbleMenu, FloatingMenu } from "@tiptap/react/menus"
import { ReactNodeViewRenderer } from "@tiptap/react"
import { ResizableImageView } from "./ResizableImageView"
import { ColorPicker } from "./ColorPicker"
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Quote,
  List,
  ListOrdered,
  CheckSquare,
  Link as LinkIcon,
  Image as ImageIcon,
  Minus,
  Upload,
  Undo2,
  Redo2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Table as TableIcon,
  Paintbrush,
  Eraser,
  ChevronDown,
  Type,
} from "lucide-react"

const ICON_BTN =
  "p-1.5 rounded-none text-[var(--dash-muted)] hover:bg-[var(--dash-bg)]/80 hover:text-[var(--dash-text)] transition-colors duration-[var(--duration-fast)]"

const lowlight = createLowlight(common)

const ResizableImage = Image.extend({
  draggable: true,
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el: any) => el.getAttribute("width") || el.style.width || null,
        renderHTML: (attrs: any) => {
          if (!attrs.width) return {}
          return { style: `width: ${attrs.width}` }
        },
      },
    }
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView)
  },
})

async function uploadImageFile(file: File): Promise<string> {
  const fd = new FormData()
  fd.append("file", file)
  const res = await fetch("/api/media", { method: "POST", body: fd })
  if (!res.ok) {
    const j = await res.json().catch(() => ({}))
    throw new Error(j.error || "上传失败")
  }
  const data = await res.json()
  const item = Array.isArray(data) ? data[0] : data
  return item.url as string
}

type OpenMenu = null | "title" | "list" | "align" | "textColor" | "highlight"

export function TiptapEditor({
  content,
  onUpdate,
  editable = true,
}: {
  content: any
  onUpdate: (json: any) => void
  editable?: boolean
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const [linkOpen, setLinkOpen] = useState(false)
  const [imageUrlOpen, setImageUrlOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
  const { toast } = useToast()
  const { t, lang } = useLang()
  const zh = lang === "zh"

  const toggleMenu = (name: Exclude<OpenMenu, null>) =>
    setOpenMenu((prev) => (prev === name ? null : name))

  // 点击工具栏外或按 Esc 关闭已展开的下拉菜单
  useEffect(() => {
    if (!openMenu) return
    const onDoc = (e: MouseEvent) => {
      if (!toolbarRef.current?.contains(e.target as Node)) setOpenMenu(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null)
    }
    document.addEventListener("mousedown", onDoc)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDoc)
      document.removeEventListener("keydown", onKey)
    }
  }, [openMenu])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false, heading: { levels: [1, 2, 3, 4] }, link: false, underline: false }),
      Link.configure({ openOnClick: false, autolink: true }),
      ResizableImage.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({
        placeholder: zh
          ? "开始书写… 支持拖拽或粘贴图片，选中文字即可快速设置粗体、高亮与链接"
          : "Begin writing… drop or paste images, select text for inline formatting",
      }),
      Typography,
      TaskList,
      TaskItem.configure({ nested: true }),
      CodeBlockLowlight.configure({ lowlight }),
      Highlight.configure({ multicolor: true }),
      Underline,
      TextStyle,
      Color,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: content || { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "" }] }] },
    editable,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor }) => onUpdate(editor.getJSON()),
  })

  useEffect(() => {
    if (editor && content) {
      if (!editor.isFocused) {
        const cur = JSON.stringify(editor.getJSON())
        const next = JSON.stringify(content)
        if (cur !== next) editor.commands.setContent(content)
      }
    }
  }, [content, editor])

  const handleFiles = async (files: FileList | File[]) => {
    if (!editor) return
    const list = Array.from(files as FileList).filter((f) => f.type.startsWith("image/"))
    if (!list.length) return
    setUploading(true)
    for (const file of list) {
      if (file.size > 5 * 1024 * 1024) {
        toast(t.toastLimit5mb, "error")
        continue
      }
      try {
        const url = await uploadImageFile(file)
        editor.chain().focus().setImage({ src: url, alt: file.name }).run()
        toast(t.toastImageInserted, "success")
      } catch (e: any) {
        toast(e.message || t.toastUploadFail, "error")
      }
    }
    setUploading(false)
  }

  useEffect(() => {
    if (!editor) return
    const el = document.querySelector(".tiptap-editor .ProseMirror") as HTMLElement | null
    if (!el) return
    const onDrop = (e: DragEvent) => {
      if (!e.dataTransfer?.files.length) return
      if (!Array.from(e.dataTransfer.files).some((f) => f.type.startsWith("image/"))) return
      e.preventDefault()
      void handleFiles(e.dataTransfer.files)
    }
    const onPaste = (e: ClipboardEvent) => {
      const imgs = e.clipboardData?.files
        ? Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"))
        : []
      if (imgs.length) {
        e.preventDefault()
        void handleFiles(imgs as unknown as FileList)
      }
    }
    el.addEventListener("drop", onDrop as any)
    el.addEventListener("paste", onPaste as any)
    return () => {
      el.removeEventListener("drop", onDrop as any)
      el.removeEventListener("paste", onPaste as any)
    }
  }, [editor])

  if (!editor) {
    return (
      <div className="p-8 mono text-xs tracking-[0.14em] uppercase text-[var(--dash-muted)]">
        {zh ? "加载编辑器…" : "Loading editor…"}
      </div>
    )
  }

  const bubbleBtn = (active: boolean) =>
    `p-1.5 rounded-none transition-colors ${
      active
        ? "bg-[var(--dash-accent)] text-white"
        : "text-[var(--dash-bg)] hover:bg-white/15 dark:hover:bg-black/15"
    }`

  return (
    <div className="tiptap-editor">
      {/* BubbleMenu 选中文字浮出（修正深底反相 hover 可见度） */}
      <BubbleMenu
        editor={editor}
        shouldShow={({ state }) => !state.selection.empty}
        className="flex items-center gap-0.5 p-1 bg-[var(--dash-text)] text-[var(--dash-bg)] rounded-none shadow-[var(--shadow-pop)] border border-[var(--dash-border)]/40"
      >
        {[
          { icon: <Bold className="w-3.5 h-3.5" />, label: zh ? "粗体" : "Bold", action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive("bold") },
          { icon: <Italic className="w-3.5 h-3.5" />, label: zh ? "斜体" : "Italic", action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive("italic") },
          { icon: <UnderlineIcon className="w-3.5 h-3.5" />, label: zh ? "下划线" : "Underline", action: () => editor.chain().focus().toggleUnderline().run(), active: editor.isActive("underline") },
          { icon: <Highlighter className="w-3.5 h-3.5" />, label: zh ? "高亮" : "Highlight", action: () => editor.chain().focus().toggleHighlight().run(), active: editor.isActive("highlight") },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            title={item.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={item.action}
            className={bubbleBtn(item.active)}
          >
            {item.icon}
          </button>
        ))}
        <div className="w-px h-4 bg-current opacity-20 mx-0.5" />
        <button
          type="button"
          title={zh ? "行内代码" : "Inline code"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={bubbleBtn(editor.isActive("code"))}
        >
          <Code2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={zh ? "链接" : "Link"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setLinkOpen(true)}
          className={bubbleBtn(editor.isActive("link"))}
        >
          <LinkIcon className="w-3.5 h-3.5" />
        </button>
      </BubbleMenu>

      {/* FloatingMenu 空行快捷插槽（磨砂玻璃） */}
      <FloatingMenu
        editor={editor}
        className="flex items-center gap-0.5 p-1 glass-dialog border rounded-none"
      >
        <button type="button" title="H2" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={ICON_BTN}>
          <Heading2 className="w-3.5 h-3.5" />
        </button>
        <button type="button" title={zh ? "列表" : "List"} onClick={() => editor.chain().focus().toggleBulletList().run()} className={ICON_BTN}>
          <List className="w-3.5 h-3.5" />
        </button>
        <button type="button" title={zh ? "图片" : "Image"} onClick={() => fileRef.current?.click()} className={ICON_BTN}>
          <ImageIcon className="w-3.5 h-3.5" />
        </button>
        <button type="button" title={zh ? "代码块" : "Code block"} onClick={() => editor.chain().focus().toggleCodeBlock().run()} className={ICON_BTN}>
          <Code2 className="w-3.5 h-3.5" />
        </button>
      </FloatingMenu>

      {/* 吸顶和纸高模糊工具栏 */}
      <div
        ref={toolbarRef}
        className="glass-bar border px-3 py-1.5 mb-5 flex flex-wrap items-center gap-0.5 sticky top-0 z-10"
      >
        {/* 标题下拉 */}
        <div className="relative">
          <button
            type="button"
            title={zh ? "标题级别" : "Heading"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleMenu("title")}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-none text-xs transition-colors ${
              editor.isActive("heading")
                ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)] font-medium"
                : "text-[var(--dash-muted)] hover:bg-[var(--dash-bg)]/80 hover:text-[var(--dash-text)]"
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span>
              {editor.isActive("heading", { level: 1 })
                ? "H1"
                : editor.isActive("heading", { level: 2 })
                ? "H2"
                : editor.isActive("heading", { level: 3 })
                ? "H3"
                : editor.isActive("heading", { level: 4 })
                ? "H4"
                : zh
                ? "正文"
                : "Text"}
            </span>
            <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === "title" && (
            <div className="absolute top-full left-0 mt-1 glass-dialog border rounded-none py-1 z-50 min-w-[130px] panel-in">
              {[
                { level: 1 as const, label: zh ? "标题 1" : "Heading 1", icon: <Heading1 className="w-3.5 h-3.5" /> },
                { level: 2 as const, label: zh ? "标题 2" : "Heading 2", icon: <Heading2 className="w-3.5 h-3.5" /> },
                { level: 3 as const, label: zh ? "标题 3" : "Heading 3", icon: <Heading3 className="w-3.5 h-3.5" /> },
                { level: 4 as const, label: zh ? "标题 4" : "Heading 4", icon: <Heading4 className="w-3.5 h-3.5" /> },
                { level: 0 as const, label: zh ? "正文" : "Paragraph", icon: <Type className="w-3.5 h-3.5" /> },
              ].map((item) => {
                const active =
                  item.level === 0
                    ? editor.isActive("paragraph") && !editor.isActive("heading")
                    : editor.isActive("heading", { level: item.level })
                return (
                  <button
                    key={item.level}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      if (item.level === 0) editor.chain().focus().setParagraph().run()
                      else editor.chain().focus().toggleHeading({ level: item.level }).run()
                      setOpenMenu(null)
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${
                      active
                        ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)] font-medium"
                        : "text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="w-px h-4 bg-[var(--dash-border)] mx-1" />

        {/* 文本格式 */}
        {[
          { icon: <Bold className="w-3.5 h-3.5" />, label: zh ? "粗体" : "Bold", active: editor.isActive("bold"), action: () => editor.chain().focus().toggleBold().run() },
          { icon: <Italic className="w-3.5 h-3.5" />, label: zh ? "斜体" : "Italic", active: editor.isActive("italic"), action: () => editor.chain().focus().toggleItalic().run() },
          { icon: <UnderlineIcon className="w-3.5 h-3.5" />, label: zh ? "下划线" : "Underline", active: editor.isActive("underline"), action: () => editor.chain().focus().toggleUnderline().run() },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            title={item.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={item.action}
            className={`p-1.5 rounded-none transition-colors ${
              item.active
                ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)]"
                : "text-[var(--dash-muted)] hover:bg-[var(--dash-bg)]/80 hover:text-[var(--dash-text)]"
            }`}
          >
            {item.icon}
          </button>
        ))}

        <div className="w-px h-4 bg-[var(--dash-border)] mx-1" />

        {/* 链接/图片 */}
        <button type="button" title={zh ? "插入链接" : "Insert link"} onMouseDown={(e) => e.preventDefault()} onClick={() => setLinkOpen(true)} className={ICON_BTN}>
          <LinkIcon className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={zh ? "上传图片" : "Upload image"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className={`${ICON_BTN} disabled:opacity-45`}
        >
          <Upload className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-[var(--dash-border)] mx-1" />

        {/* 列表下拉 */}
        <div className="relative">
          <button
            type="button"
            title={zh ? "列表" : "Lists"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleMenu("list")}
            className={`flex items-center gap-1 px-2 py-1.5 rounded-none text-xs transition-colors ${
              editor.isActive("bulletList") || editor.isActive("orderedList") || editor.isActive("taskList")
                ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)] font-medium"
                : "text-[var(--dash-muted)] hover:bg-[var(--dash-bg)]/80 hover:text-[var(--dash-text)]"
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>
              {editor.isActive("bulletList")
                ? zh
                  ? "无序"
                  : "Bullet"
                : editor.isActive("orderedList")
                ? zh
                  ? "有序"
                  : "Ordered"
                : editor.isActive("taskList")
                ? zh
                  ? "任务"
                  : "Task"
                : zh
                ? "列表"
                : "List"}
            </span>
            <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === "list" && (
            <div className="absolute top-full left-0 mt-1 glass-dialog border rounded-none py-1 z-50 min-w-[130px] panel-in">
              {[
                { action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive("bulletList"), label: zh ? "无序列表" : "Bullet list", icon: <List className="w-3.5 h-3.5" /> },
                { action: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive("orderedList"), label: zh ? "有序列表" : "Ordered list", icon: <ListOrdered className="w-3.5 h-3.5" /> },
                { action: () => editor.chain().focus().toggleTaskList().run(), active: editor.isActive("taskList"), label: zh ? "任务列表" : "Task list", icon: <CheckSquare className="w-3.5 h-3.5" /> },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    item.action()
                    setOpenMenu(null)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${
                    item.active
                      ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)] font-medium"
                      : "text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-4 bg-[var(--dash-border)] mx-1" />

        {/* 文字颜色 */}
        <div className="relative">
          <button
            type="button"
            title={zh ? "文字颜色" : "Text color"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleMenu("textColor")}
            className={ICON_BTN}
          >
            <Paintbrush className="w-3.5 h-3.5" />
          </button>
          {openMenu === "textColor" && (
            <div className="absolute top-full left-0 mt-1 glass-dialog border rounded-none z-50 w-[280px] panel-in">
              <ColorPicker
                value={editor.getAttributes("textStyle").color}
                onChange={(color) => editor.chain().focus().setColor(color).run()}
                onReset={() => editor.chain().focus().unsetColor().run()}
                label={zh ? "文字颜色" : "Text color"}
              />
            </div>
          )}
        </div>

        {/* 背景高亮 */}
        <div className="relative">
          <button
            type="button"
            title={zh ? "背景高亮" : "Highlight"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleMenu("highlight")}
            className={ICON_BTN}
          >
            <Highlighter className="w-3.5 h-3.5" />
          </button>
          {openMenu === "highlight" && (
            <div className="absolute top-full left-0 mt-1 glass-dialog border rounded-none z-50 w-[280px] panel-in">
              <ColorPicker
                value={editor.isActive("highlight") ? editor.getAttributes("highlight").color : undefined}
                onChange={(color) => editor.chain().focus().toggleHighlight({ color }).run()}
                onReset={() => editor.chain().focus().unsetHighlight().run()}
                label={zh ? "背景高亮" : "Highlight"}
              />
            </div>
          )}
        </div>

        <div className="w-px h-4 bg-[var(--dash-border)] mx-1" />

        {/* 对齐方式 */}
        <div className="relative">
          <button
            type="button"
            title={zh ? "对齐方式" : "Alignment"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => toggleMenu("align")}
            className={ICON_BTN}
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          {openMenu === "align" && (
            <div className="absolute top-full left-0 mt-1 glass-dialog border rounded-none py-1 z-50 min-w-[100px] panel-in">
              {[
                { action: () => editor.chain().focus().setTextAlign("left").run(), active: editor.isActive({ textAlign: "left" }), label: zh ? "左对齐" : "Left", icon: <AlignLeft className="w-3.5 h-3.5" /> },
                { action: () => editor.chain().focus().setTextAlign("center").run(), active: editor.isActive({ textAlign: "center" }), label: zh ? "居中" : "Center", icon: <AlignCenter className="w-3.5 h-3.5" /> },
                { action: () => editor.chain().focus().setTextAlign("right").run(), active: editor.isActive({ textAlign: "right" }), label: zh ? "右对齐" : "Right", icon: <AlignRight className="w-3.5 h-3.5" /> },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    item.action()
                    setOpenMenu(null)
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${
                    item.active
                      ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)] font-medium"
                      : "text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-4 bg-[var(--dash-border)] mx-1" />

        {/* 块级与历史 */}
        <button
          type="button"
          title={zh ? "插入表格" : "Insert table"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          className={ICON_BTN}
        >
          <TableIcon className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={zh ? "引用" : "Blockquote"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`p-1.5 rounded-none transition-colors ${
            editor.isActive("blockquote")
              ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)]"
              : "text-[var(--dash-muted)] hover:bg-[var(--dash-bg)]/80 hover:text-[var(--dash-text)]"
          }`}
        >
          <Quote className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={zh ? "代码块" : "Code block"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`p-1.5 rounded-none transition-colors ${
            editor.isActive("codeBlock")
              ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)]"
              : "text-[var(--dash-muted)] hover:bg-[var(--dash-bg)]/80 hover:text-[var(--dash-text)]"
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={zh ? "分割线" : "Divider"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className={ICON_BTN}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={zh ? "清除格式" : "Clear format"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
          className={ICON_BTN}
        >
          <Eraser className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-[var(--dash-border)] mx-1" />

        <button
          type="button"
          title={zh ? "撤销" : "Undo"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          className={`${ICON_BTN} disabled:opacity-30 disabled:cursor-not-allowed`}
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={zh ? "重做" : "Redo"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          className={`${ICON_BTN} disabled:opacity-30 disabled:cursor-not-allowed`}
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <EditorContent editor={editor} />

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) void handleFiles(e.target.files)
          e.target.value = ""
        }}
      />
      <PromptDialog
        open={linkOpen}
        onOpenChange={setLinkOpen}
        title={zh ? "插入链接" : "Insert link"}
        placeholder="https://example.com"
        onConfirm={(url) => editor.chain().focus().setLink({ href: url }).run()}
      />
      <PromptDialog
        open={imageUrlOpen}
        onOpenChange={setImageUrlOpen}
        title={zh ? "插入外链图片" : "Insert image URL"}
        placeholder="https://example.com/image.jpg"
        onConfirm={(url) => editor.chain().focus().setImage({ src: url }).run()}
      />
    </div>
  )
}
