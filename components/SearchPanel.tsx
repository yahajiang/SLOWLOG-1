"use client"

import {
  Archive,
  Bookmark,
  Clock,
  Home,
  Keyboard,
  Languages,
  Layers,
  Link2,
  Moon,
  PenLine,
  Search,
  Shuffle,
  X,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useLang } from "@/lib/lang-context"
import { useToast } from "@/components/ui/Toast"
import { mdInSiteTz } from "@/lib/relative-time"
import {
  READER_STORE_EVENT,
  getBookmarks,
  getRecentReads,
  type SavedArticle,
} from "@/lib/reader-store"

type IndexPost = {
  id: string
  title: string
  titleEn: string
  excerpt: string
  category: string
  tags: string[]
  date: string
  readTime: string
  body: string
  py?: string
  abbr?: string
}
type IndexThought = { id: string; text: string; date: string; py?: string; abbr?: string }
type IndexCat = { name: string; count: number; py?: string; abbr?: string }
type IndexData = {
  v: number
  posts: IndexPost[]
  thoughts: IndexThought[]
  categories: IndexCat[]
  offline?: boolean
}
type Row = {
  key: string
  group: string
  title: string
  meta: string
  kind: "post" | "cat" | "thought" | "bookmark" | "recent" | "action"
  href?: string
  onRun?: () => void
  icon?: React.ReactNode
  keywords?: string
}

