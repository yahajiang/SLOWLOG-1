"use client"

import Link from "next/link"
import { useLang } from "@/lib/lang-context"
import { BrandMark } from "@/components/ui/Panel"
import { ThemeToggle } from "@/components/ThemeToggle"

export function MDashTopbar({ userName }: { userName: string }) {
  const { t, lang } = useLang()
  return (
    <header className="sticky top-0 z-40 glass-bar border-b">
      <div className="w-full mx-auto px-4 h-14 flex items-center justify-between gap-2">
        <Link href="/m/dashboard" className="flex items-center gap-2.5 min-w-0 active:opacity-60">
          <BrandMark className="w-6 h-6 text-[11px]" />
          <div className="min-w-0">
            <span className="serif font-semibold text-[15px] tracking-tight text-[var(--dash-text)] block leading-none truncate">
              {t.dashBrand}
            </span>
            <span className="mono text-[9px] tracking-[0.18em] uppercase text-[var(--dash-muted)] block mt-0.5 truncate">
              {lang === "zh" ? "写作台" : "Studio"}
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-1 shrink-0">
          {userName && (
            <span className="mono text-[10px] tracking-[0.12em] uppercase text-[var(--dash-muted)] max-w-[110px] truncate mr-1">
              {userName}
            </span>
          )}
          <ThemeToggle size="sm" />
        </div>
      </div>
    </header>
  )
}
