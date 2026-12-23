"use client"

import { useEffect, useState } from "react"
import { Trash2 } from "lucide-react"
import { PANEL_CLS } from "@/components/ui/Panel"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { useToast } from "@/components/ui/Toast"
import { ListItemSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"
import { useLang } from "@/lib/lang-context"

interface Note {
  id: string
  content: string
  contentZh: string | null
  createdAt: string
}

/** 移动端随想速记：字数统计 + 书卷流卡片 */
export default function MobileNotesPage() {
  const [notes, setNotes] = useState<Note[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [delId, setDelId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const PAGE_SIZE = 50
  const { toast } = useToast()
  const { t, lang } = useLang()
  const zh = lang === "zh"

  const fetchNotes = async (p = page) => {
    const r = await loadList<any>(`/api/thoughts?page=${p}`)
    setNotes(
      r.data.map((d: any) => ({
        id: d.id,
        content: d.content || d.text || "",
        contentZh: d.contentZh || d.textZh || d.content || d.text || "",
        createdAt: d.createdAt,
      }))
    )
    setTotal(r.total)
    setLoadErr(r.error)
    setLoading(false)
  }

  useEffect(() => {
    void fetchNotes(page)
  }, [page])

  const submit = async () => {
    const text = input.trim()
    if (!text || text.length > 500) {
      toast(zh ? "内容需 1–500 字" : "Content must be 1–500 characters", "error")
      return
    }
    setSending(true)
    const r = await fetch("/api/thoughts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      cache: "no-store",
    })
    setSending(false)
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      toast(j.error || t.toastPublishFail, "error")
      return
    }
    setInput("")
    toast(t.toastPublished, "success")
    setPage(1)
    void fetchNotes(1)
  }

  const confirmDel = async () => {
    if (!delId) return
    const targetId = delId
    setNotes((prev) => prev.filter((n) => n.id !== targetId))
    setDelId(null)
    const r = await fetch(`/api/thoughts/${targetId}`, { method: "DELETE", cache: "no-store" })
    if (r.ok) {
      setTotal((prev) => Math.max(0, prev - 1))
      toast(t.dashDeleted, "success")
    } else {
      toast(t.dashOpFail, "error")
      void fetchNotes(page)
    }
  }

  return (
    <div className="space-y-4 section-in">
      <AdminTitle kicker={zh ? "短记 · MARGINALIA" : "STUDIO · THOUGHTS"}>{t.dashNotes}</AdminTitle>

      <div className={`${PANEL_CLS} p-4 space-y-3`}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={zh ? "记下一段思绪或摘录… (≤500字)" : "Jot down a thought… (≤500 chars)"}
          maxLength={500}
          rows={3}
          className="w-full resize-none px-0 py-1 text-base leading-relaxed border-0 bg-transparent text-[var(--dash-text)] placeholder:text-[var(--dash-muted)] focus:outline-none"
        />
        <div className="flex items-center justify-between pt-2.5 border-t border-[var(--dash-border)]/70">
          <span className="mono text-[11px] tabular-nums text-[var(--dash-muted)]">{input.length} / 500</span>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={sending || !input.trim()}
            className="px-5 min-h-[48px] bg-[var(--dash-text)] text-[var(--dash-bg)] text-sm font-medium disabled:opacity-40 active:opacity-70"
          >
            {t.dashPublishAction}
          </button>
        </div>
      </div>

      {loading ? (
        <div className={`${PANEL_CLS} divide-y divide-[var(--dash-border)]/60`}>
          {Array.from({ length: 4 }).map((_, i) => (
            <ListItemSkeleton key={i} />
          ))}
        </div>
      ) : (
        <div className={`${PANEL_CLS} divide-y divide-[var(--dash-border)]/60`}>
          {notes.map((n) => (
            <div key={n.id} className="p-4 flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0 pl-3 border-l border-[var(--dash-accent)]/40">
                <p className="text-[14px] text-[var(--dash-text)] leading-[1.75] whitespace-pre-wrap break-words">
                  {zh ? n.contentZh || n.content : n.content}
                </p>
                <p className="mono text-[10px] text-[var(--dash-muted)] mt-2 tabular-nums">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDelId(n.id)}
                aria-label={t.dashDelete}
                className="w-12 h-12 inline-flex items-center justify-center text-[var(--dash-muted)] active:text-[var(--dash-danger)] shrink-0"
              >
                <Trash2 className="w-4 h-4 stroke-[1.6]" />
              </button>
            </div>
          ))}
          {notes.length === 0 &&
            (loadErr ? (
              <ListError onRetry={() => void fetchNotes()} />
            ) : (
              <p className="text-sm text-[var(--dash-muted)] text-center py-12">{t.noThoughts}</p>
            ))}
        </div>
      )}

      {!loading && total > PAGE_SIZE && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="px-4 min-h-[48px] inline-flex items-center text-xs border border-[var(--dash-border)] bg-[var(--dash-card)]/80 disabled:opacity-40 active:opacity-60"
          >
            {t.pagePrev}
          </button>
          <span className="mono text-[11px] text-[var(--dash-muted)] tabular-nums">
            {page} / {Math.max(1, Math.ceil(total / PAGE_SIZE))}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(Math.max(1, Math.ceil(total / PAGE_SIZE)), p + 1))}
            disabled={page >= Math.ceil(total / PAGE_SIZE)}
            className="px-4 min-h-[48px] inline-flex items-center text-xs border border-[var(--dash-border)] bg-[var(--dash-card)]/80 disabled:opacity-40 active:opacity-60"
          >
            {t.pageNext}
          </button>
        </div>
      )}

      <ConfirmDialog
        open={!!delId}
        onOpenChange={(v) => !v && setDelId(null)}
        title={t.deleteThoughtConfirm}
        description={zh ? "物理删除，不可恢复。" : "This will be permanently deleted."}
        confirmText={t.dashDelete}
        variant="danger"
        onConfirm={confirmDel}
      />
    </div>
  )
}
