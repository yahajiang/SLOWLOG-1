"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Keyboard, X } from "lucide-react"
import { useLang } from "@/lib/lang-context"
import { useToast } from "@/components/ui/Toast"

/**
 * 全站克制快捷键系统：
 * - ? 打开/关闭快捷键一览卡片
 * - g h / g a / g d 快速跳转首页 / 归档 / 写作台
 * - t 切换日间/夜间模式
 * - f 专注阅读（文章页）；b 稍后阅读收藏（文章页）
 * 输入框、可编辑区或弹层打开时严格静默，绝不误触。
 */
export function KeyboardShortcuts() {
  const router = useRouter()
  const pathname = usePathname()
  const { lang } = useLang()
  const zh = lang === "zh"
  const { toast } = useToast()
  const [helpOpen, setHelpOpen] = useState(false)
  const gPendingRef = useRef(false)
  const gTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setHelpOpen(false)
  }, [pathname])

  useEffect(() => {
    const clearG = () => {
      gPendingRef.current = false
      if (gTimerRef.current) {
        window.clearTimeout(gTimerRef.current)
        gTimerRef.current = null
      }
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      const typing =
        !el ||
        /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
        el.isContentEditable

      if (e.key === "Escape") {
        if (helpOpen) setHelpOpen(false)
        clearG()
        return
      }
      if (typing) return
      // 其他弹窗打开时不拦截
      if (!helpOpen && document.querySelector('[role="dialog"]')) return

      if (e.key === "?") {
        e.preventDefault()
        clearG()
        setHelpOpen((v) => !v)
        return
      }

      if (helpOpen) return

      const k = e.key.toLowerCase()
      const prefix = pathname.startsWith("/m") ? "/m" : pathname.startsWith("/t") ? "/t" : ""

      if (gPendingRef.current) {
        clearG()
        if (k === "h") {
          e.preventDefault()
          router.push(prefix || "/")
          return
        }
        if (k === "a") {
          e.preventDefault()
          router.push(`${prefix}/archive`)
          return
        }
        if (k === "d") {
          e.preventDefault()
          router.push(pathname.startsWith("/m") ? "/m/dashboard" : "/dashboard")
          return
        }
        return
      }

      if (k === "g") {
        gPendingRef.current = true
        gTimerRef.current = window.setTimeout(() => {
          gPendingRef.current = false
          gTimerRef.current = null
        }, 900)
        return
      }

      if (k === "t") {
        e.preventDefault()
        const nextDark = !document.documentElement.classList.contains("dark")
        document.documentElement.classList.toggle("dark", nextDark)
        try {
          localStorage.setItem("sl-theme", nextDark ? "dark" : "light")
        } catch {}
        const meta = document.querySelector('meta[name="theme-color"]')
        if (meta) meta.setAttribute("content", nextDark ? "#14110d" : "#fefdfa")
        toast(nextDark ? (zh ? "已切换至夜间墨纸" : "Dark mode enabled") : zh ? "已切换至日间宣纸" : "Light mode enabled", "info")
        return
      }

      const onPostPage = /^(\/(m|t))?\/posts\//.test(pathname)
      if (onPostPage && k === "f") {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent("sl-toggle-focus"))
        return
      }
      if (onPostPage && k === "b") {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent("sl-toggle-bookmark"))
      }
    }

    const onOpenHelp = () => setHelpOpen(true)
    window.addEventListener("keydown", onKey)
    window.addEventListener("sl-open-shortcuts", onOpenHelp)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("sl-open-shortcuts", onOpenHelp)
      clearG()
    }
  }, [helpOpen, pathname, router, toast, zh])

  if (!helpOpen) return null

  const items = [
    { keys: ["⌘K", "/"], desc: zh ? "打开全局搜索与命令面板" : "Open search & command palette" },
    { keys: ["T"], desc: zh ? "切换日间 / 夜间模式" : "Toggle light / dark theme" },
    { keys: ["G", "H"], desc: zh ? "返回首页" : "Go to Home" },
    { keys: ["G", "A"], desc: zh ? "前往文章归档" : "Go to Archive" },
    { keys: ["G", "D"], desc: zh ? "进入写作台后台" : "Go to Studio Dashboard" },
    { keys: ["F"], desc: zh ? "切换专注阅读模式（文章页）" : "Toggle Focus reading (on post)" },
    { keys: ["B"], desc: zh ? "收藏 / 取消稍后阅读（文章页）" : "Bookmark article (on post)" },
    { keys: ["←", "→"], desc: zh ? "切换卷首精选（首页）" : "Switch featured post (on home)" },
    { keys: ["?"], desc: zh ? "打开 / 关闭此快捷键说明" : "Toggle this shortcut guide" },
  ]

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/35 backdrop-blur-md mask-in"
      role="dialog"
      aria-modal="true"
      aria-label={zh ? "快捷键一览" : "Keyboard shortcuts"}
      onClick={() => setHelpOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md glass-dialog border p-6 panel-in"
      >
        <div className="flex items-center justify-between pb-4 border-b border-[var(--yh-border)]/70">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-4 h-4 text-[var(--yh-accent)] stroke-[1.6]" />
            <h2 className="serif text-lg font-semibold text-[var(--yh-text)]">
              {zh ? "键盘快捷键" : "Keyboard Shortcuts"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            aria-label={zh ? "关闭" : "Close"}
            className="w-9 h-9 inline-flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="divide-y divide-[var(--yh-border)]/50 mt-2">
          {items.map((item) => (
            <li key={item.desc} className="py-2.5 flex items-center justify-between gap-4 text-[13px]">
              <span className="text-[var(--yh-text)]">{item.desc}</span>
              <span className="flex items-center gap-1 shrink-0">
                {item.keys.map((k, idx) => (
                  <kbd
                    key={`${k}-${idx}`}
                    className="mono text-[10px] px-1.5 py-0.5 min-w-[22px] text-center border border-[var(--yh-border)] bg-[var(--yh-bg)]/70 text-[var(--yh-muted)]"
                  >
                    {k}
                  </kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>

        <p className="mono text-[10px] tracking-[0.12em] uppercase text-[var(--yh-muted)]/75 mt-4 pt-3 border-t border-[var(--yh-border)]/60">
          {zh ? "按 Esc 或点击外部空白即可关闭" : "Press Esc or click outside to close"}
        </p>
      </div>
    </div>
  )
}
