"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"

/**
 * 极细路由推进墨线（1.5px）：
 * 点击任意站内链接时，在视口顶端无声平滑滑出；路由就绪后立即收尾淡出。
 * 零布局占位、零弹窗遮挡，配合全站纯淡入达成“一镜到底”的连续感。
 */
export function RouteProgress() {
  const pathname = usePathname()
  const [phase, setPhase] = useState<"idle" | "loading" | "finishing">("idle")
  const [scale, setScale] = useState(0)
  const timerRef = useRef<number | null>(null)
  const safetyRef = useRef<number | null>(null)
  const activeRef = useRef(false)

  const clearTimers = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    if (safetyRef.current) window.clearTimeout(safetyRef.current)
    timerRef.current = null
    safetyRef.current = null
  }

  useEffect(() => {
    if (!activeRef.current) return
    activeRef.current = false
    clearTimers()
    setScale(1)
    setPhase("finishing")
    timerRef.current = window.setTimeout(() => {
      setPhase("idle")
      setScale(0)
    }, 260)
  }, [pathname])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const anchor = (e.target as HTMLElement | null)?.closest("a") as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.target && anchor.target !== "_self") return
      if (anchor.hasAttribute("download")) return
      const href = anchor.getAttribute("href")
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return
      try {
        const url = new URL(anchor.href, window.location.origin)
        if (url.origin !== window.location.origin) return
        // 仅跨路径跳转时触发进度条；同路径查询串翻页（?page=2）交由页面即时更新，避免卡在 76%
        if (url.pathname === window.location.pathname) return
      } catch {
        return
      }
      clearTimers()
      activeRef.current = true
      setPhase("loading")
      setScale(0.18)
      timerRef.current = window.setTimeout(() => {
        if (activeRef.current) setScale(0.76)
      }, 90)
      safetyRef.current = window.setTimeout(() => {
        activeRef.current = false
        setPhase("idle")
        setScale(0)
      }, 5000)
    }
    document.addEventListener("click", onClick, true)
    return () => {
      document.removeEventListener("click", onClick, true)
      clearTimers()
    }
  }, [])

  if (phase === "idle") return null

  return (
    <div
      aria-hidden
      className={`fixed top-0 left-0 right-0 z-[120] h-[1.5px] pointer-events-none transition-opacity duration-200 ${
        phase === "finishing" ? "opacity-0" : "opacity-85"
      }`}
    >
      <div
        className="h-full w-full origin-left bg-[var(--yh-accent)]"
        style={{
          transform: `scaleX(${scale})`,
          transition: phase === "finishing" ? "transform 160ms var(--ease-out)" : "transform 650ms var(--ease-out)",
        }}
      />
    </div>
  )
}
