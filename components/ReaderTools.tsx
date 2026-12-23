"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Bookmark, Maximize2, Minimize2, Type } from "lucide-react"
import { useLang } from "@/lib/lang-context"
import { useToast } from "@/components/ui/Toast"
import {
  DEFAULT_READER_PREFS,
  READER_STORE_EVENT,
  getReaderPrefs,
  isBookmarked,
  resetReaderPrefs,
  saveReaderPrefs,
  toggleBookmark,
  type ReaderFontFamily,
  type ReaderFontSize,
  type ReaderLineHeight,
  type ReaderPrefs,
} from "@/lib/reader-store"

interface ReaderToolsProps {
  post: {
    id: string
    title: string
    titleZh?: string
    category?: string
    readTime?: string
  }
  prefs: ReaderPrefs
  onPrefsChange: (next: ReaderPrefs) => void
  focusMode?: boolean
  onToggleFocus?: () => void
  showFocus?: boolean
  compact?: boolean
}

/**
 * 文章顶栏安静效率工具组：
 * 1) 稍后阅读书签（本地收藏，⌘K 随时直达）
 * 2) Aa 阅读排印浮层（字号 / 行距 / 字体 / 专注模式）
 */
export function ReaderTools({
  post,
  prefs,
  onPrefsChange,
  focusMode = false,
  onToggleFocus,
  showFocus = true,
  compact = false,
}: ReaderToolsProps) {
  const { lang } = useLang()
  const zh = lang === "zh"
  const { toast } = useToast()
  const [saved, setSaved] = useState(false)
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [pos, setPos] = useState<{ top: number; right: number }>({ top: 64, right: 16 })
  const wrapRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)

  useEffect(() => setMounted(true), [])

  const updatePos = useCallback(() => {
    const rect = btnRef.current?.getBoundingClientRect()
    if (!rect) return
    const right = compact ? 12 : Math.max(12, Math.round(window.innerWidth - rect.right))
    const top = Math.round(rect.bottom + 8)
    setPos({ top, right })
  }, [compact])

  useEffect(() => {
    const sync = () => {
      setSaved(isBookmarked(post.id))
      onPrefsChange(getReaderPrefs())
    }
    sync()
    window.addEventListener(READER_STORE_EVENT, sync)
    return () => window.removeEventListener(READER_STORE_EVENT, sync)
  }, [post.id, onPrefsChange])

  // 支持全局快捷键 b 切换收藏
  useEffect(() => {
    const onShortcut = () => {
      const next = toggleBookmark({
        id: post.id,
        title: post.title,
        titleZh: post.titleZh,
        category: post.category,
        readTime: post.readTime,
      })
      setSaved(next)
      toast(
        next
          ? zh
            ? "已加入稍后阅读（⌘K 可查看）"
            : "Saved to reading list (view in ⌘K)"
          : zh
          ? "已移出稍后阅读"
          : "Removed from reading list",
        "info"
      )
    }
    window.addEventListener("sl-toggle-bookmark", onShortcut)
    return () => window.removeEventListener("sl-toggle-bookmark", onShortcut)
  }, [post.id, post.title, post.titleZh, post.category, post.readTime, toast, zh])

  useEffect(() => {
    if (!open) return
    updatePos()
    const onDoc = (e: MouseEvent) => {
      const target = e.target as Node
      if (!wrapRef.current?.contains(target) && !popRef.current?.contains(target)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("resize", updatePos, { passive: true })
    window.addEventListener("scroll", updatePos, { passive: true })
    document.addEventListener("mousedown", onDoc)
    document.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("resize", updatePos)
      window.removeEventListener("scroll", updatePos)
      document.removeEventListener("mousedown", onDoc)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, updatePos])

  const handleBookmark = () => {
    const next = toggleBookmark({
      id: post.id,
      title: post.title,
      titleZh: post.titleZh,
      category: post.category,
      readTime: post.readTime,
    })
    setSaved(next)
    toast(
      next
        ? zh
          ? "已加入稍后阅读（⌘K 可查看）"
          : "Saved to reading list (view in ⌘K)"
        : zh
        ? "已移出稍后阅读"
        : "Removed from reading list",
      "info"
    )
  }

  const updatePref = (patch: Partial<ReaderPrefs>) => {
    onPrefsChange(saveReaderPrefs(patch))
  }

  const isCustomized =
    prefs.fontSize !== DEFAULT_READER_PREFS.fontSize ||
    prefs.lineHeight !== DEFAULT_READER_PREFS.lineHeight ||
    prefs.fontFamily !== DEFAULT_READER_PREFS.fontFamily

  const segBtn = (active: boolean) =>
    `flex-1 min-h-[34px] px-2 text-[11px] border rounded-none transition-colors inline-flex items-center justify-center ${
      active
        ? "bg-[var(--yh-text)] text-[var(--yh-bg)] border-[var(--yh-text)] font-medium"
        : "bg-transparent text-[var(--yh-muted)] border-[var(--yh-border)] hover:text-[var(--yh-text)] hover:border-[var(--yh-muted)]/60"
    }`

  return (
    <div ref={wrapRef} className="relative flex items-center">
      {/* 稍后阅读收藏钮 */}
      <button
        type="button"
        onClick={handleBookmark}
        aria-pressed={saved}
        aria-label={saved ? (zh ? "移出稍后阅读" : "Remove bookmark") : zh ? "加入稍后阅读" : "Save for later"}
        title={saved ? (zh ? "已收藏 · 点击移除 (B)" : "Bookmarked (B)") : zh ? "稍后阅读 (B)" : "Save for later (B)"}
        className={`${compact ? "w-11 h-12" : "w-11 h-12"} inline-flex items-center justify-center transition-colors ${
          saved ? "text-[var(--yh-accent)]" : "text-[var(--yh-muted)] hover:text-[var(--yh-text)]"
        }`}
      >
        <Bookmark className={`w-[15px] h-[15px] stroke-[1.6] ${saved ? "fill-current" : ""}`} />
      </button>

      {/* Aa 排印偏好浮层触发器 */}
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (!open) updatePos()
          setOpen((v) => !v)
        }}
        aria-expanded={open}
        aria-label={zh ? "阅读排印设置" : "Reading preferences"}
        title={zh ? "阅读排印设置" : "Reading preferences"}
        className={`relative w-11 h-12 inline-flex items-center justify-center transition-colors ${
          open || isCustomized ? "text-[var(--yh-accent)]" : "text-[var(--yh-muted)] hover:text-[var(--yh-text)]"
        }`}
      >
        <Type className="w-[15px] h-[15px] stroke-[1.6]" />
        {isCustomized && (
          <span className="absolute top-3 right-2.5 w-1 h-1 rounded-full bg-[var(--yh-accent)]" aria-hidden />
        )}
      </button>

      {mounted && open && createPortal(
        <div
          ref={popRef}
          role="dialog"
          aria-label={zh ? "阅读排印设置" : "Reading preferences"}
          style={{ top: pos.top, right: pos.right }}
          className="fixed w-[min(268px,calc(100vw-24px))] glass-dialog border p-4 z-[90] panel-in space-y-4"
        >
          <div className="flex items-center justify-between">
            <span className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]">
              {zh ? "阅读排印" : "Typography"}
            </span>
            {isCustomized && (
              <button
                type="button"
                onClick={() => onPrefsChange(resetReaderPrefs())}
                className="mono text-[10px] tracking-[0.12em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-accent)] transition-colors"
              >
                {zh ? "恢复默认" : "Reset"}
              </button>
            )}
          </div>

          <div>
            <p className="text-[11px] text-[var(--yh-muted)] mb-1.5">{zh ? "字号" : "Font Size"}</p>
            <div className="flex gap-1.5">
              {([
                ["sm", zh ? "紧凑" : "Small"],
                ["md", zh ? "标准" : "Medium"],
                ["lg", zh ? "舒朗" : "Large"],
              ] as [ReaderFontSize, string][]).map(([k, label]) => (
                <button key={k} type="button" onClick={() => updatePref({ fontSize: k })} className={segBtn(prefs.fontSize === k)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] text-[var(--yh-muted)] mb-1.5">{zh ? "行距" : "Line Height"}</p>
            <div className="flex gap-1.5">
              {([
                ["normal", zh ? "适中" : "Normal"],
                ["relaxed", zh ? "宽松" : "Relaxed"],
              ] as [ReaderLineHeight, string][]).map(([k, label]) => (
                <button key={k} type="button" onClick={() => updatePref({ lineHeight: k })} className={segBtn(prefs.lineHeight === k)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] text-[var(--yh-muted)] mb-1.5">{zh ? "字族" : "Typeface"}</p>
            <div className="flex gap-1.5">
              {([
                ["auto", zh ? "跟随" : "Auto"],
                ["serif", zh ? "衬线" : "Serif"],
                ["sans", zh ? "无衬线" : "Sans"],
              ] as [ReaderFontFamily, string][]).map(([k, label]) => (
                <button key={k} type="button" onClick={() => updatePref({ fontFamily: k })} className={segBtn(prefs.fontFamily === k)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {showFocus && onToggleFocus && (
            <div className="pt-3 border-t border-[var(--yh-border)]/70">
              <button
                type="button"
                onClick={() => {
                  onToggleFocus()
                  setOpen(false)
                }}
                className="w-full min-h-[38px] px-3 border border-[var(--yh-border)] flex items-center justify-between text-xs text-[var(--yh-text)] hover:border-[var(--yh-accent)] hover:text-[var(--yh-accent)] transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  {focusMode ? <Minimize2 className="w-3.5 h-3.5 stroke-[1.6]" /> : <Maximize2 className="w-3.5 h-3.5 stroke-[1.6]" />}
                  <span>{focusMode ? (zh ? "退出专注阅读" : "Exit Focus Mode") : zh ? "专注阅读模式" : "Focus Reading"}</span>
                </span>
                <span className="mono text-[10px] text-[var(--yh-muted)]">F</span>
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  )
}
