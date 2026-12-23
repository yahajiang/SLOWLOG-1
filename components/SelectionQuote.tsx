"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Quote } from "lucide-react"
import { useLang } from "@/lib/lang-context"
import { useToast } from "@/components/ui/Toast"

/**
 * 书卷划词摘录浮条：
 * 仅当读者在文章正文（<article> 内非代码块区域）选中 6–280 字时悄然浮出；
 * 一键复制带书名与出处的优雅摘录，零视觉负担、不打断常规复制。
 */
export function SelectionQuote({
  containerRef,
  title,
  siteName = "慢日志",
}: {
  containerRef: React.RefObject<HTMLElement | null>
  title: string
  siteName?: string
}) {
  const { lang } = useLang()
  const zh = lang === "zh"
  const { toast } = useToast()
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    let raf = 0
    const evaluate = () => {
      const container = containerRef.current
      if (!container) return
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        setTip(null)
        return
      }
      const text = sel.toString().replace(/\s+/g, " ").trim()
      if (text.length < 6 || text.length > 280) {
        setTip(null)
        return
      }
      const range = sel.getRangeAt(0)
      const anchorNode = range.commonAncestorContainer
      const hostEl = anchorNode.nodeType === 1 ? (anchorNode as HTMLElement) : anchorNode.parentElement
      if (!hostEl || !container.contains(hostEl)) {
        setTip(null)
        return
      }
      // 代码块与按钮内不触发摘录浮条
      if (hostEl.closest("pre, code, button, a, input, textarea")) {
        setTip(null)
        return
      }
      const rect = range.getBoundingClientRect()
      if (!rect || (rect.width === 0 && rect.height === 0)) {
        setTip(null)
        return
      }
      const x = Math.min(window.innerWidth - 78, Math.max(78, rect.left + rect.width / 2))
      const y = Math.max(66, rect.top - 10)
      setTip({ text, x, y })
    }

    const onCheck = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(evaluate)
    }
    const onScroll = () => setTip(null)

    document.addEventListener("mouseup", onCheck)
    document.addEventListener("keyup", onCheck)
    document.addEventListener("selectionchange", onCheck)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener("mouseup", onCheck)
      document.removeEventListener("keyup", onCheck)
      document.removeEventListener("selectionchange", onCheck)
      window.removeEventListener("scroll", onScroll)
    }
  }, [containerRef])

  if (!mounted || !tip) return null

  const copyExcerpt = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const url = window.location.href
    const formatted = zh
      ? `「${tip.text}」\n——《${title}》· ${siteName}\n${url}`
      : `“${tip.text}”\n— ${title} · ${siteName}\n${url}`
    try {
      await navigator.clipboard.writeText(formatted)
      toast(zh ? "已复制摘录与出处" : "Quote copied with citation", "success")
    } catch {}
    window.getSelection()?.removeAllRanges()
    setTip(null)
  }

  return createPortal(
    <div
      style={{ position: "fixed", left: tip.x, top: tip.y, transform: "translate(-50%, -100%)", zIndex: 70 }}
      className="pointer-events-auto"
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={copyExcerpt}
        className="glass-dialog border px-3 py-1.5 min-h-[34px] inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--yh-text)] hover:text-[var(--yh-accent)] hover:border-[var(--yh-accent)]/60 transition-colors whitespace-nowrap animate-[ffIn_0.16s_var(--ease-out)]"
      >
        <Quote className="w-3 h-3 stroke-[1.7] text-[var(--yh-accent)]" />
        <span>{zh ? "复制摘录" : "Copy quote"}</span>
      </button>
    </div>,
    document.body
  )
}
