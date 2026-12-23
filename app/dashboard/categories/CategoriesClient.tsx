"use client"
import { useEffect, useState } from "react"
import { Pencil, Plus, Trash2, X } from "lucide-react"
import { PANEL_CLS } from "@/components/ui/Panel"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { useToast } from "@/components/ui/Toast"
import { useLang } from "@/lib/lang-context"
import { CategoriesPageSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"
import { inputCls } from "@/components/ui/Input"

type CatDraft = {
  id: string
  name: string
  nameZh: string
  slug: string
  description: string
  descriptionZh: string
}

const KNOWN_ART = new Set(["Design", "Build", "Lab", "Found", "Log"])

export default function CategoriesPage() {
  const [cats, setCats] = useState<any[]>([])
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState("")
  const [nameZh, setNameZh] = useState("")
  const [slug, setSlug] = useState("")
  const [desc, setDesc] = useState("")
  const [descZh, setDescZh] = useState("")
  const [loading, setLoading] = useState(true)
  const [delId, setDelId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<CatDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()
  const { t, lang } = useLang()
  const zh = lang === "zh"

  const load = async () => {
    const r = await loadList("/api/categories")
    setCats(r.data)
    setLoadErr(r.error)
    setLoading(false)
  }
  useEffect(() => {
    void load()
  }, [])

  const handleNameChange = (v: string) => {
    setName(v)
    if (!slug) {
      const auto = v
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
      if (auto) setSlug(auto)
    }
  }

  const create = async () => {
    if (!name.trim() || !slug.trim()) {
      toast(zh ? "英文名称与 Slug 为必填项" : "Name and Slug are required", "error")
      return
    }
    const r = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        nameZh: nameZh.trim(),
        slug: slug.trim(),
        description: desc.trim(),
        descriptionZh: descZh.trim(),
      }),
      cache: "no-store",
    })
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      toast(j.error || (zh ? "创建失败" : "Create failed"), "error")
      return
    }
    const created = await r.json().catch(() => null)
    toast(zh ? "分类已创建" : "Category created", "success")
    setName("")
    setNameZh("")
    setSlug("")
    setDesc("")
    setDescZh("")
    setShowCreate(false)
    if (created?.id) {
      setCats((prev) => [...prev, { ...created, _count: created._count ?? { posts: 0 } }])
    } else void load()
  }

  const startEdit = (c: any) => {
    setEditingId(c.id)
    setDraft({
      id: c.id,
      name: c.name || "",
      nameZh: c.nameZh || "",
      slug: c.slug || "",
      description: c.description || "",
      descriptionZh: c.descriptionZh || "",
    })
  }
  const cancelEdit = () => {
    setEditingId(null)
    setDraft(null)
  }

  const saveEdit = async () => {
    if (!draft) return
    if (!draft.name.trim() || !draft.slug.trim()) {
      toast(zh ? "名称和 Slug 必填" : "Name and Slug are required", "error")
      return
    }
    setSaving(true)
    const prev = cats
    setCats((list) => list.map((x) => (x.id === draft.id ? { ...x, ...draft } : x)))
    const r = await fetch(`/api/categories/${draft.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: draft.name,
        nameZh: draft.nameZh,
        slug: draft.slug,
        description: draft.description,
        descriptionZh: draft.descriptionZh,
      }),
      cache: "no-store",
    })
    setSaving(false)
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      toast(j.error || (zh ? "保存失败" : "Save failed"), "error")
      setCats(prev)
      return
    }
    toast(zh ? "已保存" : "Saved", "success")
    cancelEdit()
  }

  const confirmDel = async () => {
    if (!delId) return
    const removed = cats.find((c) => c.id === delId)
    setCats((prev) => prev.filter((c) => c.id !== delId))
    setDelId(null)
    const r = await fetch(`/api/categories/${delId}`, { method: "DELETE", cache: "no-store" })
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      toast(j.error || (zh ? "删除失败" : "Delete failed"), "error")
      if (removed) setCats((prev) => [...prev, removed])
    } else toast(zh ? "已删除" : "Deleted", "success")
  }

  if (loading) return <CategoriesPageSkeleton />

  return (
    <div className="max-w-4xl mx-auto space-y-6 section-in">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--dash-border)]/80">
        <AdminTitle
          kicker={zh ? "栏目编排 · TAXONOMY" : "STUDIO · TAXONOMY"}
          subtitle={
            zh
              ? `共 ${cats.length} 个板块 · 英文名称将同步决定前台封面版画色系`
              : `${cats.length} categories · English name maps to the editorial cover palette`
          }
        >
          {zh ? "分类" : "Categories"}
        </AdminTitle>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="min-h-[40px] px-4 inline-flex items-center gap-2 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[13px] font-medium hover:bg-[var(--dash-accent)] transition-colors"
        >
          {showCreate ? <X className="w-3.5 h-3.5 stroke-[1.8]" /> : <Plus className="w-3.5 h-3.5 stroke-[1.8]" />}
          <span>{showCreate ? t.cancel : zh ? "新建分类" : "New category"}</span>
        </button>
      </div>

      {loadErr && <ListError onRetry={load} />}

      {showCreate && (
        <div className={`${PANEL_CLS} p-5 space-y-4 animate-[ffIn_0.2s_var(--ease-out)]`}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]">
                {zh ? "英文名称 *" : "Name *"}
              </label>
              <input value={name} onChange={(e) => handleNameChange(e.target.value)} className={inputCls("md", "admin", "block mt-1.5")} placeholder="Design" />
            </div>
            <div>
              <label className="mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]">
                {zh ? "中文名称" : "Chinese Name"}
              </label>
              <input value={nameZh} onChange={(e) => setNameZh(e.target.value)} className={inputCls("md", "admin", "block mt-1.5")} placeholder="设计" />
            </div>
            <div>
              <label className="mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]">
                Slug *
              </label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className={inputCls("md", "admin", "block mt-1.5 font-mono")} placeholder="design" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]">
                {zh ? "英文描述" : "Description"}
              </label>
              <input value={desc} onChange={(e) => setDesc(e.target.value)} className={inputCls("md", "admin", "block mt-1.5")} placeholder={zh ? "可选" : "Optional"} />
            </div>
            <div>
              <label className="mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]">
                {zh ? "中文描述" : "Chinese desc"}
              </label>
              <input value={descZh} onChange={(e) => setDescZh(e.target.value)} className={inputCls("md", "admin", "block mt-1.5")} placeholder={zh ? "可选" : "Optional"} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="min-h-[38px] px-4 text-xs border border-[var(--dash-border)] text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={() => void create()}
              disabled={!name.trim() || !slug.trim()}
              className="min-h-[38px] px-5 bg-[var(--dash-text)] text-[var(--dash-bg)] text-xs font-medium hover:bg-[var(--dash-accent)] disabled:opacity-40 transition-colors"
            >
              {zh ? "确认创建" : "Create"}
            </button>
          </div>
        </div>
      )}

      <div className={`${PANEL_CLS} divide-y divide-[var(--dash-border)]/60`}>
        {cats.map((c) => {
          const shown = zh ? c.descriptionZh || c.description : c.description || c.descriptionZh
          const artCls = KNOWN_ART.has(c.name) ? `art-${c.name}` : "art-Generic"
          return (
            <div key={c.id} className="px-5 py-4 hover:bg-[var(--dash-bg)]/55 transition-colors">
              {editingId === c.id && draft ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] text-[var(--dash-muted)]">{zh ? "名称" : "Name"}</label>
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls("sm", "admin", "block mt-1")} />
                    </div>
                    <div>
                      <label className="text-[11px] text-[var(--dash-muted)]">{zh ? "中文" : "Chinese"}</label>
                      <input value={draft.nameZh} onChange={(e) => setDraft({ ...draft, nameZh: e.target.value })} className={inputCls("sm", "admin", "block mt-1")} />
                    </div>
                    <div>
                      <label className="text-[11px] text-[var(--dash-muted)]">Slug</label>
                      <input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={inputCls("sm", "admin", "block mt-1 font-mono")} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-[var(--dash-muted)]">{zh ? "描述" : "Description"}</label>
                      <input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={inputCls("sm", "admin", "block mt-1")} />
                    </div>
                    <div>
                      <label className="text-[11px] text-[var(--dash-muted)]">{zh ? "中文描述" : "Chinese desc"}</label>
                      <input value={draft.descriptionZh} onChange={(e) => setDraft({ ...draft, descriptionZh: e.target.value })} className={inputCls("sm", "admin", "block mt-1")} />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="px-4 min-h-[36px] inline-flex items-center text-xs border border-[var(--dash-border)] text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveEdit()}
                      disabled={saving}
                      className="px-4 min-h-[36px] inline-flex items-center text-xs bg-[var(--dash-text)] text-[var(--dash-bg)] hover:bg-[var(--dash-accent)] disabled:opacity-40 transition-colors font-medium"
                    >
                      {saving ? t.saving : t.save}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className={`${artCls} mt-1.5 w-3 h-3 shrink-0 border border-[var(--dash-border)]`}
                      style={{ backgroundColor: "var(--aa)" }}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[var(--dash-text)]">
                        {c.nameZh ? (
                          <>
                            <span>{c.nameZh}</span>
                            <span className="mono text-[11px] text-[var(--dash-muted)] ml-2 uppercase tracking-[0.12em]">
                              {c.name}
                            </span>
                          </>
                        ) : (
                          c.name
                        )}
                      </p>
                      <p className="text-xs text-[var(--dash-muted)] mt-1 truncate">
                        <span className="mono">/{c.slug}</span> ·{" "}
                        <span className="tabular-nums">
                          {c._count?.posts ?? 0} {zh ? "篇" : "posts"}
                        </span>
                        {shown ? ` · ${shown}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(c)}
                      title={zh ? "编辑分类" : "Edit category"}
                      aria-label={zh ? "编辑分类" : "Edit category"}
                      className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 stroke-[1.6]" />
                      <span>{zh ? "编辑" : "Edit"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDelId(c.id)}
                      title={zh ? "删除分类" : "Delete category"}
                      aria-label={zh ? "删除分类" : "Delete category"}
                      className="w-9 h-9 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5 stroke-[1.6]" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
        {cats.length === 0 && (
          <div className="p-14 text-center">
            <p className="text-sm font-medium text-[var(--dash-text)]">{t.catEmpty}</p>
            <p className="text-xs text-[var(--dash-muted)] mt-1.5">{t.catSlugHint}</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!delId}
        onOpenChange={(v) => !v && setDelId(null)}
        title={zh ? "删除这个分类？" : "Delete this category?"}
        description={zh ? "若该分类下仍有文章，系统将拒绝删除。" : "Cannot delete if this category still contains posts."}
        confirmText={zh ? "删除" : "Delete"}
        variant="danger"
        onConfirm={confirmDel}
      />
    </div>
  )
}
