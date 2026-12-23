"use client"

import { useCallback, useEffect, useState } from "react"
import { Search, Star, X } from "lucide-react"
import { PANEL_CLS } from "@/components/ui/Panel"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { useToast } from "@/components/ui/Toast"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { DropdownSelect } from "@/components/ui/DropdownSelect"
import { ListItemSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"
import { useLang } from "@/lib/lang-context"
import { useSiteSettings } from "@/lib/settings-context"

/** 移动端文章管理：和纸磨砂筛选条 + 极简稿件卡片 */
export default function MobilePostsPage() {
  const [posts, setPosts] = useState<any[]>([])
  const [cats, setCats] = useState<any[]>([])
  const [q, setQ] = useState("")
  const [status, setStatus] = useState("all")
  const [catFilter, setCatFilter] = useState("all")
  const [sort, setSort] = useState("updatedAt-desc")
  const siteSettings = useSiteSettings()
  const [pageSize, setPageSize] = useState(siteSettings.postsPerPage || 15)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [delId, setDelId] = useState<string | null>(null)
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
  }, [q, status])

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(() => {
      void load()
    }, 260)
    return () => clearTimeout(timer)
  }, [load])

  useEffect(() => {
    void loadList("/api/categories").then((r) => setCats(r.data))
  }, [])

  const filtered = (() => {
    let list = posts.filter((p) => {
      if (catFilter !== "all" && p.category?.slug !== catFilter && p.category?.name !== catFilter) return false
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

  const confirmDel = useCallback(async () => {
    if (!delId) return
    setPosts((prev) => prev.filter((x) => x.id !== delId))
    setDelId(null)
    const r = await fetch(`/api/posts/${delId}`, { method: "DELETE", cache: "no-store" })
    if (r.ok) toast(t.dashDeleted, "success")
    else {
      toast(t.dashOpFail, "error")
      await load()
    }
  }, [delId, toast, load, t])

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
      if (r.ok) toast(p.featured ? (zh ? "已取消精选" : "Unfeatured") : zh ? "已设为精选" : "Featured", "success")
      else {
        toast(t.dashOpFail, "error")
        setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, featured: p.featured } : x)))
      }
    },
    [toast, t, zh]
  )

  const copyLink = useCallback(
    async (id: string) => {
      try {
        await navigator.clipboard.writeText(`${location.origin}/posts/${id}`)
        toast(t.toastCopiedLink, "success")
      } catch {
        toast(zh ? "复制失败" : "Copy failed", "error")
      }
    },
    [toast, t, zh]
  )

  const editNotice = useCallback(() => {
    toast(t.dashEditOnDesktop, "info")
  }, [toast, t])

  return (
    <div className="space-y-4 section-in">
      <AdminTitle kicker={zh ? "稿件库 · MANUSCRIPTS" : "STUDIO · POSTS"}>{t.dashPosts}</AdminTitle>

      <div className="relative z-20 glass-card border p-3.5 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--dash-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder={t.dashSearchFull}
            className="w-full min-h-[48px] pl-10 pr-10 py-2.5 text-base border border-[var(--dash-border)] rounded-none bg-[var(--dash-bg)]/70 focus:bg-[var(--dash-card)] focus:border-[var(--dash-accent)] focus:outline-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("")
                setPage(1)
              }}
              aria-label={zh ? "清除搜索" : "Clear search"}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-12 h-12 inline-flex items-center justify-center text-[var(--dash-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <DropdownSelect
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
            options={[
              { value: "all", label: t.dashAll },
              { value: "published", label: t.dashPublished },
              { value: "draft", label: t.dashDraft },
              { value: "archived", label: zh ? "归档" : "Archived" },
            ]}
            ariaLabel={t.dashAll}
            triggerClassName="min-h-[48px]"
          />
          <DropdownSelect
            value={catFilter}
            onChange={(v) => {
              setCatFilter(v)
              setPage(1)
            }}
            options={[
              { value: "all", label: zh ? "全部分类" : "All categories" },
              ...cats.map((c: any) => ({ value: c.slug, label: zh ? c.nameZh || c.name : c.name })),
            ]}
            ariaLabel={zh ? "分类" : "Category"}
            triggerClassName="min-h-[48px]"
          />
          <DropdownSelect
            value={sort}
            onChange={(v) => {
              setSort(v)
              setPage(1)
            }}
            options={[
              { value: "updatedAt-desc", label: zh ? "最近更新 ↓" : "Updated ↓" },
              { value: "updatedAt-asc", label: zh ? "最近更新 ↑" : "Updated ↑" },
              { value: "createdAt-desc", label: zh ? "创建时间 ↓" : "Created ↓" },
              { value: "publishedAt-desc", label: zh ? "发布时间 ↓" : "Published ↓" },
              { value: "title-asc", label: zh ? "标题 A→Z" : "Title A→Z" },
              { value: "views-desc", label: zh ? "浏览量 ↓" : "Views ↓" },
              { value: "featured-first", label: zh ? "精选优先" : "Featured first" },
            ]}
            ariaLabel={zh ? "排序" : "Sort"}
            triggerClassName="min-h-[48px]"
          />
          <DropdownSelect
            value={String(pageSize)}
            onChange={(v) => {
              setPageSize(Number(v))
              setPage(1)
            }}
            options={[...new Set([10, 15, 25, 50, siteSettings.postsPerPage || 15])]
              .filter((n) => n >= 1 && n <= 100)
              .sort((a, b) => a - b)
              .map((n) => ({
                value: String(n),
                label: `${n} / ${zh ? "页" : "page"}`,
              }))}
            ariaLabel={zh ? "每页条数" : "Page size"}
            triggerClassName="min-h-[48px]"
          />
        </div>

        <div className="flex items-center justify-between mono text-[11px] text-[var(--dash-muted)] tabular-nums pt-1">
          <span>{zh ? `${total} 篇 · 第 ${safePage}/${totalPages} 页` : `${total} posts · ${safePage}/${totalPages}`}</span>
        </div>
      </div>

      <div className={PANEL_CLS}>
        {loading ? (
          <div className="divide-y divide-[var(--dash-border)]/60">
            {Array.from({ length: 5 }).map((_, i) => (
              <ListItemSkeleton key={i} />
            ))}
          </div>
        ) : paged.length === 0 ? (
          loadErr ? (
            <ListError onRetry={load} />
          ) : (
            <div className="p-12 text-center text-sm text-[var(--dash-muted)]">{t.dashEmptyFiltered}</div>
          )
        ) : (
          <div className="divide-y divide-[var(--dash-border)]/60">
            {paged.map((p) => {
              const dotCls =
                p.status === "published"
                  ? "bg-[var(--dash-ok)]"
                  : p.status === "draft"
                  ? "bg-[var(--dash-warn)]"
                  : "bg-[var(--dash-muted)]/50"
              return (
                <div key={p.id} className="p-4 space-y-3">
                  <button
                    type="button"
                    onClick={editNotice}
                    className="w-full text-left min-h-[48px] flex items-start gap-2.5 active:opacity-60"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 ${dotCls}`} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <span className="text-[15px] font-medium text-[var(--dash-text)] line-clamp-2">
                        {(zh ? p.titleZh || p.title : p.title) || t.dashUntitled}
                        {p.featured && (
                          <span className="ml-1.5 mono text-[9px] tracking-[0.12em] uppercase px-1.5 py-0.5 align-middle border border-[var(--dash-accent)]/40 text-[var(--dash-accent)]">
                            {zh ? "精选" : "TOP"}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] text-[var(--dash-muted)] mt-1 block truncate">
                        {(zh ? p.category?.nameZh || p.category?.name : p.category?.name) || t.dashUncategorized} ·{" "}
                        {p.status === "published"
                          ? t.dashPublished
                          : p.status === "draft"
                          ? t.dashDraft
                          : zh
                          ? "归档"
                          : "Archived"}{" "}
                        · {new Date(p.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                  <div className="grid grid-cols-5 border border-[var(--dash-border)]/80 divide-x divide-[var(--dash-border)]/80">
                    <button
                      type="button"
                      onClick={() => void togglePublish(p)}
                      className="text-xs px-1 font-medium min-h-[48px] text-[var(--dash-text)] active:bg-[var(--dash-bg)]/80"
                    >
                      {p.status === "published" ? t.dashUnpublish : t.dashPublishAction}
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleFeatured(p)}
                      aria-label={p.featured ? (zh ? "取消精选" : "Unfeature") : zh ? "设为精选" : "Feature"}
                      className={`text-xs px-1 min-h-[48px] inline-flex items-center justify-center gap-1 transition-colors active:opacity-60 ${
                        p.featured ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)] font-medium" : "text-[var(--dash-muted)]"
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${p.featured ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyLink(p.id)}
                      className="text-xs px-1 min-h-[48px] text-[var(--dash-muted)] active:bg-[var(--dash-bg)]/80"
                    >
                      {t.dashLink}
                    </button>
                    <button
                      type="button"
                      onClick={editNotice}
                      className="text-xs px-1 min-h-[48px] text-[var(--dash-muted)] active:bg-[var(--dash-bg)]/80"
                    >
                      {t.dashEdit}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDelId(p.id)}
                      className="text-xs px-1 min-h-[48px] text-[var(--dash-danger)] active:bg-[var(--dash-danger-soft)]"
                    >
                      {t.dashDelete}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {totalPages > 1 && !loading && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--dash-border)]/80 bg-[var(--dash-bg)]/45 text-xs tabular-nums">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="px-3.5 border border-[var(--dash-border)] bg-[var(--dash-card)]/80 disabled:opacity-40 min-h-[48px] active:opacity-60"
            >
              {t.pagePrev}
            </button>
            <span className="mono text-[11px] text-[var(--dash-muted)]">
              {zh ? `第 ${safePage}/${totalPages} 页` : `${safePage}/${totalPages}`}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="px-3.5 border border-[var(--dash-border)] bg-[var(--dash-card)]/80 disabled:opacity-40 min-h-[48px] active:opacity-60"
            >
              {t.pageNext}
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!delId}
        onOpenChange={(v) => !v && setDelId(null)}
        title={t.editorDeleteConfirm}
        description={t.editorDeleteDesc(
          (() => {
            const target = posts.find((x) => x.id === delId)
            return target ? (zh ? target.titleZh || target.title : target.title) || target.id : ""
          })()
        )}
        confirmText={t.dashDelete}
        variant="danger"
        onConfirm={confirmDel}
      />
    </div>
  )
}
