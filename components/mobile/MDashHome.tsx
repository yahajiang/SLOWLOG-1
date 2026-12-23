"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { PANEL_CLS } from "@/components/ui/Panel"
import { useToast } from "@/components/ui/Toast"
import { useLang } from "@/lib/lang-context"
import { pickStudioMotto } from "@/lib/taglines"
import { formatDisplayDate } from "@/lib/relative-time"

function StatCell({
  label,
  value,
  href,
}: {
  label: string
  value: string | number
  href?: string
}) {
  const inner = (
    <div className="px-3.5 py-3.5 min-h-[72px] flex flex-col justify-between active:opacity-60 transition-opacity">
      <p className="mono text-[9px] tracking-[0.16em] uppercase text-[var(--dash-muted)] truncate">
        {label}
      </p>
      <p className="serif text-[22px] font-medium tracking-tight text-[var(--dash-text)] tabular-nums mt-1.5 leading-none">
        {value}
      </p>
    </div>
  )
  if (!href) return inner
  return <Link href={href} className="block">{inner}</Link>
}

/** 移动端数据概览 */
export function MDashHome({
  data,
}: {
  data: {
    total: number
    published: number
    draft: number
    totalViews: number
    recent: any[]
    noteCount?: number
    catCount?: number
    mediaCount?: number
  }
}) {
  const { toast } = useToast()
  const { t, lang } = useLang()
  const zh = lang === "zh"
  const [motto, setMotto] = useState(t.dashHomeSub)
  useEffect(() => {
    setMotto(pickStudioMotto(lang))
  }, [lang])
  const {
    total = 0,
    published = 0,
    draft = 0,
    totalViews = 0,
    recent = [],
    noteCount = 0,
    catCount = 0,
    mediaCount = 0,
  } = data ?? {}

  return (
    <div className="space-y-5 section-in">
      <AdminTitle kicker={zh ? "编辑部 · STUDIO" : "STUDIO · OVERVIEW"} subtitle={motto}>
        {t.dashOverview}
      </AdminTitle>

      {/* 统一细线指标格网 */}
      <div className={`${PANEL_CLS} grid grid-cols-2 divide-x divide-y divide-[var(--dash-border)]/70`}>
        <StatCell label={t.dashTotalPosts} value={total} href="/m/dashboard/posts" />
        <StatCell label={t.dashPublished} value={published} href="/m/dashboard/posts" />
        <StatCell label={t.dashDraft} value={draft} href="/m/dashboard/posts" />
        <StatCell label={t.dashTotalViews} value={totalViews} />
        <StatCell label={zh ? "随想" : "Notes"} value={noteCount} href="/m/dashboard/notes" />
        <StatCell label={zh ? "分类 / 媒体" : "Cats / Media"} value={`${catCount} / ${mediaCount}`} href="/m/dashboard/more" />
      </div>

      {/* 最近稿件 */}
      <section className={PANEL_CLS}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--dash-border)]/70">
          <div className="flex items-center gap-2">
            <span className="w-3 h-px bg-[var(--dash-accent)]" aria-hidden />
            <h2 className="text-[13px] font-semibold text-[var(--dash-text)]">{t.dashRecentPosts}</h2>
          </div>
          <Link
            href="/m/dashboard/posts"
            className="mono text-[11px] tracking-[0.1em] uppercase text-[var(--dash-accent)] min-h-[44px] flex items-center px-1 active:opacity-60"
          >
            {t.dashViewAll}
          </Link>
        </div>
        <div className="divide-y divide-[var(--dash-border)]/60">
          {recent.map((p) => {
            const dotCls =
              p.status === "published"
                ? "bg-[var(--dash-ok)]"
                : p.status === "draft"
                ? "bg-[var(--dash-warn)]"
                : "bg-[var(--dash-muted)]/50"
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toast(t.dashEditOnDesktop, "info")}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left min-h-[56px] transition-colors active:bg-[var(--dash-bg)]/60"
              >
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium text-[var(--dash-text)] truncate">
                    {zh ? p.titleZh || p.title : p.title}
                  </p>
                  <p className="text-[11px] text-[var(--dash-muted)] mt-0.5 truncate">
                    {(zh ? p.category?.nameZh || p.category?.name : p.category?.name) || "-"} ·{" "}
                    {p.status === "published" ? t.dashPublished : p.status === "draft" ? t.dashDraft : p.status}
                  </p>
                </div>
                <span className="mono text-[11px] text-[var(--dash-muted)] shrink-0 tabular-nums" suppressHydrationWarning>
                  {formatDisplayDate(p.updatedAt, lang)}
                </span>
              </button>
            )
          })}
          {recent.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-sm text-[var(--dash-muted)]">{t.dashNoPosts}</p>
            </div>
          )}
        </div>
      </section>

      {/* 快捷入口 */}
      <section className={`${PANEL_CLS} p-4`}>
        <div className="flex items-center gap-2 mb-3">
          <span className="w-3 h-px bg-[var(--dash-accent)]" aria-hidden />
          <h2 className="text-[13px] font-semibold text-[var(--dash-text)]">{t.dashQuickActions}</h2>
        </div>
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => toast(t.dashNewOnDesktop, "info")}
            className="block w-full py-3 bg-[var(--dash-text)] text-[var(--dash-bg)] text-sm text-center rounded-none font-medium min-h-[48px] active:opacity-70 transition-opacity"
          >
            {t.dashNewPost}
          </button>
          <Link
            href="/m/dashboard/notes"
            className="flex items-center justify-center w-full py-3 bg-transparent border border-[var(--dash-border)] text-[var(--dash-text)] text-sm text-center rounded-none min-h-[48px] active:bg-[var(--dash-bg)]/60 transition-colors"
          >
            {t.dashNewThought}
          </Link>
        </div>
      </section>
    </div>
  )
}
