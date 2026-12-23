"use client"

import { useEffect, useState } from "react"
import { PANEL_CLS } from "@/components/ui/Panel"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { useToast } from "@/components/ui/Toast"
import { ListItemSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"
import { useLang } from "@/lib/lang-context"

type CatDraft = {
  id: string
  name: string
  nameZh: string
  slug: string
  description: string
  descriptionZh: string
}

const KNOWN_ART = new Set(["Design", "Build", "Lab", "Found", "Log"])

/** 移动端分类管理：板块色标 + 和纸卡片 */
export default function MobileCategoriesPage() {
  const [cats, setCats] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState("")
  const [nameZh, setNameZh] = useState("")
  const [slug, setSlug] = useState("")
  const [desc, setDesc] = useState("")
  const [descZh, setDescZh] = useState("")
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

  async function create() {
    if (!name || !slug) {
      toast(t.catNeedName, "error")
      return
    }
    setCreating(true)
    const r = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, nameZh, slug, description: desc, descriptionZh: descZh }),
      cache: "no-store",
    })
    setCreating(false)
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      toast(j.error || t.catCreateFail, "error")
      return
    }
    const created = await r.json().catch(() => null)
    toast(t.catCreated, "success")
    setName("")
    setNameZh("")
    setSlug("")
    setDesc("")
    setDescZh("")
    setShowForm(false)
    if (created?.id) setCats((prev) => [...prev, { ...created, _count: created._count ?? { posts: 0 } }])
    else void load()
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

  async function saveEdit() {
    if (!draft) return
    if (!draft.name || !draft.slug) {
      toast(t.catNeedName, "error")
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
      toast(j.error || t.catSaveFail, "error")
      setCats(prev)
      return
    }
    toast(t.dashSaved, "success")
    cancelEdit()
  }

  async function confirmDel() {
    if (!delId) return
    const removed = cats.find((c) => c.id === delId)
    setCats((prev) => prev.filter((c) => c.id !== delId))
    setDelId(null)
    const r = await fetch(`/api/categories/${delId}`, { method: "DELETE", cache: "no-store" })
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      toast(j.error || t.catDeleteFail, "error")
      if (removed) setCats((prev) => [...prev, removed])
    } else toast(t.dashDeleted, "success")
  }

  const field =
    "block w-full mt-1 px-3 py-2.5 text-base border border-[var(--dash-border)] rounded-none bg-[var(--dash-bg)]/70 focus:bg-[var(--dash-card)] focus:border-[var(--dash-accent)] focus:outline-none"
  const label = "mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]"
  const small =
    "block w-full mt-1 px-3 py-2 text-base border border-[var(--dash-border)] rounded-none bg-[var(--dash-bg)]/70 focus:border-[var(--dash-accent)] focus:outline-none"

  return (
    <div className="space-y-4 section-in">
      <AdminTitle kicker={zh ? "栏目 · TAXONOMY" : "STUDIO · CATEGORIES"}>{t.dashCatManage}</AdminTitle>

      <div className={`${PANEL_CLS} p-4 space-y-3`}>
        {showForm ? (
          <>
            <div>
              <label className={label}>{t.catName}</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className={field} placeholder="Design" />
            </div>
            <div>
              <label className={label}>{t.catNameZh}</label>
              <input value={nameZh} onChange={(e) => setNameZh(e.target.value)} className={field} placeholder={t.catNameZhDemo} />
            </div>
            <div>
              <label className={label}>Slug</label>
              <input value={slug} onChange={(e) => setSlug(e.target.value)} className={`${field} font-mono`} placeholder="design" />
              <p className="mt-1 text-[11px] leading-relaxed text-[var(--dash-muted)]">{t.catSlugHint}</p>
            </div>
            <div>
              <label className={label}>{t.catDescEn}</label>
              <input value={desc} onChange={(e) => setDesc(e.target.value)} className={field} placeholder={t.catOptional} />
            </div>
            <div>
              <label className={label}>{t.catDescZhOpt}</label>
              <input value={descZh} onChange={(e) => setDescZh(e.target.value)} className={field} placeholder={t.catOptional} />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => void create()}
                disabled={creating || !name.trim() || !slug.trim()}
                className="flex-1 py-3 bg-[var(--dash-text)] text-[var(--dash-bg)] text-sm font-medium disabled:opacity-40 min-h-[48px] active:opacity-70"
              >
                {creating ? t.catCreating : t.catCreate}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-3 border border-[var(--dash-border)] text-sm bg-transparent min-h-[48px] active:opacity-60"
              >
                {t.editorCancel}
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="w-full py-3 bg-[var(--dash-text)] text-[var(--dash-bg)] text-sm font-medium min-h-[48px] active:opacity-70"
          >
            {t.catNew}
          </button>
        )}
      </div>

      {loading ? (
        <div className={`${PANEL_CLS} divide-y divide-[var(--dash-border)]/60`}>
          {Array.from({ length: 4 }).map((_, i) => (
            <ListItemSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className={`${PANEL_CLS} divide-y divide-[var(--dash-border)]/60`}>
          {cats.map((c) => {
            const shown = zh ? c.descriptionZh || c.description : c.description || c.descriptionZh
            const artCls = KNOWN_ART.has(c.name) ? `art-${c.name}` : "art-Generic"
            return (
              <div key={c.id} className="p-4">
                {editingId === c.id && draft ? (
                  <div className="space-y-3">
                    <div>
                      <label className={label}>{t.catName}</label>
                      <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={small} />
                    </div>
                    <div>
                      <label className={label}>{t.catNameZh}</label>
                      <input value={draft.nameZh} onChange={(e) => setDraft({ ...draft, nameZh: e.target.value })} className={small} />
                    </div>
                    <div>
                      <label className={label}>Slug</label>
                      <input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} className={`${small} font-mono`} />
                    </div>
                    <div>
                      <label className={label}>{t.catDesc}</label>
                      <input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={small} />
                    </div>
                    <div>
                      <label className={label}>{t.catDescZh}</label>
                      <input value={draft.descriptionZh} onChange={(e) => setDraft({ ...draft, descriptionZh: e.target.value })} className={small} />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void saveEdit()}
                        disabled={saving}
                        className="flex-1 py-2.5 bg-[var(--dash-text)] text-[var(--dash-bg)] text-sm disabled:opacity-40 min-h-[48px] active:opacity-70"
                      >
                        {saving ? t.catSaving : t.catSave}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="px-5 py-2.5 border border-[var(--dash-border)] text-sm bg-transparent min-h-[48px] active:opacity-60"
                      >
                        {t.editorCancel}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <span
                      className={`${artCls} mt-1 w-3 h-3 shrink-0 border border-[var(--dash-border)]`}
                      style={{ backgroundColor: "var(--aa)" }}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium text-[var(--dash-text)]">
                        {c.name} {c.nameZh && <span className="text-[var(--dash-muted)]">/ {c.nameZh}</span>}
                      </p>
                      <p className="text-xs text-[var(--dash-muted)] mt-1 break-words">
                        <span className="font-mono">/{c.slug}</span> · {c._count?.posts ?? 0} {t.catPostsUnit}
                        {shown ? ` · ${shown}` : ""}
                      </p>
                      <div className="flex gap-2 mt-3">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="text-xs px-4 border border-[var(--dash-border)] bg-transparent min-h-[48px] active:bg-[var(--dash-bg)]/80"
                        >
                          {t.dashEdit}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDelId(c.id)}
                          className="text-xs px-4 border border-[var(--dash-border)] bg-transparent text-[var(--dash-danger)] min-h-[48px] active:bg-[var(--dash-danger-soft)]"
                        >
                          {t.dashDelete}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
          {cats.length === 0 &&
            (loadErr ? (
              <ListError onRetry={() => void load()} />
            ) : (
              <p className="p-12 text-center text-sm text-[var(--dash-muted)]">{t.catEmpty}</p>
            ))}
        </div>
      )}

      <ConfirmDialog
        open={!!delId}
        onOpenChange={(v) => !v && setDelId(null)}
        title={t.catDelTitle}
        description={t.catDelDesc}
        confirmText={t.dashDelete}
        variant="danger"
        onConfirm={confirmDel}
      />
    </div>
  )
}
