"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  Folder,
  Image as ImageIcon,
  Settings,
  ExternalLink,
  Layers,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react"
import { signOut } from "next-auth/react"
import { useLang } from "@/lib/lang-context"
import { useSiteSettings } from "@/lib/settings-context"
import { LanguageSwitcher } from "@/components/LanguageSwitcher"
import { ThemeToggle } from "@/components/ThemeToggle"
import { BrandMark } from "@/components/ui/Panel"
import { APP_VERSION } from "@/lib/version"

const DEFAULT_GITHUB_URL = "https://github.com/yahajiang/SLOWLOG-1"

function GitHubGlyph({ className = "w-4 h-4 shrink-0" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const { t, lang } = useLang()
  const settings = useSiteSettings()
  const [collapsed, setCollapsed] = useState(false)

  const githubUrl =
    (Array.isArray(settings.socialLinks)
      ? settings.socialLinks.find((l) => /github/i.test(l.name) || /github\.com/i.test(l.url))?.url
      : undefined) || DEFAULT_GITHUB_URL

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("dash-sidebar-collapsed") === "1")
    } catch {}
  }, [])

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)")
    const apply = () => {
      if (mq.matches) {
        try {
          localStorage.setItem("dash-sidebar-collapsed-pre-auto", localStorage.getItem("dash-sidebar-collapsed") || "0")
        } catch {}
        setCollapsed(true)
      } else {
        try {
          setCollapsed(localStorage.getItem("dash-sidebar-collapsed") === "1")
        } catch {}
      }
    }
    apply()
    mq.addEventListener("change", apply)
    return () => mq.removeEventListener("change", apply)
  }, [])

  function toggleCollapsed() {
    setCollapsed((v) => {
      const next = !v
      try {
        localStorage.setItem("dash-sidebar-collapsed", next ? "1" : "0")
      } catch {}
      return next
    })
  }

  const nav = [
    { href: "/dashboard", label: t.dashOverview, icon: LayoutDashboard },
    { href: "/dashboard/posts", label: t.dashPosts, icon: FileText },
    { href: "/dashboard/notes", label: t.dashNotes, icon: MessageSquare },
    { href: "/dashboard/categories", label: t.dashCategories, icon: Folder },
    { href: "/dashboard/media", label: t.dashMedia, icon: ImageIcon },
    { href: "/dashboard/settings", label: t.dashSettings, icon: Settings },
  ]

  const rowBase =
    "relative flex items-center min-h-[44px] rounded-none transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--dash-accent)]"

  return (
    <aside
      className={`${collapsed ? "w-[68px]" : "w-[236px]"} shrink-0 glass-rail border-r flex flex-col h-screen sticky top-0 z-20 transition-[width] duration-[var(--duration-normal)] ease-[var(--ease-out)] overflow-hidden`}
    >
      {/* 品牌行 + 折叠按钮 */}
      <div className={`px-3 py-5 border-b border-[var(--glass-border)] flex flex-col ${collapsed ? "items-center gap-2" : "gap-2"}`}>
        <div className={`flex items-center w-full ${collapsed ? "justify-center" : "justify-between pl-2 pr-0.5"}`}>
          {!collapsed && (
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 min-w-0 hover:opacity-75 transition-opacity"
            >
              <BrandMark />
              <div className="min-w-0">
                <span className="serif block text-[16px] font-semibold tracking-tight leading-none text-[var(--dash-text)] truncate">
                  {lang === "zh" ? settings.siteName || "慢日志" : settings.siteNameEn || "SlowLog"}
                </span>
                <span className="mono block text-[9px] tracking-[0.22em] uppercase text-[var(--dash-muted)] mt-1 truncate">
                  {lang === "zh" ? "写作台 · STUDIO" : "EDITORIAL STUDIO"}
                </span>
              </div>
            </Link>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? t.dashExpand : t.dashCollapse}
            aria-expanded={!collapsed}
            title={collapsed ? t.dashExpand : t.dashCollapse}
            className="w-10 h-10 flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/70 rounded-none transition-colors shrink-0"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4 stroke-[1.6]" /> : <PanelLeftClose className="w-4 h-4 stroke-[1.6]" />}
          </button>
        </div>
      </div>

      {/* 快捷指令检索栏（⌘K） */}
      <div className={`pt-4 pb-1 ${collapsed ? "px-2" : "px-3"}`}>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("sl-open-search"))}
          title={lang === "zh" ? "快捷搜索与命令 (⌘K)" : "Quick search & commands (⌘K)"}
          aria-label={lang === "zh" ? "快捷搜索与命令" : "Quick search & commands"}
          className={`${rowBase} w-full border border-[var(--dash-border)]/80 bg-[var(--dash-bg)]/55 text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:border-[var(--dash-muted)]/60 ${
            collapsed ? "justify-center" : "gap-2.5 px-3 text-xs"
          }`}
        >
          <Search className="w-3.5 h-3.5 shrink-0 stroke-[1.6]" />
          {!collapsed && (
            <>
              <span className="truncate">{lang === "zh" ? "快速跳转 / 搜索" : "Quick jump…"}</span>
              <span className="ml-auto mono text-[10px] tracking-[0.08em] opacity-70">⌘K</span>
            </>
          )}
        </button>
      </div>

      {/* 主导航 */}
      <nav aria-label={t.dashOverview} className={`flex-1 py-4 space-y-0.5 ${collapsed ? "px-2" : "px-3"}`}>
        {!collapsed && (
          <p className="px-3 pb-2 mono text-[9px] tracking-[0.22em] uppercase text-[var(--dash-muted)]/75">
            {lang === "zh" ? "工作区" : "Workspace"}
          </p>
        )}
        {nav.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              title={item.label}
              aria-current={active ? "page" : undefined}
              className={`${rowBase} ${collapsed ? "justify-center w-full" : "gap-3 px-3 text-[13px]"} ${
                active
                  ? "bg-[var(--dash-accent-soft)] text-[var(--dash-text)] font-medium"
                  : "text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/65"
              }`}
            >
              {active && (
                <span className="absolute left-0 top-2 bottom-2 w-[2px] bg-[var(--dash-accent)]" aria-hidden />
              )}
              <Icon className={`w-4 h-4 shrink-0 stroke-[1.6] ${active ? "text-[var(--dash-accent)]" : ""}`} />
              {!collapsed && <span className="whitespace-nowrap overflow-hidden">{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* 底部实用区：前台 / GitHub / 主题 / 语言 / 登出 */}
      <div className={`p-3 border-t border-[var(--glass-border)] space-y-0.5 ${collapsed ? "flex flex-col items-center" : ""}`}>
        <Link
          href="/"
          title={t.dashFront}
          className={`${rowBase} ${collapsed ? "justify-center w-full" : "w-full gap-3 px-3 text-[13px]"} text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/65`}
        >
          <ExternalLink className="w-4 h-4 shrink-0 stroke-[1.6]" />
          {!collapsed && <span className="whitespace-nowrap">{t.dashFront}</span>}
        </Link>
        <a
          href="/design/showcase.html"
          title={lang === "zh" ? "设计展板" : "Design Showcase"}
          className={`${rowBase} ${collapsed ? "justify-center w-full" : "w-full gap-3 px-3 text-[13px]"} text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/65`}
        >
          <Layers className="w-4 h-4 shrink-0 stroke-[1.6]" />
          {!collapsed && <span className="whitespace-nowrap">{lang === "zh" ? "设计展板" : "Showcase"}</span>}
        </a>
        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="GitHub"
          className={`${rowBase} ${collapsed ? "justify-center w-full" : "w-full gap-3 px-3 text-[13px]"} text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/65`}
        >
          <GitHubGlyph className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="whitespace-nowrap">GitHub</span>}
        </a>
        <ThemeToggle variant={collapsed ? "icon" : "row"} />
        <LanguageSwitcher variant={collapsed ? "icon" : "row"} ghost />
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          title={t.dashLogout}
          className={`${rowBase} ${collapsed ? "justify-center w-full" : "w-full gap-3 px-3 text-[13px]"} text-[var(--dash-muted)] hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)]`}
        >
          <LogOut className="w-4 h-4 shrink-0 stroke-[1.6]" />
          {!collapsed && <span className="whitespace-nowrap">{t.dashLogout}</span>}
        </button>
        {!collapsed && (
          <p className="px-3 pt-2.5 mono text-[10px] tracking-[0.08em] text-[var(--dash-muted)]/70 whitespace-nowrap overflow-hidden tabular-nums">
            © {new Date().getFullYear()} {lang === "zh" ? "慢日志" : "SlowLog"} · {APP_VERSION}
          </p>
        )}
      </div>
    </aside>
  )
}
