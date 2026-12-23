"use client"
import { useCallback, useEffect, useState } from "react"
import { Copy, Maximize2, Trash2, Upload, X } from "lucide-react"
import { PANEL_CLS } from "@/components/ui/Panel"
import { AdminTitle } from "@/components/ui/AdminTitle"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { useToast } from "@/components/ui/Toast"
import { useLang } from "@/lib/lang-context"
import { MediaPageSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadList } from "@/lib/admin-fetch"

interface UploadProgress {
  name: string
  loaded: number
  total: number
}

function uploadWithProgress(
  url: string,
  form: FormData,
  onProgress: (loaded: number, total: number) => void
): Promise<{ ok: boolean; status: number; body: any }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest()
    xhr.open("POST", url)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded, e.total)
    }
    xhr.onload = () => {
      let body: any = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {}
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, body })
    }
    xhr.onerror = () => resolve({ ok: false, status: 0, body: null })
    xhr.send(form)
  })
}

export default function MediaPage() {
  const [items, setItems] = useState<any[]>([])
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const [view, setView] = useState<"grid" | "list">("grid")
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const totalPages = Math.max(1, Math.ceil(total / 100))
  const [delId, setDelId] = useState<string | null>(null)
  const [previewItem, setPreviewItem] = useState<any | null>(null)
  const [draggingOver, setDraggingOver] = useState(false)
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()
  const { t, lang } = useLang()
  const zh = lang === "zh"

  const load = useCallback(
    async (p = page) => {
      const r = await loadList(`/api/media?page=${p}`)
      setItems(r.data)
      setTotal(r.total)
      setLoadErr(r.error)
      setLoading(false)
    },
    [page]
  )
  useEffect(() => {
    void load()
  }, [load])

  const upload = useCallback(
    async (files: FileList | File[] | null) => {
      if (!files?.length) return
      let successCount = 0
      let failCount = 0
      let lastError = ""
      for (const f of Array.from(files)) {
        const form = new FormData()
        form.append("file", f)
        setProgress({ name: f.name, loaded: 0, total: f.size })
        const { ok, body } = await uploadWithProgress("/api/media", form, (loaded, totalBytes) => {
          setProgress({ name: f.name, loaded, total: totalBytes })
        })
        if (ok) successCount++
        else {
          failCount++
          if (body?.error) lastError = String(body.error)
        }
      }
      setProgress(null)
      if (successCount)
        toast(
          zh
            ? `已上传 ${successCount} 张${failCount ? `，${failCount} 失败` : ""}`
            : `${successCount} uploaded${failCount ? `, ${failCount} failed` : ""}`,
          failCount ? "error" : "success"
        )
      else if (failCount) toast(lastError || t.toastUploadFail, "error")
      void load()
    },
    [load, toast, zh, t]
  )

  // 全局粘贴图片上传 + 预览 Esc 关闭
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const imgs = e.clipboardData?.files
        ? Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"))
        : []
      if (imgs.length) {
        e.preventDefault()
        void upload(imgs)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewItem(null)
    }
    window.addEventListener("paste", onPaste)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("paste", onPaste)
      window.removeEventListener("keydown", onKey)
    }
  }, [upload])

  const onUploadChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      if (files) void upload(files)
      e.target.value = ""
    },
    [upload]
  )

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDraggingOver(false)
      if (e.dataTransfer.files.length) void upload(e.dataTransfer.files)
    },
    [upload]
  )

  const confirmDel = useCallback(async () => {
    if (!delId) return
    const removed = items.find((x) => x.id === delId)
    setItems((prev) => prev.filter((x) => x.id !== delId))
    if (previewItem?.id === delId) setPreviewItem(null)
    setDelId(null)
    const r = await fetch(`/api/media?id=${delId}`, { method: "DELETE", cache: "no-store" })
    if (r.ok) {
      setTotal((prev) => Math.max(0, prev - 1))
      toast(zh ? "已删除" : "Deleted", "success")
    } else {
      toast(zh ? "删除失败" : "Delete failed", "error")
      if (removed) setItems((prev) => [...prev, removed])
    }
  }, [delId, toast, items, zh, previewItem])

  const copy = useCallback(
    async (url: string) => {
      try {
        await navigator.clipboard.writeText(url)
        toast(zh ? "已复制链接" : "Link copied", "success")
      } catch {
        toast(zh ? "复制失败" : "Copy failed", "error")
      }
    },
    [toast, zh]
  )

  if (loading) return <MediaPageSkeleton />

  return (
    <div
      className="max-w-[1320px] mx-auto space-y-6 section-in relative"
      onDragOver={(e) => {
        e.preventDefault()
        if (!draggingOver) setDraggingOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDraggingOver(false)
      }}
      onDrop={onDrop}
    >
      {/* 拖拽上传全屏磨砂指示层 */}
      {draggingOver && (
        <div className="fixed inset-0 z-40 glass-dialog flex items-center justify-center pointer-events-none">
          <div className="border border-dashed border-[var(--dash-accent)] px-10 py-8 text-center">
            <Upload className="w-6 h-6 text-[var(--dash-accent)] mx-auto mb-2.5 stroke-[1.6]" />
            <p className="serif text-lg font-medium text-[var(--dash-text)]">
              {zh ? "松开鼠标即可上传图片" : "Drop images to upload"}
            </p>
            <p className="text-xs text-[var(--dash-muted)] mt-1">JPEG · PNG · WebP · GIF ≤ 5MB</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--dash-border)]/80">
        <AdminTitle
          kicker={zh ? "图库 · MEDIA ARCHIVE" : "STUDIO · MEDIA"}
          subtitle={
            zh
              ? "支持 JPEG/PNG/WebP/GIF（≤5MB），拖拽文件或按 Ctrl+V 即可上传"
              : "JPEG/PNG/WebP/GIF (≤5MB) · drag & drop or paste (Ctrl+V) anywhere"
          }
        >
          {zh ? "媒体库" : "Media"}
        </AdminTitle>
        <div className="flex items-center gap-2.5">
          <div className="flex border border-[var(--dash-border)] glass-card overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => setView("grid")}
              className={`px-3.5 min-h-[38px] inline-flex items-center transition-colors ${
                view === "grid"
                  ? "bg-[var(--dash-text)] text-[var(--dash-bg)] font-medium"
                  : "text-[var(--dash-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              {zh ? "网格" : "Grid"}
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={`px-3.5 min-h-[38px] inline-flex items-center transition-colors ${
                view === "list"
                  ? "bg-[var(--dash-text)] text-[var(--dash-bg)] font-medium"
                  : "text-[var(--dash-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              {zh ? "列表" : "List"}
            </button>
          </div>
          <label className="min-h-[38px] px-4 inline-flex items-center gap-2 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[13px] font-medium cursor-pointer hover:bg-[var(--dash-accent)] transition-colors">
            <Upload className="w-3.5 h-3.5 stroke-[1.8]" />
            <span>{progress ? (zh ? "上传中…" : "Uploading…") : zh ? "上传图片" : "Upload"}</span>
            <input type="file" multiple accept="image/*" className="hidden" onChange={onUploadChange} disabled={!!progress} />
          </label>
        </div>
      </div>

      {progress && (
        <div className={`${PANEL_CLS} p-4`}>
          <div className="flex items-center justify-between text-xs text-[var(--dash-text)] mb-2">
            <span className="truncate flex-1 mr-2">{progress.name}</span>
            <span className="mono tabular-nums text-[var(--dash-muted)]">
              {Math.round((progress.loaded / Math.max(1, progress.total)) * 100)}%
            </span>
          </div>
          <div className="h-1 bg-[var(--dash-border)]/60 overflow-hidden">
            <div
              className="h-full bg-[var(--dash-accent)] transition-[width] duration-[var(--duration-fast)]"
              style={{ width: `${(progress.loaded / Math.max(1, progress.total)) * 100}%` }}
            />
          </div>
        </div>
      )}

      {view === "grid" ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((m) => (
            <div key={m.id} className={`${PANEL_CLS} group transition-colors hover:border-[var(--dash-muted)]/50`}>
              <div
                onClick={() => setPreviewItem(m)}
                className="relative aspect-[4/3] bg-[var(--dash-bg)]/60 flex items-center justify-center overflow-hidden cursor-zoom-in"
              >
                {m.mimeType?.includes("svg") || m.mimeType?.includes("gif") ? (
                  <img src={m.url} alt={m.alt || m.filename} loading="lazy" decoding="async" className="max-h-full" />
                ) : (
                  <img
                    src={m.url}
                    alt={m.alt || m.filename}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                )}
                <span className="absolute top-2 right-2 w-8 h-8 glass-bar border inline-flex items-center justify-center text-[var(--dash-text)] opacity-0 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5 stroke-[1.6]" />
                </span>
              </div>
              <div className="p-3.5">
                <p className="text-xs font-medium truncate text-[var(--dash-text)]">{m.filename}</p>
                <p className="mono text-[10px] text-[var(--dash-muted)] tabular-nums mt-0.5">
                  {(m.size / 1024).toFixed(1)} KB · {m.width || "-"}×{m.height || "-"}
                </p>
                <div className="flex items-center gap-1 mt-2.5 pt-2 border-t border-[var(--dash-border)]/50">
                  <button
                    type="button"
                    onClick={() => void copy(m.url)}
                    className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 text-xs text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/70 transition-colors"
                  >
                    <Copy className="w-3 h-3 stroke-[1.6]" />
                    <span>{zh ? "复制" : "Copy"}</span>
                  </button>
                  <span className="w-px h-3.5 bg-[var(--dash-border)]" aria-hidden />
                  <button
                    type="button"
                    onClick={() => setDelId(m.id)}
                    className="flex-1 min-h-[34px] inline-flex items-center justify-center gap-1 text-xs text-[var(--dash-muted)] hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)] transition-colors"
                  >
                    <Trash2 className="w-3 h-3 stroke-[1.6]" />
                    <span>{zh ? "删除" : "Delete"}</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`${PANEL_CLS} overflow-x-auto`}>
          <div className="min-w-[560px] divide-y divide-[var(--dash-border)]/60">
            {items.map((m) => (
              <div key={m.id} className="flex items-center gap-4 px-5 py-3 hover:bg-[var(--dash-bg)]/55 transition-colors">
                <button
                  type="button"
                  onClick={() => setPreviewItem(m)}
                  className="w-12 h-12 shrink-0 overflow-hidden border border-[var(--dash-border)] bg-[var(--dash-bg)] cursor-zoom-in"
                >
                  <img src={m.url} alt="" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium truncate text-[var(--dash-text)]">{m.filename}</p>
                  <p className="mono text-[11px] text-[var(--dash-muted)] tabular-nums mt-0.5">
                    {m.mimeType} · {(m.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void copy(m.url)}
                  className="min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors shrink-0"
                >
                  <Copy className="w-3.5 h-3.5 stroke-[1.6]" />
                  <span>{zh ? "复制" : "Copy"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDelId(m.id)}
                  className="w-9 h-9 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)] transition-colors shrink-0"
                  aria-label={zh ? "删除" : "Delete"}
                >
                  <Trash2 className="w-3.5 h-3.5 stroke-[1.6]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 &&
        (loadErr ? (
          <ListError onRetry={() => void load()} />
        ) : (
          <div className={`${PANEL_CLS} py-16 text-center`}>
            <p className="text-sm font-medium text-[var(--dash-text)]">{zh ? "暂无图片" : "No images yet"}</p>
            <p className="text-xs text-[var(--dash-muted)] mt-1.5">
              {zh ? "拖拽图片到本页，或直接按 Ctrl+V 粘贴上传" : "Drag & drop images here or press Ctrl+V to paste"}
            </p>
          </div>
        ))}

      {total > 100 && (
        <div className="flex items-center justify-between pt-2">
          <p className="mono text-[11px] text-[var(--dash-muted)] tabular-nums">
            {zh ? `第 ${page} / ${totalPages} 页 · 共 ${total} 张` : `Page ${page} / ${totalPages} · ${total} items`}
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

      {/* 磨砂灯箱预览 */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/75 backdrop-blur-md animate-[maskIn_0.18s_var(--ease-out)]"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-4xl w-full flex flex-col items-center gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewItem.url}
              alt={previewItem.alt || previewItem.filename}
              className="max-h-[75vh] max-w-full object-contain border border-white/15"
            />
            <div className="glass-dialog border px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs">
              <span className="font-medium text-[var(--dash-text)]">{previewItem.filename}</span>
              <span className="mono text-[11px] text-[var(--dash-muted)] tabular-nums">
                {(previewItem.size / 1024).toFixed(1)} KB · {previewItem.width || "-"}×{previewItem.height || "-"}
              </span>
              <button
                type="button"
                onClick={() => void copy(previewItem.url)}
                className="min-h-[34px] px-3 bg-[var(--dash-text)] text-[var(--dash-bg)] hover:bg-[var(--dash-accent)] transition-colors font-medium"
              >
                {zh ? "复制链接" : "Copy URL"}
              </button>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label={zh ? "关闭预览" : "Close preview"}
                className="w-8 h-8 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!delId}
        onOpenChange={(v) => !v && setDelId(null)}
        title={zh ? "删除这张图片？" : "Delete this image?"}
        description={zh ? "将同时从 Vercel Blob 删除，不可恢复。" : "Also removes from Vercel Blob. This cannot be undone."}
        confirmText={zh ? "删除" : "Delete"}
        variant="danger"
        onConfirm={confirmDel}
      />
    </div>
  )
}
