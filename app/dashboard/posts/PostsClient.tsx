"use client"
import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Copy, ExternalLink, Globe, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react"
import { PANEL_CLS } from "@/components/ui/Panel"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { useToast } from "@/components/ui/Toast"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { DropdownSelect } from "@/components/ui/DropdownSelect"
import { useLang } from "@/lib/lang-context"
import { useSiteSettings } from "@/lib/settings-context"
import { PostsPageSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"

const iconActCls =
  "w-9 h-9 inline-flex items-center justify-center rounded-none text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--dash-accent)]"

export default function PostsPage() {
  const [posts, setPosts] = useState<any[]>([])
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [cats, setCats] = useState<any[]>([])
  const [q, setQ] = useState("")
  const [status, setStatus] = useState("all")
  const [catFilter, setCatFilter] = useState("all")
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [sort, setSort] = useState("updatedAt-desc")
  const siteSettings = useSiteSettings()
  const [pageSize, setPageSize] = useState(siteSettings.postsPerPage || 15)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [booted, setBooted] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [delId, setDelId] = useState<string | null>(null)
  const [bulkConfirm, setBulkConfirm] = useState(false)
  const { toast } = useToast()
  const { t, lang } = useLang()
  const zh = lang === "zh"

  const load = useCallback(async () => {
    const params = new URLSearchParams()
    if (q) params.set("q", q)
    if (status !== "all") params.set("status", status)
    const r = await loadList(`/api/posts?${params}`)
    setPosts(r.data)
    setLoadErr(r.error)
    setLoading(false)
    setBooted(true)
  }, [q, status])

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      load()
    }, 260)
    return () => clearTimeout(timer)
  }, [load])

  useEffect(() => {
    void loadList("/api/categories").then((r) => setCats(r.data))
  }, [])

  const filtered = (() => {
    let list = posts.filter((p) => {
      if (catFilter !== "all" && p.category?.slug !== catFilter && p.category?.name !== catFilter) return false
      if (featuredOnly && !p.featured) return false
      return true
    })
    if (sort === "featured-first") {
      return [...list].sort(
        (a, b) =>
          (b.featured ? 1 : 0) - (a.featured ? 1 : 0) ||
          new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
      )
    }
    const [key, dir] = sort.split("-")
    const mul = dir === "asc" ? 1 : -1
    list = [...list].sort((a, b) => {
      if (key === "title") {
        return mul * String(a.titleZh || a.title || "").localeCompare(String(b.titleZh || b.title || ""), "zh")
      }
      if (key === "views") return mul * ((a.viewCount || 0) - (b.viewCount || 0))
      if (key === "createdAt") return mul * (new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime())
      if (key === "publishedAt") return mul * (new Date(a.publishedAt || 0).getTime() - new Date(b.publishedAt || 0).getTime())
      return mul * (new Date(a.updatedAt || 0).getTime() - new Date(b.updatedAt || 0).getTime())
    })
    return list
  })()

  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)
  const allPagedSelected = paged.length > 0 && paged.every((p) => selected.has(p.id))
  const hasFilters = !!(q.trim() || status !== "all" || catFilter !== "all" || featuredOnly)

  const clearFilters = () => {
    setQ("")
    setStatus("all")
    setCatFilter("all")
    setFeaturedOnly(false)
    setPage(1)
  }

  const toggleSelect = useCallback(
    (id: string) =>
      setSelected((s) => {
        const n = new Set(s)
        if (n.has(id)) n.delete(id)
        else n.add(id)
        return n
      }),
    []
  )

  const toggleAll = useCallback(() => {
    if (allPagedSelected) {
      const ids = new Set(paged.map((p) => p.id))
      setSelected((prev) => {
        const n = new Set(prev)
        for (const id of ids) n.delete(id)
        return n
      })
    } else {
      setSelected((prev) => {
        const n = new Set(prev)
        for (const p of paged) n.add(p.id)
        return n
      })
    }
  }, [paged, allPagedSelected])

  const copyLink = useCallback(
    async (id: string) => {
      try {
        const url = `${location.origin}/posts/${id}`
        await navigator.clipboard.writeText(url)
        toast(zh ? "链接已复制" : "Link copied", "success")
      } catch {
        toast(zh ? "复制失败" : "Copy failed", "error")
      }
    },
    [toast, zh]
  )

  const confirmDel = useCallback(async () => {
    if (!delId) return
    setPosts((prev) => prev.filter((x) => x.id !== delId))
    setSelected((s) => {
      const n = new Set(s)
      n.delete(delId)
      return n
    })
    setDelId(null)
    const r = await fetch(`/api/posts/${delId}`, { method: "DELETE", cache: "no-store" })
    if (!r.ok) {
      toast(t.dashOpFail, "error")
      await load()
    } else toast(t.toastDeleted, "success")
  }, [delId, toast, load, t])

  const bulkSetStatus = useCallback(
    async (ns: "published" | "draft") => {
      if (selected.size === 0) return
      const ids = Array.from(selected)
      setPosts((prev) => prev.map((x) => (selected.has(x.id) ? { ...x, status: ns } : x)))
      let fail = 0
      for (const id of ids) {
        const r = await fetch(`/api/posts/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: ns }),
          cache: "no-store",
        })
        if (!r.ok) fail++
      }
      setSelected(new Set())
      if (fail > 0) {
        toast(t.dashOpFail, "error")
        await load()
      } else {
        toast(
          ns === "published"
            ? zh
              ? `已发布 ${ids.length} 篇`
              : `${ids.length} published`
            : zh
            ? `已下架 ${ids.length} 篇`
            : `${ids.length} moved to draft`,
          "success"
        )
      }
    },
    [selected, toast, t, load, zh]
  )

  const confirmBulkDel = useCallback(async () => {
    const ids = Array.from(selected)
    const idSet = new Set(ids)
    setPosts((prev) => prev.filter((x) => !idSet.has(x.id)))
    setBulkConfirm(false)
    let fail = 0
    for (const id of ids) {
      const r = await fetch(`/api/posts/${id}`, { method: "DELETE", cache: "no-store" })
      if (!r.ok) fail++
    }
    setSelected(new Set())
    if (fail > 0) {
      toast(t.dashOpFail, "error")
      await load()
    } else {
      toast(zh ? `已删除 ${ids.length} 篇` : `${ids.length} deleted`, "success")
    }
  }, [selected, toast, zh, t, load])

  const togglePublish = useCallback(
    async (p: any) => {
      const ns = p.status === "published" ? "draft" : "published"
      setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: ns } : x)))
      const r = await fetch(`/api/posts/${p.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: ns }),
        cache: "no-store",
      })
      if (r.ok) toast(ns === "published" ? t.toastPublished : t.toastUnpublished, "success")
      else {
        toast(t.dashOpFail, "error")
        setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: p.status } : x)))
      }
    },
    [toast, t]
  )

  const toggleFeatured = useCallback(
    async (p: any) => {
      setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, featured: !p.featured } : x)))
      const r = await fetch(`/api/posts/${p.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ featured: !p.featured }),
        cache: "no-store",
      })
      if (r.ok)
        toast(
          p.featured ? (zh ? "已取消精选" : "Unfeatured") : zh ? "已设为精选" : "Featured",
          "success"
        )
      else {
        toast(t.dashOpFail, "error")
        setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, featured: p.featured } : x)))
      }
    },
    [toast, zh, t]
  )

  const duplicate = useCallback(
    async (p: any) => {
      // 列表接口为了轻量不包含正文 content 与 pageConfig，复制前先拉取完整文章详情
      let full = p
      try {
        const detailRes = await fetch(`/api/posts/${p.id}`, { cache: "no-store" })
        if (detailRes.ok) full = await detailRes.json()
      } catch {}
      const suffix = `-copy-${Date.now()}`
      const baseSlug = String(full.slug || "post").slice(0, Math.max(2, 120 - suffix.length)).replace(/-+$/, "")
      const r = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: (full.title || "未命名") + " 副本",
          titleZh: (full.titleZh || full.title || "未命名") + " 副本",
          slug: `${baseSlug}${suffix}`,
          excerpt: full.excerpt ?? "",
          excerptZh: full.excerptZh ?? full.excerpt ?? "",
          content: full.content,
          status: "draft",
          categoryId: full.categoryId,
          tags: Array.isArray(full.tags) && full.tags.length ? full.tags : ["draft"],
          pageConfig: full.pageConfig || undefined,
          seoTitle: full.seoTitle || undefined,
          seoDescription: full.seoDescription || undefined,
          seoKeywords: Array.isArray(full.seoKeywords) ? full.seoKeywords : undefined,
          readTime: full.readTime || undefined,
          author: full.author || undefined,
          authorInitial: full.authorInitial || undefined,
        }),
        cache: "no-store",
      })
      if (r.ok) {
        toast(t.toastCopiedDraft, "success")
        const d = await r.json().catch(() => null)
        if (d?.id) {
          setPosts((prev) => [{ ...d, category: p.category, status: "draft", featured: false }, ...prev])
          setPage(1)
          return
        }
      } else {
        const j = await r.json().catch(() => ({}))
        toast(j.error || t.toastCopyFail, "error")
      }
      await load()
    },
    [toast, load, t]
  )

  if (loading && !booted) return <PostsPageSkeleton />

  const statusOptions = [
    { value: "all", label: zh ? "全部状态" : "All statuses" },
    { value: "published", label: t.dashPublished },
    { value: "draft", label: t.dashDraft },
    { value: "archived", label: zh ? "归档" : "Archived" },
  ]
  const catOptions = [
    { value: "all", label: zh ? "全部分类" : "All categories" },
    ...cats.map((c: any) => ({ value: c.slug, label: zh ? c.nameZh || c.name : c.name })),
  ]
  const featuredOptions = [
    { value: "0", label: zh ? "精选筛选" : "Featured" },
    { value: "1", label: zh ? "仅看精选" : "Featured only" },
  ]
  const sortOptions = [
    { value: "updatedAt-desc", label: zh ? "最近更新 ↓" : "Updated ↓" },
    { value: "updatedAt-asc", label: zh ? "最近更新 ↑" : "Updated ↑" },
    { value: "createdAt-desc", label: zh ? "创建时间 ↓" : "Created ↓" },
    { value: "createdAt-asc", label: zh ? "创建时间 ↑" : "Created ↑" },
    { value: "publishedAt-desc", label: zh ? "发布时间 ↓" : "Published ↓" },
    { value: "title-asc", label: zh ? "标题 A→Z" : "Title A→Z" },
    { value: "title-desc", label: zh ? "标题 Z→A" : "Title Z→A" },
    { value: "views-desc", label: zh ? "浏览量 ↓" : "Views ↓" },
    { value: "views-asc", label: zh ? "浏览量 ↑" : "Views ↑" },
    { value: "featured-first", label: zh ? "精选优先" : "Featured first" },
  ]
  const pageSizeOptions = [...new Set([10, 15, 25, 50, 100, siteSettings.postsPerPage || 15])]
    .filter((n) => n >= 1 && n <= 100)
    .sort((a, b) => a - b)
    .map((n) => ({
      value: String(n),
      label: `${n} / ${zh ? "页" : "page"}`,
    }))

  const renderStatusLabel = (p: any) => {
    if (p.status === "published" && p.publishedAt && new Date(p.publishedAt) > new Date()) {
      return `${t.dashScheduledPrefix} ${new Date(p.publishedAt).toLocaleDateString()}`
    }
    if (p.status === "published") return t.dashPublished
    if (p.status === "draft") return t.dashDraft
    if (p.status === "archived") return zh ? "归档" : "Archived"
    return p.status
  }

  return (
    <div className="max-w-[1320px] mx-auto space-y-5 pb-16 section-in">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--dash-border)]/80">
        <AdminTitle
          kicker={zh ? "稿件库 · MANUSCRIPTS" : "STUDIO · MANUSCRIPTS"}
          subtitle={
            zh
              ? `共 ${total} 篇文章，支持实时检索、批量状态调整与快速编排`
              : `${total} articles · search, filter, and publish with zero clutter`
          }
        >
          {t.dashPosts}
        </AdminTitle>
        <Link
          href="/dashboard/posts/new"
          className="min-h-[40px] px-4 inline-flex items-center gap-2 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[13px] font-medium hover:bg-[var(--dash-accent)] transition-colors"
        >
          <Plus className="w-3.5 h-3.5 stroke-[1.8]" />
          <span>{t.dashNewPost}</span>
        </Link>
      </div>

      {/* 吸顶和纸高模糊筛选条 */}
      <div className="sticky top-4 z-20 glass-bar border p-3.5 space-y-2.5">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-[var(--dash-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(1)
              }}
              placeholder={zh ? "搜索标题、摘要或标签…" : "Search title, excerpt, tags…"}
              className="w-full min-h-[38px] pl-9 pr-8 py-1.5 text-[13px] border border-[var(--dash-border)] rounded-none bg-[var(--dash-card)]/85 focus:bg-[var(--dash-card)] focus:border-[var(--dash-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--dash-accent)]/20 transition-colors"
            />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setQ("")
                  setPage(1)
                }}
                aria-label={zh ? "清除搜索" : "Clear search"}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <DropdownSelect
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
            options={statusOptions}
            ariaLabel={zh ? "状态筛选" : "Status"}
            className="w-[116px]"
          />
          <DropdownSelect
            value={catFilter}
            onChange={(v) => {
              setCatFilter(v)
              setPage(1)
            }}
            options={catOptions}
            ariaLabel={zh ? "分类筛选" : "Category"}
            className="w-[118px]"
          />
          <DropdownSelect
            value={featuredOnly ? "1" : "0"}
            onChange={(v) => {
              setFeaturedOnly(v === "1")
              setPage(1)
            }}
            options={featuredOptions}
            ariaLabel={zh ? "精选筛选" : "Featured"}
            className="w-[108px]"
          />
          <DropdownSelect
            value={sort}
            onChange={(v) => {
              setSort(v)
              setPage(1)
            }}
            options={sortOptions}
            ariaLabel={zh ? "排序" : "Sort"}
            className="w-[124px]"
          />
          <DropdownSelect
            value={String(pageSize)}
            onChange={(v) => {
              setPageSize(Number(v))
              setPage(1)
            }}
            options={pageSizeOptions}
            ariaLabel={zh ? "每页条数" : "Page size"}
            className="w-[96px]"
          />
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[38px] px-2.5 mono text-[11px] text-[var(--dash-muted)] hover:text-[var(--dash-accent)] transition-colors"
            >
              {zh ? "重置" : "Reset"}
            </button>
          )}
        </div>
      </div>

      {/* 稿件列表 */}
      <div className={`${PANEL_CLS} overflow-x-auto`}>
        <div className="min-w-[700px]">
          <div className="px-5 py-2.5 border-b border-[var(--dash-border)]/80 flex items-center gap-3 mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)] bg-[var(--dash-bg)]/45">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={allPagedSelected}
                onChange={toggleAll}
                className="accent-[var(--dash-accent)] w-3.5 h-3.5"
              />
              <span>{zh ? "全选本页" : "Select page"}</span>
            </label>
            <span className="ml-auto tabular-nums">
              {zh ? `${total} 篇 · 第 ${safePage} / ${totalPages} 页` : `${total} posts · Page ${safePage}/${totalPages}`}
            </span>
          </div>

          <div className="divide-y divide-[var(--dash-border)]/60">
            {paged.map((p) => {
              const isScheduled =
                p.status === "published" && p.publishedAt && new Date(p.publishedAt) > new Date()
              const dotCls = isScheduled
                ? "bg-[var(--dash-info)]"
                : p.status === "published"
                ? "bg-[var(--dash-ok)]"
                : p.status === "draft"
                ? "bg-[var(--dash-warn)]"
                : "bg-[var(--dash-muted)]/50"
              const isSelected = selected.has(p.id)
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-3.5 px-5 py-3.5 transition-colors group ${
                    isSelected ? "bg-[var(--dash-accent-soft)]/60" : "hover:bg-[var(--dash-bg)]/55"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(p.id)}
                    aria-label={p.titleZh || p.title || t.dashUntitled}
                    className="accent-[var(--dash-accent)] w-3.5 h-3.5 shrink-0"
                  />
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/posts/${p.id}`}
                        className="text-[14px] font-medium text-[var(--dash-text)] hover:text-[var(--dash-accent)] transition-colors truncate"
                      >
                        {(zh ? p.titleZh || p.title : p.title) || t.dashUntitled}
                      </Link>
                      {p.featured && (
                        <span className="shrink-0 mono text-[9px] tracking-[0.12em] uppercase px-1.5 py-0.5 border border-[var(--dash-accent)]/40 text-[var(--dash-accent)] leading-none">
                          {zh ? "精选" : "TOP"}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--dash-muted)] mt-1 truncate flex items-center gap-2">
                      <span>{zh ? p.category?.nameZh || p.category?.name || t.dashUncategorized : p.category?.name || t.dashUncategorized}</span>
                      <span className="opacity-40">·</span>
                      <span>{renderStatusLabel(p)}</span>
                      <span className="opacity-40">·</span>
                      <span className="mono tabular-nums">{new Date(p.createdAt).toLocaleDateString()}</span>
                      {typeof p.viewCount === "number" && (
                        <>
                          <span className="opacity-40">·</span>
                          <span className="mono tabular-nums">{p.viewCount} {zh ? "阅读" : "views"}</span>
                        </>
                      )}
                      {Array.isArray(p.tags) && p.tags.length > 0 && (
                        <>
                          <span className="opacity-40">·</span>
                          <span className="truncate">{p.tags.slice(0, 2).join(" / ")}</span>
                        </>
                      )}
                    </p>
                  </div>

                  {/* 极简动作列：主动作文字清晰 + 辅助动作安静图标 */}
                  <div className="flex items-center gap-0.5 shrink-0">
                    <Link
                      href={`/dashboard/posts/${p.id}`}
                      className="min-h-[34px] px-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--dash-text)] hover:text-[var(--dash-accent)] hover:bg-[var(--dash-bg)]/80 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 stroke-[1.6]" />
                      <span>{zh ? "编辑" : "Edit"}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => togglePublish(p)}
                      className="min-h-[34px] px-2.5 inline-flex items-center text-xs text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors"
                    >
                      {p.status === "published" ? (zh ? "下架" : "Unpublish") : zh ? "发布" : "Publish"}
                    </button>
                    <span className="w-px h-4 bg-[var(--dash-border)] mx-1" aria-hidden />
                    <button
                      type="button"
                      onClick={() => toggleFeatured(p)}
                      title={p.featured ? (zh ? "取消精选" : "Unfeature") : zh ? "设为精选" : "Feature"}
                      aria-label={p.featured ? (zh ? "取消精选" : "Unfeature") : zh ? "设为精选" : "Feature"}
                      className={`${iconActCls} ${p.featured ? "text-[var(--dash-accent)]" : ""}`}
                    >
                      <Star className={`w-3.5 h-3.5 stroke-[1.6] ${p.featured ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyLink(p.id)}
                      title={zh ? "复制文章链接" : "Copy link"}
                      aria-label={zh ? "复制文章链接" : "Copy link"}
                      className={iconActCls}
                    >
                      <Globe className="w-3.5 h-3.5 stroke-[1.6]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicate(p)}
                      title={zh ? "复制为草稿" : "Duplicate as draft"}
                      aria-label={zh ? "复制为草稿" : "Duplicate as draft"}
                      className={iconActCls}
                    >
                      <Copy className="w-3.5 h-3.5 stroke-[1.6]" />
                    </button>
                    <Link
                      href={`/posts/${p.id}`}
                      target="_blank"
                      title={zh ? "新窗口预览" : "View live"}
                      aria-label={zh ? "新窗口预览" : "View live"}
                      className={iconActCls}
                    >
                      <ExternalLink className="w-3.5 h-3.5 stroke-[1.6]" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDelId(p.id)}
                      title={t.dashDelete}
                      aria-label={t.dashDelete}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-none text-[var(--dash-muted)] hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--dash-danger)]"
                    >
                      <Trash2 className="w-3.5 h-3.5 stroke-[1.6]" />
                    </button>
                  </div>
                </div>
              )
            })}

            {paged.length === 0 &&
              (loadErr ? (
                <ListError onRetry={load} />
              ) : (
                <div className="p-14 text-center">
                  <p className="text-sm font-medium text-[var(--dash-text)]">
                    {loading ? (zh ? "加载中…" : "Loading…") : t.dashEmptyFiltered}
                  </p>
                  {!loading && (
                    <p className="text-xs text-[var(--dash-muted)] mt-1.5">
                      {zh ? "换个关键词试试，或重置筛选查看全部稿件" : "Try another keyword or reset filters"}
                    </p>
                  )}
                </div>
              ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-[var(--dash-border)]/80 bg-[var(--dash-bg)]/45 text-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
                className="px-3.5 min-h-[36px] inline-flex items-center border border-[var(--dash-border)] rounded-none bg-[var(--dash-card)]/80 text-[var(--dash-text)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--dash-muted)]/60 transition-colors"
              >
                {t.pagePrev}
              </button>
              <span className="mono text-[11px] tabular-nums text-[var(--dash-muted)]">
                {zh ? `第 ${safePage} / ${totalPages} 页 · 共 ${total} 篇` : `Page ${safePage}/${totalPages} · ${total} posts`}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
                className="px-3.5 min-h-[36px] inline-flex items-center border border-[var(--dash-border)] rounded-none bg-[var(--dash-card)]/80 text-[var(--dash-text)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--dash-muted)]/60 transition-colors"
              >
                {t.pageNext}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 底部悬浮高模糊批量操作条 */}
      {selected.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30">
          <div className="glass-dialog border px-4 py-2.5 flex items-center gap-3 text-xs animate-[ffIn_0.2s_var(--ease-out)]">
            <span className="mono text-[11px] text-[var(--dash-text)] font-medium tabular-nums">
              {zh ? `已选 ${selected.size} 篇` : `${selected.size} selected`}
            </span>
            <span className="w-px h-4 bg-[var(--dash-border)]" aria-hidden />
            <button
              type="button"
              onClick={() => void bulkSetStatus("published")}
              className="min-h-[34px] px-3 text-[var(--dash-text)] hover:text-[var(--dash-accent)] hover:bg-[var(--dash-bg)]/80 transition-colors font-medium"
            >
              {zh ? "批量发布" : "Publish"}
            </button>
            <button
              type="button"
              onClick={() => void bulkSetStatus("draft")}
              className="min-h-[34px] px-3 text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors"
            >
              {zh ? "批量下架" : "Draft"}
            </button>
            <button
              type="button"
              onClick={() => setBulkConfirm(true)}
              className="min-h-[34px] px-3 bg-[var(--dash-danger)] text-[var(--dash-danger-fg)] hover:bg-[var(--dash-danger-strong)] transition-colors font-medium"
            >
              {zh ? "批量删除" : "Delete"}
            </button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              aria-label={zh ? "取消选择" : "Clear selection"}
              className="w-8 h-8 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!delId}
        onOpenChange={(v) => !v && setDelId(null)}
        title={zh ? "确定删除这篇文章？" : "Delete this post?"}
        description={zh ? "将物理删除，不可恢复。" : "This will be permanently deleted."}
        confirmText={t.dashDelete}
        variant="danger"
        onConfirm={confirmDel}
      />
      <ConfirmDialog
        open={bulkConfirm}
        onOpenChange={setBulkConfirm}
        title={zh ? `批量删除 ${selected.size} 篇文章？` : `Delete ${selected.size} selected posts?`}
        description={zh ? "将物理删除选中的所有文章，不可恢复。" : "Selected posts will be permanently deleted."}
        confirmText={t.dashDelete}
        variant="danger"
        onConfirm={confirmBulkDel}
      />
    </div>
  )
}