export function SearchPanel() {
  const { t, lang, setLang } = useLang()
  const zh = lang === "zh"
  const { toast } = useToast()
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState<IndexData | null>(null)
  const [loading, setLoading] = useState(false)
  const [active, setActive] = useState(0)
  const [bookmarks, setBookmarks] = useState<SavedArticle[]>([])
  const [recents, setRecents] = useState<SavedArticle[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const indexRef = useRef<IndexData | null>(null)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  const syncReaderStore = useCallback(() => {
    setBookmarks(getBookmarks())
    setRecents(getRecentReads())
  }, [])

  const openPanel = useCallback(() => {
    prevFocusRef.current = document.activeElement as HTMLElement | null
    setQuery("")
    syncReaderStore()
    setOpen(true)
  }, [syncReaderStore])

  // 打开后在下一帧聚焦输入框，防止按 / 唤起时字符落入输入框
  useEffect(() => {
    if (!open) return
    const raf = requestAnimationFrame(() => {
      inputRef.current?.focus()
    })
    return () => cancelAnimationFrame(raf)
  }, [open])

  const closeTimerRef = useRef<number | null>(null)
  const requestClose = useCallback(() => {
    setClosing(true)
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
      setQuery("")
      closeTimerRef.current = null
      prevFocusRef.current?.focus?.()
      prevFocusRef.current = null
    }, 180)
  }, [])

  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    },
    []
  )

  useEffect(() => {
    syncReaderStore()
    window.addEventListener(READER_STORE_EVENT, syncReaderStore)
    return () => window.removeEventListener(READER_STORE_EVENT, syncReaderStore)
  }, [syncReaderStore])

  // 打开时懒加载搜索索引
  useEffect(() => {
    if (!open || indexRef.current) return
    const ctrl = new AbortController()
    setLoading(true)
    fetch("/api/search-index", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((d: IndexData) => {
        if (!d.offline) indexRef.current = d
        setIndex(d)
      })
      .catch((e: any) => {
        if (e?.name === "AbortError") return
        setIndex({ v: 1, posts: [], thoughts: [], categories: [], offline: true })
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [open])

  // 全局快捷键：/ 与 ⌘K 唤起，Esc 关闭
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName
      const typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable
      if (e.key === "Escape") {
        if (open) requestClose()
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        if (open) requestClose()
        else openPanel()
        return
      }
      if (typing) return
      if (e.key === "/") {
        e.preventDefault()
        openPanel()
      }
    }
    const onOpen = () => openPanel()
    window.addEventListener("keydown", onKey)
    window.addEventListener("sl-open-search", onOpen)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("sl-open-search", onOpen)
    }
  }, [open, openPanel, requestClose])

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const activeEl = listRef.current?.querySelector<HTMLElement>('[data-active="true"]')
    activeEl?.scrollIntoView({ block: "nearest" })
  }, [active, open])

  useEffect(() => {
    setOpen(false)
    setClosing(false)
    setQuery("")
  }, [pathname])

  const isMobileTree = pathname.startsWith("/m")
  const isTabletTree = pathname.startsWith("/t")
  const isDashboard = pathname.startsWith("/dashboard") || pathname.startsWith("/m/dashboard")
  const treePrefix = isMobileTree ? "/m" : isTabletTree ? "/t" : ""

  const toggleThemeAction = useCallback(() => {
    const nextDark = !document.documentElement.classList.contains("dark")
    document.documentElement.classList.toggle("dark", nextDark)
    try {
      localStorage.setItem("sl-theme", nextDark ? "dark" : "light")
    } catch {}
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute("content", nextDark ? "#14110d" : "#fefdfa")
    toast(nextDark ? (zh ? "已切换至夜间墨纸" : "Dark mode enabled") : zh ? "已切换至日间宣纸" : "Light mode enabled", "info")
  }, [toast, zh])

  const copyCurrentUrlAction = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast(zh ? "已复制当前页面链接" : "Current URL copied", "success")
    } catch {}
  }, [toast, zh])

  const randomArticleAction = useCallback(async () => {
    let pool = indexRef.current?.posts || []
    if (!pool.length) {
      try {
        const res = await fetch("/api/posts?status=published")
        const data = await res.json().catch(() => [])
        if (Array.isArray(data)) pool = data
      } catch {}
    }
    if (!pool.length) return
    const currentId = pathname.split("/posts/")[1]?.split("/")[0]
    const candidates = pool.filter((p) => p.id !== currentId)
    const picked = (candidates.length ? candidates : pool)[Math.floor(Math.random() * (candidates.length || pool.length))]
    if (picked) router.push(`${treePrefix}/posts/${picked.id}`)
  }, [pathname, router, treePrefix])

  const quickActions = useMemo<Row[]>(() => {
    const studioRows: Row[] = isDashboard
      ? [
          {
            key: "act-new-post",
            group: zh ? "写作台直达" : "Studio",
            title: zh ? "新建文章" : "New article",
            meta: "/dashboard/posts/new",
            kind: "action",
            href: "/dashboard/posts/new",
            icon: <PenLine className="w-3.5 h-3.5 text-[var(--yh-accent)] stroke-[1.6]" />,
            keywords: "new post write 写文章 新建",
          },
          {
            key: "act-dash-posts",
            group: zh ? "写作台直达" : "Studio",
            title: zh ? "文章管理" : "Manage posts",
            meta: "/dashboard/posts",
            kind: "action",
            href: isMobileTree ? "/m/dashboard/posts" : "/dashboard/posts",
            icon: <Archive className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
            keywords: "posts 稿件 文章管理",
          },
          {
            key: "act-dash-notes",
            group: zh ? "写作台直达" : "Studio",
            title: zh ? "随想管理" : "Manage thoughts",
            meta: "/dashboard/notes",
            kind: "action",
            href: isMobileTree ? "/m/dashboard/notes" : "/dashboard/notes",
            icon: <PenLine className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
            keywords: "notes thoughts 随想",
          },
          {
            key: "act-dash-settings",
            group: zh ? "写作台直达" : "Studio",
            title: zh ? "站点设置" : "Site settings",
            meta: "/dashboard/settings",
            kind: "action",
            href: isMobileTree ? "/m/dashboard/settings" : "/dashboard/settings",
            icon: <Keyboard className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
            keywords: "settings 配置 设置",
          },
        ]
      : []

    const common: Row[] = [
      {
        key: "act-random",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "随缘读一篇" : "Random article",
        meta: zh ? "发现" : "Discover",
        kind: "action",
        onRun: randomArticleAction,
        icon: <Shuffle className="w-3.5 h-3.5 text-[var(--yh-accent)] stroke-[1.6]" />,
        keywords: "random surprise 随便 随机 漫游",
      },
      {
        key: "act-theme",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "切换日间 / 夜间模式" : "Toggle light / dark theme",
        meta: "T",
        kind: "action",
        onRun: toggleThemeAction,
        icon: <Moon className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
        keywords: "theme dark light 夜间 日间 主题 暗色",
      },
      {
        key: "act-lang",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "切换界面语言 (中 / EN)" : "Switch language (EN / 中)",
        meta: zh ? "→ EN" : "→ 中文",
        kind: "action",
        onRun: () => setLang(zh ? "en" : "zh"),
        icon: <Languages className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
        keywords: "language english chinese 语言 英文 中文",
      },
      {
        key: "act-copy-url",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "复制当前页链接" : "Copy current URL",
        meta: zh ? "剪贴板" : "Clipboard",
        kind: "action",
        onRun: () => void copyCurrentUrlAction(),
        icon: <Link2 className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
        keywords: "copy url link share 复制 链接 分享",
      },
      {
        key: "act-home",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "前往首页" : "Go to Home",
        meta: "G H",
        kind: "action",
        href: treePrefix || "/",
        icon: <Home className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
        keywords: "home index 首页 主页",
      },
      {
        key: "act-archive",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "浏览文章归档" : "Browse Archive",
        meta: "G A",
        kind: "action",
        href: `${treePrefix}/archive`,
        icon: <Archive className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
        keywords: "archive timeline 归档 时间线",
      },
      {
        key: "act-showcase",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "打开设计展板" : "Open Design Showcase",
        meta: zh ? "UI / 交互" : "Exhibition",
        kind: "action",
        onRun: () => {
          window.location.href = "/design/showcase.html"
        },
        icon: <Layers className="w-3.5 h-3.5 text-[var(--yh-accent)] stroke-[1.6]" />,
        keywords: "showcase exhibition design ui 展板 设计 审美 交互",
      },
      {
        key: "act-shortcuts",
        group: zh ? "快捷指令" : "Actions",
        title: zh ? "查看全部快捷键" : "View keyboard shortcuts",
        meta: "?",
        kind: "action",
        onRun: () => window.dispatchEvent(new CustomEvent("sl-open-shortcuts")),
        icon: <Keyboard className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
        keywords: "shortcuts keys help 快捷键 帮助",
      },
      ...(!isDashboard
        ? [
            {
              key: "act-studio",
              group: zh ? "快捷指令" : "Actions",
              title: zh ? "进入写作台后台" : "Open Editorial Studio",
              meta: "G D",
              kind: "action" as const,
              href: isMobileTree ? "/m/dashboard" : "/dashboard",
              icon: <PenLine className="w-3.5 h-3.5 text-[var(--yh-muted)] stroke-[1.6]" />,
              keywords: "admin dashboard studio 后台 管理 写作台",
            },
          ]
        : []),
    ]
    return [...studioRows, ...common]
  }, [isDashboard, isMobileTree, treePrefix, zh, randomArticleAction, toggleThemeAction, copyCurrentUrlAction, setLang])

  const rows = useMemo<Row[]>(() => {
    const rawQ = query.trim()
    const commandOnly = rawQ.startsWith(">")
    const q = (commandOnly ? rawQ.slice(1) : rawQ).trim().toLowerCase()
    const out: Row[] = []

    if (!rawQ) {
      if (isDashboard) {
        out.push(...quickActions.slice(0, 8))
      }
      if (bookmarks.length > 0) {
        for (const b of bookmarks.slice(0, 4)) {
          out.push({
            key: "bm-" + b.id,
            group: zh ? "稍后阅读" : "Reading List",
            title: zh ? b.titleZh || b.title : b.title,
            meta: b.readTime || b.category || "",
            kind: "bookmark",
            href: `${treePrefix}/posts/${b.id}`,
            icon: <Bookmark className="w-3.5 h-3.5 text-[var(--yh-accent)] fill-current shrink-0 stroke-[1.6]" />,
          })
        }
      }
      if (recents.length > 0) {
        const bmSet = new Set(bookmarks.slice(0, 4).map((b) => b.id))
        for (const r of recents.filter((x) => !bmSet.has(x.id)).slice(0, 3)) {
          out.push({
            key: "rc-" + r.id,
            group: zh ? "最近阅读" : "Recently Read",
            title: zh ? r.titleZh || r.title : r.title,
            meta: r.readTime || "",
            kind: "recent",
            href: `${treePrefix}/posts/${r.id}`,
            icon: <Clock className="w-3.5 h-3.5 text-[var(--yh-muted)] shrink-0 stroke-[1.6]" />,
          })
        }
      }
      if (!isDashboard) {
        out.push(...quickActions.slice(0, 4))
      }
      if (index?.posts?.length) {
        for (const p of index.posts.slice(0, 5)) {
          out.push({
            key: "p" + p.id,
            group: zh ? "近期文章" : "Latest",
            title: zh ? p.title : p.titleEn || p.title,
            meta: p.date,
            kind: "post",
            href: `${treePrefix}/posts/${p.id}`,
          })
        }
      }
      return out
    }

    // 匹配快捷指令
    const matchedActions = quickActions.filter((a) => {
      if (!q) return true
      return (
        a.title.toLowerCase().includes(q) ||
        (a.keywords || "").toLowerCase().includes(q)
      )
    })

    if (commandOnly) {
      return matchedActions
    }

    if (!index) return matchedActions

    const isAlphaQ = /^[a-z]+$/.test(q)
    const pyHit = (py: string | undefined, abbr: string | undefined) =>
      isAlphaQ && !!q && ((py || "").includes(q) || (abbr || "").startsWith(q))

    const scored: { r: Row; s: number }[] = []
    for (const p of index.posts) {
      const title = zh ? p.title : p.titleEn || p.title
      const ex = p.excerpt
      const body = p.body
      let s = -1
      if (p.title.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q)) s = 30
      else if (pyHit(p.py, p.abbr)) s = 28
      else if (p.tags.some((x) => x.toLowerCase().includes(q))) s = 25
      else if (p.category.toLowerCase().includes(q) || pyHit((p.py || "").split(" ")[1], (p.abbr || "").split(" ")[1])) s = 20
      else if (ex.toLowerCase().includes(q)) s = 15
      else if (body.toLowerCase().includes(q)) s = 10
      if (s < 0) continue
      if (body.toLowerCase().indexOf(q) >= 0 && s === 10) s += Math.max(0, 6 - body.toLowerCase().indexOf(q) / 4000)
      scored.push({
        s,
        r: {
          key: "p" + p.id,
          group: zh ? "文章" : "Posts",
          title,
          meta: p.date + (p.readTime ? " · " + p.readTime : ""),
          kind: "post",
          href: `${treePrefix}/posts/${p.id}`,
        },
      })
    }

    const CAT_ZH: Record<string, string> = { Design: "设计", Build: "开发", Lab: "实验", Found: "发现", Log: "记录" }
    const CAT_PY: Record<string, string> = { Design: "sheji", Build: "kaifa", Lab: "shiyan", Found: "faxian", Log: "jilu" }
    const CAT_ABBR: Record<string, string> = { Design: "sj", Build: "kf", Lab: "sy", Found: "fx", Log: "jl" }
    for (const c of index.categories) {
      const zhLabel = CAT_ZH[c.name] || ""
      const zhHit =
        zhLabel.includes(q) || (CAT_PY[c.name] || "").includes(q) || (CAT_ABBR[c.name] || "").startsWith(q)
      if (c.name.toLowerCase().includes(q) || zhHit || pyHit(c.py, c.abbr)) {
        const catHref = isMobileTree ? "/m/archive" : `${treePrefix}/archive?category=${encodeURIComponent(c.name)}`
        scored.push({
          s: 18,
          r: {
            key: "c" + c.name,
            group: zh ? "分类" : "Categories",
            title: zhLabel ? `${zhLabel} · ${c.name}` : c.name,
            meta: c.count + (zh ? " 篇" : " posts"),
            kind: "cat",
            href: catHref,
          },
        })
      }
    }

    for (const n of index.thoughts) {
      if (n.text.toLowerCase().includes(q) || pyHit(n.py, n.abbr)) {
        scored.push({
          s: 8,
          r: {
            key: "t" + n.id,
            group: zh ? "随想" : "Thoughts",
            title: n.text,
            meta: mdInSiteTz(n.date),
            kind: "thought",
            href: `${treePrefix || ""}/#thoughts`,
          },
        })
      }
    }

    scored.sort((a, b) => b.s - a.s)
    for (const { r } of scored.slice(0, 12)) out.push(r)
    for (const act of matchedActions.slice(0, 4)) out.push(act)
    return out
  }, [index, query, zh, treePrefix, isMobileTree, isDashboard, bookmarks, recents, quickActions])

  useEffect(() => {
    setActive(0)
  }, [query])

  const executeRow = (r: Row) => {
    setOpen(false)
    setQuery("")
    if (r.onRun) {
      r.onRun()
      return
    }
    if (r.href) router.push(r.href)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((i) => (rows.length ? (i + 1) % rows.length : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((i) => (rows.length ? (i - 1 + rows.length) % rows.length : 0))
    } else if (e.key === "Enter") {
      e.preventDefault()
      const r = rows[active]
      if (r) executeRow(r)
    }
  }

  function highlight(text: string, q: string) {
    const clean = q.startsWith(">") ? q.slice(1).trim() : q
    if (!clean) return text
    const i = text.toLowerCase().indexOf(clean.toLowerCase())
    if (i < 0) return text
    return (
      <>
        {text.slice(0, i)}
        <mark
          style={{
            background: "color-mix(in oklab, var(--yh-accent) 18%, transparent)",
            color: "var(--yh-text)",
            padding: "0 2px",
          }}
        >
          {text.slice(i, i + clean.length)}
        </mark>
        {text.slice(i + clean.length)}
      </>
    )
  }

  if (!open) return null

  let lastGroup = ""
  const rendered: React.ReactNode[] = []
  rows.forEach((r, i) => {
    if (r.group !== lastGroup) {
      lastGroup = r.group
      rendered.push(
        <div
          key={"g" + i}
          className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]/75 px-5 pt-4 pb-1.5"
        >
          {r.group}
        </div>
      )
    }
    rendered.push(
      <div
        key={r.key}
        id={`sp-opt-${i}`}
        role="option"
        aria-selected={i === active}
        data-active={i === active || undefined}
        onClick={() => executeRow(r)}
        onMouseEnter={() => setActive(i)}
        className="sp-item min-h-[46px] flex items-center gap-3 px-5 py-2 cursor-pointer transition-colors duration-[var(--duration-fast)]"
        style={{
          borderLeft: i === active ? "2px solid var(--yh-accent)" : "2px solid transparent",
          background: i === active ? "color-mix(in oklab, var(--yh-border) 32%, transparent)" : "transparent",
        }}
      >
        {r.icon && <span className="shrink-0">{r.icon}</span>}
        <span className="text-[13.5px] text-[var(--yh-text)] truncate">{highlight(r.title, query.trim())}</span>
        <span className="ml-auto mono text-[10px] tabular-nums text-[var(--yh-muted)]/80 whitespace-nowrap">
          {r.meta}
        </span>
      </div>
    )
  })

  const qEmpty = query.trim() !== "" && rows.length === 0

  return (
    <div
      className={closing ? "mask-out" : "mask-in"}
      onClick={requestClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(20,17,13,.32)",
        WebkitBackdropFilter: "blur(12px)",
        backdropFilter: "blur(12px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: "11vh",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t.searchGlobalAria}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`glass-dialog border ${closing ? "panel-out" : "panel-in"}`}
        style={{ width: 580, maxWidth: "92%", overflow: "hidden" }}
      >
        <div className="flex items-center gap-3 pl-5 pr-2 py-2 border-b border-[var(--yh-border)]/80">
          <Search className="w-4 h-4 text-[var(--yh-muted)] shrink-0 stroke-[1.6]" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-controls="sp-listbox"
            aria-activedescendant={rows[active] ? `sp-opt-${active}` : undefined}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={
              zh
                ? "搜索文章、分类、随想，或输入 > 执行快捷指令…"
                : "Search posts, categories, or type > for commands…"
            }
            spellCheck={false}
            className="flex-1 min-h-[44px] border-none outline-none bg-transparent text-[14.5px] text-[var(--yh-text)] caret-[var(--yh-accent)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("")
                inputRef.current?.focus()
              }}
              className="w-10 h-10 inline-flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
              aria-label={zh ? "清空关键词" : "Clear search"}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={requestClose}
            className="mono text-[10px] tracking-[0.12em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] px-3 min-h-[44px] inline-flex items-center transition-colors"
            aria-label={zh ? "关闭搜索" : "Close search"}
          >
            Esc
          </button>
        </div>

        <div ref={listRef} id="sp-listbox" role="listbox" style={{ maxHeight: 390, overflowY: "auto", minHeight: 130 }} className="pb-2">
          {loading && !rows.length && (
            <div className="px-5 py-8 text-center text-[12px] text-[var(--yh-muted)]">
              {zh ? "索引加载中…" : "Loading index…"}
            </div>
          )}
          {!loading && index?.offline && !rows.length && (
            <div className="px-5 py-8 text-center text-[12px] text-[var(--yh-muted)]">
              {zh ? "索引暂不可用，稍后再试" : "Index unavailable, try later"}
            </div>
          )}
          {rendered}
          {!loading && qEmpty && (
            <div className="px-6 py-10 text-center">
              <p className="text-[13px] text-[var(--yh-text)]">
                {zh ? `没有找到「${query.trim()}」相关内容` : `Nothing found for “${query.trim()}”`}
              </p>
              <p className="text-[12px] text-[var(--yh-muted)] mt-1.5">
                {zh ? "换一个更短的关键词，或输入 > 查看快捷指令" : "Try a shorter keyword or type > for commands"}
              </p>
            </div>
          )}
        </div>

        <div className="hidden sm:flex mono items-center gap-4 px-5 py-2.5 border-t border-[var(--yh-border)]/70 text-[10px] text-[var(--yh-muted)]/80">
          <span>↑↓ {zh ? "选择" : "Navigate"}</span>
          <span>Enter {zh ? "执行" : "Run"}</span>
          <span>&gt; {zh ? "仅看指令" : "Commands"}</span>
          <span className="ml-auto">? {zh ? "快捷键" : "Shortcuts"}</span>
        </div>
      </div>
    </div>
  )
}
