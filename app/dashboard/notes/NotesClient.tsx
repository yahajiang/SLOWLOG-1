"use client"
import { useEffect, useState } from "react"
import { Send, Trash2 } from "lucide-react"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { PANEL_CLS } from "@/components/ui/Panel"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { useToast } from "@/components/ui/Toast"
import { useLang } from "@/lib/lang-context"
import { NotesPageSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"

interface Note {
  id: string
  content: string
  contentZh: string | null
  createdAt: string
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const PAGE_SIZE = 50
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const [delId, setDelId] = useState<string | null>(null)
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
    void fetchNotes()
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
      toast(j.error || (zh ? "发布失败" : "Publish failed"), "error")
      return
    }
    setInput("")
    toast(zh ? "已发布随想" : "Thought published", "success")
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
      toast(zh ? "已删除" : "Deleted", "success")
    } else {
      toast(zh ? "删除失败" : "Delete failed", "error")
      void fetchNotes()
    }
  }

  if (loading) return <NotesPageSkeleton />

  return (
    <div className="max-w-3xl mx-auto space-y-6 section-in">
      <div className="pb-5 border-b border-[var(--dash-border)]/80">
        <AdminTitle
          kicker={zh ? "短记 · MARGINALIA" : "STUDIO · THOUGHTS"}
          subtitle={
            zh
              ? `共 ${total} 条随想 · 按 Ctrl/⌘ + Enter 快速发布`
              : `${total} thoughts · press Ctrl/⌘ + Enter to publish`
          }
        >
          {zh ? "随想" : "Thoughts"}
        </AdminTitle>
      </div>

      {/* 速记输入卡 */}
      <div className={`${PANEL_CLS} p-5 space-y-3`}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault()
              void submit()
            }
          }}
          rows={3}
          maxLength={500}
          placeholder={
            zh
              ? "记下一闪而过的想法、阅读摘录或灵感碎片（≤500 字）…"
              : "Jot down a passing thought or reading quote (≤500 chars)…"
          }
          className="w-full resize-none px-0 py-1 text-[14px] leading-relaxed bg-transparent border-0 text-[var(--dash-text)] placeholder:text-[var(--dash-muted)] focus:outline-none"
        />
        <div className="flex items-center justify-between pt-3 border-t border-[var(--dash-border)]/70">
          <span className={`mono text-[11px] tabular-nums ${input.length > 460 ? "text-[var(--dash-warn)]" : "text-[var(--dash-muted)]"}`}>
            {input.length} / 500
          </span>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={sending || !input.trim()}
            className="min-h-[38px] px-4 inline-flex items-center gap-2 bg-[var(--dash-text)] text-[var(--dash-bg)] text-xs font-medium hover:bg-[var(--dash-accent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-3.5 h-3.5 stroke-[1.6]" />
            <span>{zh ? "发布随想" : "Publish"}</span>
          </button>
        </div>
      </div>

      {/* 随想流 */}
      <div className={`${PANEL_CLS} divide-y divide-[var(--dash-border)]/60`}>
        {notes.map((n) => (
          <div
            key={n.id}
            className="group relative px-5 py-4 flex items-start justify-between gap-4 hover:bg-[var(--dash-bg)]/55 transition-colors"
          >
            <div className="flex-1 min-w-0 pl-3.5 border-l border-[var(--dash-accent)]/40">
              <p className="text-[14px] text-[var(--dash-text)] leading-[1.8] whitespace-pre-wrap break-words">
                {zh ? n.contentZh || n.content : n.content || (zh ? "（空）" : "(empty)")}
              </p>
              <p className="mono text-[10px] tracking-[0.06em] text-[var(--dash-muted)] mt-2 tabular-nums">
                {new Date(n.createdAt).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDelId(n.id)}
              title={zh ? "删除随想" : "Delete thought"}
              aria-label={zh ? "删除随想" : "Delete thought"}
              className="w-9 h-9 inline-flex items-center justify-center text-[var(--dash-muted)]/60 hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)] transition-colors shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[1.6]" />
            </button>
          </div>
        ))}
        {notes.length === 0 &&
          (loadErr ? (
            <ListError onRetry={() => void fetchNotes()} />
          ) : (
            <div className="text-center py-14">
              <p className="text-sm font-medium text-[var(--dash-text)]">{t.noThoughts}</p>
              <p className="text-xs text-[var(--dash-muted)] mt-1.5">{t.noThoughtsHint}</p>
            </div>
          ))}
      </div>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between pt-2">
          <p className="mono text-[11px] text-[var(--dash-muted)] tabular-nums">
            {zh ? `第 ${page} / ${totalPages} 页 · 共 ${total} 条` : `Page ${page} / ${totalPages} · ${total} items`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3.5 min-h-[36px] inline-flex items-center text-xs border border-[var(--dash-border)] bg-[var(--dash-card)]/80 text-[var(--dash-text)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--dash-muted)]/60 transition-colors"
            >
              {t.pagePrev}
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3.5 min-h-[36px] inline-flex items-center text-xs border border-[var(--dash-border)] bg-[var(--dash-card)]/80 text-[var(--dash-text)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--dash-muted)]/60 transition-colors"
            >
              {t.pageNext}
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!delId}
        onOpenChange={(v) => !v && setDelId(null)}
        title={zh ? "删除这条随想？" : "Delete this thought?"}
        description={zh ? "物理删除，不可恢复。" : "This will be permanently deleted."}
        confirmText={zh ? "删除" : "Delete"}
        variant="danger"
        onConfirm={confirmDel}
      />
    </div>
  )
}
