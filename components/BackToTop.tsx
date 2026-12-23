"use client"

import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"
import { useLang } from "@/lib/lang-context"

/**
 * 静谧返回顶部按钮：
 * 滚动超过 420px 后在右下角悄然浮现，内嵌 1.2px SVG 圆环实时映射阅读深度；
 * 点击平滑回顶，零侵入感。
 */
export function BackToTop({ bottomOffset = 24 }: { bottomOffset?: number }) {
  const { lang } = useLang()
  const zh = lang === "zh"
  const [visible, setVisible] = useState(false)
  const [pct, setPct] = useState(0)

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const y = window.scrollY
        const max = document.documentElement.scrollHeight - window.innerHeight
        const nextPct = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0
        setPct(nextPct)
        setVisible(y > 420)
      })
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const scrollTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
  }

  const r = 15
  const c = 2 * Math.PI * r

  return (
    <button
      type="button"
      onClick={scrollTop}
      aria-label={zh ? "返回顶部" : "Back to top"}
      title={zh ? `返回顶部 (${Math.round(pct * 100)}%)` : `Back to top (${Math.round(pct * 100)}%)`}
      style={{ bottom: bottomOffset }}
      className={`fixed right-5 sm:right-6 z-30 w-11 h-11 glass-surface border inline-flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] hover:border-[var(--yh-muted)]/60 transition-[opacity,color,border-color] duration-[var(--duration-normal)] ${
        visible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
    >
      <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 44 44" aria-hidden>
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--yh-border)" strokeWidth="1" opacity="0.65" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="var(--yh-accent)"
          strokeWidth="1.25"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <ArrowUp className="w-3.5 h-3.5 stroke-[1.7] relative z-[1]" />
    </button>
  )
}
