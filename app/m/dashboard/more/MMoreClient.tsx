"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronRight, ExternalLink, Layers, LogOut, MonitorSmartphone } from "lucide-react"
import { signOut } from "next-auth/react"
import { PANEL_CLS } from "@/components/ui/Panel"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { useToast } from "@/components/ui/Toast"
import { ListItemSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"
import { useLang } from "@/lib/lang-context"
import { useSiteSettings } from "@/lib/settings-context"
import { LanguageSwitcher } from "@/components/LanguageSwitcher"

const DEFAULT_GITHUB_URL = "https://github.com/yahajiang/SLOWLOG-1"

/** 移动端更多：分类/媒体浏览 + 管理入口 + 语言/GitHub/前台/桌面版/登出 */
export default function MobileMorePage() {
  const [cats, setCats] = useState<any[]>([])
  const [media, setMedia] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const { toast } = useToast()
  const { t, lang } = useLang()
  const zh = lang === "zh"
  const settings = useSiteSettings()
  const githubUrl =
    (Array.isArray(settings.socialLinks)
      ? settings.socialLinks.find((l) => /github/i.test(l.name) || /github\.com/i.test(l.url))?.url
      : undefined) || DEFAULT_GITHUB_URL

  const load = async () => {
    const [c, m] = await Promise.all([loadList("/api/categories"), loadList("/api/media?page=1&pageSize=9")])
    setCats(c.data)
    setMedia(m.data.slice(0, 9))
    setLoadErr(c.error ?? m.error)
    setLoading(false)
  }
  useEffect(() => {
    void load()
  }, [])

  const copyMedia = async (url: string) => {
    await navigator.clipboard.writeText(url)
    toast(t.toastCopiedLink, "success")
  }

  function goDesktop() {
    document.cookie = "view=desktop; path=/; max-age=31536000"
    window.location.href = "/dashboard"
  }

  return (
    <div className="space-y-5 section-in">
      {loadErr && !loading && <ListError onRetry={() => void load()} />}
      <AdminTitle kicker={zh ? "更多工具 · MORE" : "STUDIO · MORE"}>{t.dashMore}</AdminTitle>

      <section className={PANEL_CLS}>
        <div className="flex items-center gap-2 px-4 pt-4 pb-2">
          <span className="w-3 h-px bg-[var(--dash-accent)]" aria-hidden />
          <h2 className="text-[13px] font-semibold text-[var(--dash-text)]">{t.dashBrowseCats}</h2>
        </div>
        {loading ? (
          <div className="divide-y divide-[var(--dash-border)]/60">
            <ListItemSkeleton />
            <ListItemSkeleton />
          </div>
        ) : cats.length === 0 ? (
          <p className="p-6 text-center text-sm text-[var(--dash-muted)]">{t.dashNoCats}</p>
        ) : (
          <div className="divide-y divide-[var(--dash-border)]/60">
            {cats.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-4 py-3 min-h-[52px]">
                <p className="text-sm font-medium text-[var(--dash-text)]">
                  {c.name} {c.nameZh && <span className="text-[var(--dash-muted)]">/ {c.nameZh}</span>}
                </p>
                <span className="mono text-xs text-[var(--dash-muted)] tabular-nums">
                  {t.dashPostsCount(c._count?.posts ?? 0)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={PANEL_CLS}>
        <div className="flex items-center gap-2 px-4 pt-4 pb-2">
          <span className="w-3 h-px bg-[var(--dash-accent)]" aria-hidden />
          <h2 className="text-[13px] font-semibold text-[var(--dash-text)]">{t.dashBrowseMedia}</h2>
        </div>
        {loading ? (
          <div className="grid grid-cols-3 gap-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-square bg-[var(--dash-border)]/40 animate-pulse" />
            ))}
          </div>
        ) : media.length === 0 ? (
          <p className="p-6 text-center text-sm text-[var(--dash-muted)]">{t.dashNoImages}</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 p-4">
            {media.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => void copyMedia(m.url)}
                className="aspect-square bg-[var(--dash-bg)] border border-[var(--dash-border)] overflow-hidden active:opacity-70"
                title={m.filename}
              >
                <img src={m.url} alt={m.alt || m.filename} loading="lazy" decoding="async" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
        <p className="px-4 pb-3 text-[11px] text-[var(--dash-muted)]">{t.dashMediaHint}</p>
      </section>

      <section className={PANEL_CLS}>
        <div className="flex items-center gap-2 px-4 pt-4 pb-2">
          <span className="w-3 h-px bg-[var(--dash-accent)]" aria-hidden />
          <h2 className="text-[13px] font-semibold text-[var(--dash-text)]">{t.dashManageGroup}</h2>
        </div>
        <div className="divide-y divide-[var(--dash-border)]/60">
          <Link
            href="/m/dashboard/categories"
            className="flex items-center justify-between px-4 py-3 min-h-[54px] active:bg-[var(--dash-bg)]/60"
          >
            <span className="text-sm text-[var(--dash-text)]">{t.dashCatManage}</span>
            <ChevronRight className="w-4 h-4 text-[var(--dash-muted)]" aria-hidden />
          </Link>
          <div className="px-1">
            <LanguageSwitcher variant="row" ghost />
          </div>
          <Link
            href="/m"
            className="flex items-center justify-between px-4 py-3 min-h-[54px] active:bg-[var(--dash-bg)]/60"
          >
            <span className="text-sm text-[var(--dash-text)] flex items-center gap-2.5">
              <ExternalLink className="w-4 h-4 text-[var(--dash-muted)] stroke-[1.6]" />
              <span>{t.dashFront}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--dash-muted)]" aria-hidden />
          </Link>
          <a
            href="/design/showcase.html"
            className="flex items-center justify-between px-4 py-3 min-h-[54px] active:bg-[var(--dash-bg)]/60"
          >
            <span className="text-sm text-[var(--dash-text)] flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-[var(--dash-muted)] stroke-[1.6]" />
              <span>{zh ? "设计展板" : "Showcase"}</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--dash-muted)]" aria-hidden />
          </a>
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3 min-h-[54px] active:bg-[var(--dash-bg)]/60"
          >
            <span className="text-sm text-[var(--dash-text)] flex items-center gap-2.5">
              <svg className="w-4 h-4 text-[var(--dash-muted)]" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              <span>GitHub</span>
            </span>
            <ChevronRight className="w-4 h-4 text-[var(--dash-muted)]" aria-hidden />
          </a>
        </div>
        <p className="px-4 py-3 text-[11px] leading-relaxed text-[var(--dash-muted)] border-t border-[var(--dash-border)]/50">
          {t.dashDesktopOnlyFields}
        </p>
      </section>

      <section className="space-y-2.5">
        <button
          type="button"
          onClick={goDesktop}
          className="w-full flex items-center justify-center gap-2 py-3 glass-card border text-sm min-h-[48px] active:opacity-70"
        >
          <MonitorSmartphone className="w-4 h-4 stroke-[1.6]" /> {t.dashDesktopAdmin}
        </button>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/m/login" })}
          className="w-full flex items-center justify-center gap-2 py-3 text-sm text-[var(--dash-danger)] glass-card border min-h-[48px] active:opacity-70"
        >
          <LogOut className="w-4 h-4 stroke-[1.6]" /> {t.dashLogout}
        </button>
      </section>
    </div>
  )
}
