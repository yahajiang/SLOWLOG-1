"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowUpRight, MessageSquare, Pencil, Plus, Settings, Upload } from "lucide-react"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { PANEL_CLS } from "@/components/ui/Panel"
import { useLang } from "@/lib/lang-context"
import { pickStudioMotto } from "@/lib/taglines"
import { formatDisplayDate } from "@/lib/relative-time"

type DashData = {
  total: number
  published: number
  draft: number
  archived?: number
  totalViews: number
  noteCount?: number
  catCount?: number
  mediaCount?: number
  recent: any[]
  topViews?: any[]
  recentNotes?: any[]
}

function MetricCell({
  label,
  value,
  href,
}: {
  label: string
  value: number | string
  href?: string
}) {
  const inner = (
    <div
      className={`${href ? "dash-glare group " : ""}px-4 py-4 h-full flex flex-col justify-between transition-colors ${
        href ? "hover:bg-[var(--dash-bg)]/60" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--dash-muted)] truncate">
          {label}
        </p>
        {href && (
          <ArrowUpRight className="w-3 h-3 text-[var(--dash-muted)]/50 group-hover:text-[var(--dash-accent)] transition-colors shrink-0" />
        )}
      </div>
      <p className="serif text-[26px] font-medium tracking-tight leading-none text-[var(--dash-text)] tabular-nums mt-3">
        {value}
      </p>
    </div>
  )
  if (!href) return inner
  return (
    <Link href={href} className="block h-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--dash-accent)]">
      {inner}
    </Link>
  )
}

export function DashboardHome({ data }: { data: DashData }) {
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
    noteCount = 0,
    catCount = 0,
    mediaCount = 0,
    recent = [],
    topViews = [],
    recentNotes = [],
  } = data || {}

  const statusLabel = (s: string) =>
    s === "published" ? t.dashPublished : s === "draft" ? t.dashDraft : zh ? "归档" : "Archived"
  const titleOf = (p: any) => (zh ? p.titleZh || p.title : p.title) || t.dashUntitled
  const catOf = (p: any) => (zh ? p.category?.nameZh || p.category?.name : p.category?.name) || ""
  const tagsOf = (p: any) =>
    Array.isArray(p.tags) ? p.tags.filter(Boolean).slice(0, 2).join(" · ") : ""

  return (
    <div className="max-w-[1320px] mx-auto space-y-7 section-in">
      {/* 顶部栏：编辑部衬线主标 + 即刻创作按钮 */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--dash-border)]/80">
        <AdminTitle
          kicker={zh ? "编辑部 · STUDIO OVERVIEW" : "STUDIO · OVERVIEW"}
          subtitle={motto}
        >
          {t.dashOverview}
        </AdminTitle>
        <div className="flex items-center gap-2.5">
          <Link
            href="/dashboard/notes"
            className="min-h-[40px] px-4 inline-flex items-center gap-2 border border-[var(--dash-border)] glass-card text-[13px] text-[var(--dash-text)] hover:border-[var(--dash-muted)]/60 transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 stroke-[1.6] text-[var(--dash-muted)]" />
            <span>{t.dashNewThought}</span>
          </Link>
          <Link
            href="/dashboard/posts/new"
            className="min-h-[40px] px-4 inline-flex items-center gap-2 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[13px] font-medium hover:bg-[var(--dash-accent)] transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[1.8]" />
            <span>{t.dashNewPost}</span>
          </Link>
        </div>
      </div>

      {/* 统一细线指标账本：和纸玻璃一体格网，告别碎片化小框 */}
      <div className={`${PANEL_CLS} grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 divide-x divide-y divide-[var(--dash-border)]/70`}>
        <MetricCell label={t.dashTotalPosts} value={total} href="/dashboard/posts" />
        <MetricCell label={t.dashPublished} value={published} href="/dashboard/posts" />
        <MetricCell label={t.dashDraft} value={draft} href="/dashboard/posts" />
        <MetricCell label={t.dashTotalViews} value={totalViews} />
        <MetricCell label={zh ? "随想" : "Thoughts"} value={noteCount} href="/dashboard/notes" />
        <MetricCell label={zh ? "分类" : "Categories"} value={catCount} href="/dashboard/categories" />
        <MetricCell label={zh ? "媒体" : "Media"} value={mediaCount} href="/dashboard/media" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* 左栏：最近稿件 */}
        <section className={`lg:col-span-2 ${PANEL_CLS}`}>
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--dash-border)]/80">
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-px bg-[var(--dash-accent)]" aria-hidden />
              <h2 className="text-[13px] font-semibold text-[var(--dash-text)] tracking-wide">
                {t.dashRecentPosts}
              </h2>
            </div>
            <Link
              href="/dashboard/posts"
              className="mono inline-flex items-center min-h-[36px] px-1 text-[11px] tracking-[0.12em] uppercase text-[var(--dash-muted)] hover:text-[var(--dash-accent)] transition-colors"
            >
              {t.dashViewAll}
            </Link>
          </div>
          <div className="divide-y divide-[var(--dash-border)]/60">
            {recent.map((p) => {
              const meta = [catOf(p), tagsOf(p)].filter(Boolean).join(" · ")
              const dotCls =
                p.status === "published"
                  ? "bg-[var(--dash-ok)]"
                  : p.status === "draft"
                  ? "bg-[var(--dash-warn)]"
                  : "bg-[var(--dash-muted)]/50"
              return (
                <Link
                  key={p.id}
                  href={`/dashboard/posts/${p.id}`}
                  className="group flex items-center gap-3.5 min-h-[54px] px-5 py-3 hover:bg-[var(--dash-bg)]/60 transition-colors"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}`}
                    title={statusLabel(p.status)}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-medium text-[var(--dash-text)] group-hover:text-[var(--dash-accent)] transition-colors truncate">
                        {titleOf(p)}
                      </p>
                      {p.featured && (
                        <span className="shrink-0 mono text-[9px] tracking-[0.12em] uppercase px-1.5 py-0.5 border border-[var(--dash-accent)]/40 text-[var(--dash-accent)] leading-none">
                          {zh ? "精选" : "TOP"}
                        </span>
                      )}
                      {p.status !== "published" && (
                        <span className="shrink-0 text-[10px] px-1.5 py-0.5 leading-none border border-[var(--dash-warn-border)] text-[var(--dash-warn)] bg-[var(--dash-warn-soft)]">
                          {statusLabel(p.status)}
                        </span>
                      )}
                    </div>
                    {meta && (
                      <p className="text-[11px] text-[var(--dash-muted)] mt-1 truncate">{meta}</p>
                    )}
                  </div>
                  <span className="mono text-[11px] text-[var(--dash-muted)] shrink-0 tabular-nums" suppressHydrationWarning>
                    {formatDisplayDate(p.updatedAt, lang)}
                  </span>
                </Link>
              )
            })}
            {recent.length === 0 && (
              <p className="text-sm text-[var(--dash-muted)] py-12 text-center">{t.dashNoPosts}</p>
            )}
          </div>
        </section>

        {/* 右栏：快捷台 + 随想与热读 */}
        <div className="space-y-5">
          <section className={PANEL_CLS}>
            <div className="flex items-center gap-2.5 px-5 py-3.5 border-b border-[var(--dash-border)]/80">
              <span className="w-3.5 h-px bg-[var(--dash-accent)]" aria-hidden />
              <h2 className="text-[13px] font-semibold text-[var(--dash-text)] tracking-wide">
                {t.dashQuickActions}
              </h2>
            </div>
            <div className="grid grid-cols-2 divide-x divide-y divide-[var(--dash-border)]/60">
              <Link
                href="/dashboard/posts/new"
                className="dash-glare flex flex-col gap-2 p-4 hover:bg-[var(--dash-bg)]/60 transition-colors group"
              >
                <Pencil className="w-4 h-4 stroke-[1.6] text-[var(--dash-accent)]" />
                <span className="text-[13px] font-medium text-[var(--dash-text)] group-hover:text-[var(--dash-accent)] transition-colors">
                  {t.dashNewPost}
                </span>
              </Link>
              <Link
                href="/dashboard/notes"
                className="dash-glare flex flex-col gap-2 p-4 hover:bg-[var(--dash-bg)]/60 transition-colors group"
              >
                <MessageSquare className="w-4 h-4 stroke-[1.6] text-[var(--dash-muted)] group-hover:text-[var(--dash-accent)] transition-colors" />
                <span className="text-[13px] font-medium text-[var(--dash-text)]">
                  {t.dashNewThought}
                </span>
              </Link>
              <Link
                href="/dashboard/media"
                className="dash-glare flex flex-col gap-2 p-4 hover:bg-[var(--dash-bg)]/60 transition-colors group"
              >
                <Upload className="w-4 h-4 stroke-[1.6] text-[var(--dash-muted)] group-hover:text-[var(--dash-accent)] transition-colors" />
                <span className="text-[13px] font-medium text-[var(--dash-text)]">
                  {zh ? "媒体上传" : "Media"}
                </span>
              </Link>
              <Link
                href="/dashboard/settings"
                className="dash-glare flex flex-col gap-2 p-4 hover:bg-[var(--dash-bg)]/60 transition-colors group"
              >
                <Settings className="w-4 h-4 stroke-[1.6] text-[var(--dash-muted)] group-hover:text-[var(--dash-accent)] transition-colors" />
                <span className="text-[13px] font-medium text-[var(--dash-text)]">
                  {zh ? "站点设置" : "Settings"}
                </span>
              </Link>
            </div>
          </section>

          <section className={PANEL_CLS}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--dash-border)]/80">
              <div className="flex items-center gap-2.5">
                <span className="w-3.5 h-px bg-[var(--dash-accent)]" aria-hidden />
                <h2 className="text-[13px] font-semibold text-[var(--dash-text)] tracking-wide">
                  {zh ? "最近随想" : "Recent thoughts"}
                </h2>
              </div>
              <Link
                href="/dashboard/notes"
                className="mono inline-flex items-center min-h-[36px] px-1 text-[11px] tracking-[0.12em] uppercase text-[var(--dash-muted)] hover:text-[var(--dash-accent)] transition-colors"
              >
                {t.dashViewAll}
              </Link>
            </div>
            {recentNotes.length === 0 ? (
              <p className="text-xs text-[var(--dash-muted)] px-5 py-5">{t.noThoughts}</p>
            ) : (
              <div className="divide-y divide-[var(--dash-border)]/60">
                {recentNotes.map((n) => (
                  <div key={n.id} className="px-5 py-3.5">
                    <p className="text-[13px] text-[var(--dash-text)] line-clamp-2 leading-relaxed">
                      {zh ? n.contentZh || n.content : n.content}
                    </p>
                    <p className="mono text-[10px] text-[var(--dash-muted)] mt-1.5 tabular-nums" suppressHydrationWarning>
                      {formatDisplayDate(n.createdAt, lang)}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {topViews.length > 0 && (
              <>
                <div className="px-5 py-2.5 border-t border-[var(--dash-border)]/80 bg-[var(--dash-bg)]/50">
                  <h3 className="mono text-[10px] font-medium text-[var(--dash-muted)] tracking-[0.2em] uppercase">
                    {zh ? "热读" : "Top reads"}
                  </h3>
                </div>
                <ol className="divide-y divide-[var(--dash-border)]/60">
                  {topViews.map((p, i) => (
                    <li key={p.id}>
                      <Link
                        href={`/posts/${p.id}`}
                        className="flex items-center gap-3 px-5 py-2.5 hover:bg-[var(--dash-bg)]/60 transition-colors group"
                      >
                        <span className="mono text-[10px] text-[var(--dash-muted)] w-4 shrink-0 tabular-nums">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="flex-1 min-w-0 text-[12px] text-[var(--dash-text)] truncate group-hover:text-[var(--dash-accent)] transition-colors">
                          {titleOf(p)}
                        </span>
                        <span className="mono text-[10px] text-[var(--dash-muted)] tabular-nums shrink-0">
                          {p.viewCount}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
