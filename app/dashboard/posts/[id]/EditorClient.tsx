"use client"
import { useState, useEffect, useMemo, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import dynamic from "next/dynamic"
import Link from "next/link"
import {
  BookOpen,
  CalendarClock,
  Columns2,
  Pencil,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react"
import { PostRenderer } from "@/components/editor/PostRenderer"
import { ConfigPanel } from "@/components/editor/ConfigPanel"
import type { PageConfig } from "@/lib/page-config"
import { parsePageConfig, withSiteDefaults } from "@/lib/page-config"
import { useSiteSettings } from "@/lib/settings-context"
import { Breadcrumb } from "@/components/Breadcrumb"
import { ConfirmDialog } from "@/components/ui/Dialog"
import { useLang } from "@/lib/lang-context"
import { getVersions, snapVersion, forceSnap, type PostVersion } from "@/lib/post-versions"
import { slugify } from "@/lib/slug"
import { useToast } from "@/components/ui/Toast"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { DropdownSelect } from "@/components/ui/DropdownSelect"
import { FormField } from "@/components/ui/FormField"
import { Toggle } from "@/components/ui/Toggle"
import { Badge } from "@/components/ui/Badge"
import { dict } from "@/lib/i18n"
import { formatDisplayDate } from "@/lib/relative-time"

/** 递归提取 Tiptap JSON 纯文本，准确统计真实字数（排除 JSON 键名噪音） */
function extractPlainText(node: unknown): string {
  if (!node) return ""
  if (Array.isArray(node)) return node.map(extractPlainText).join("")
  if (typeof node === "object") {
    const n = node as { text?: unknown; content?: unknown }
    let out = typeof n.text === "string" ? n.text : ""
    if (Array.isArray(n.content)) out += n.content.map(extractPlainText).join("")
    return out
  }
  return ""
}

function countTiptapChars(doc: unknown): number {
  const plain = extractPlainText(doc)
  return plain.replace(/\s+/g, "").length
}

const TiptapEditor = dynamic(
  () => import("@/components/editor/TiptapEditor").then((m) => ({ default: m.TiptapEditor })),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 border border-[var(--dash-border)] border-t-[var(--dash-text)] animate-spin" />
          <p className="mono text-[11px] tracking-[0.14em] uppercase text-[var(--dash-muted)]">
            {dict.zh.dashLoadingEditor}
          </p>
        </div>
      </div>
    ),
  }
)

const NEW_DRAFT_KEY = "sl-draft:new"

function PreviewPanel({
  content,
  post,
  pageConfig,
  categories,
}: {
  content: any
  post: any
  pageConfig: PageConfig
  categories: any[]
}) {
  const { t: tt, lang: tlang } = useLang()
  const cat = categories.find((c: any) => c.id === post.categoryId)
  const catLabel = (tlang === "zh" ? cat?.nameZh || cat?.name : cat?.name) || tt.dashUncategorized
  return (
    <div
      className="py-8"
      style={{
        color: pageConfig.theme === "dark" ? "#e8e4dc" : undefined,
        backgroundColor: pageConfig.theme === "dark" ? "#14110d" : undefined,
      }}
    >
      <div className="mx-auto max-w-3xl px-6">
        <Breadcrumb items={[{ label: catLabel }, { label: post.titleZh || post.title || tt.dashUntitled }]} />
        <div className="flex items-center gap-3 mb-4 mt-4">
          <span
            className="mono inline-block px-2 py-0.5 text-[10px] tracking-[0.16em] uppercase border"
            style={{
              backgroundColor: pageConfig.primaryColor || undefined,
              borderColor: pageConfig.primaryColor || "var(--yh-border)",
              color: pageConfig.primaryColor ? "#fff" : "var(--yh-muted)",
            }}
          >
            {catLabel}
          </span>
          <span className="text-[var(--yh-muted)]/50">/</span>
          <span className="mono text-[11px] text-[var(--yh-muted)]">{post.readTime || "5 min"}</span>
        </div>
        <h1
          className={`serif text-3xl font-semibold leading-[1.24] tracking-tight mb-4 ${
            pageConfig.fontFamily === "sans" ? "font-sans" : ""
          }`}
          style={{
            color: pageConfig.primaryColor && pageConfig.theme !== "dark" ? pageConfig.primaryColor : undefined,
          }}
        >
          {(tlang === "zh" ? post.titleZh || post.title : post.title) || tt.dashUntitled}
        </h1>
        <p className="text-[15px] leading-relaxed text-[var(--yh-muted)] mb-6">
          {(tlang === "zh" ? post.excerptZh || post.excerpt : post.excerpt) || tt.dashExcerpt}
        </p>
        <div className="flex items-center gap-3 pb-6 border-b border-[var(--yh-border)]">
          <div className="w-9 h-9 rounded-full bg-[var(--yh-text)] text-[var(--yh-bg)] flex items-center justify-center serif italic text-sm">
            {post.authorInitial || "Y"}
          </div>
          <div>
            <p className="text-[13px] font-medium text-[var(--yh-text)]">{post.author || "Yahajiang"}</p>
            <p className="mono text-[11px] text-[var(--yh-muted)]" suppressHydrationWarning>
              {formatDisplayDate(post.publishedAt || post.createdAt || null, tlang) || (tlang === "zh" ? "草稿预览" : "Draft Preview")} · {catLabel}
            </p>
          </div>
        </div>
      </div>
      <div className="pb-10">
        <div className="mx-auto max-w-3xl px-6">
          <PostRenderer content={content} pageConfig={pageConfig} />
        </div>
      </div>
    </div>
  )
}

export default function EditorClient({
  initialPost,
  categories,
  isNew,
}: {
  initialPost: any
  categories: any[]
  isNew: boolean
}) {
  const router = useRouter()
  const { t, lang } = useLang()
  const zh = lang === "zh"
  const [post, setPost] = useState(initialPost)
  const postRef = useRef(post)
  postRef.current = post
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle")
  const [autosaveError, setAutosaveError] = useState("")
  const [viewMode, setViewMode] = useState<"write" | "split" | "preview">("split")
  const [metaOpen, setMetaOpen] = useState(isNew)
  const [showConfig, setShowConfig] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleAt, setScheduleAt] = useState("")
  const scheduledFuture =
    post.status === "published" && post.publishedAt && new Date(post.publishedAt) > new Date()

  const [versionsOpen, setVersionsOpen] = useState(false)
  const [versions, setVersions] = useState<PostVersion[]>([])
  const [selectedVersion, setSelectedVersion] = useState<PostVersion | null>(null)

  const openVersions = () => {
    setVersions(getVersions(post.id))
    setSelectedVersion(null)
    setShowConfig(false)
    setVersionsOpen((v) => !v)
  }

  const rollbackTo = (v: PostVersion) => {
    forceSnap(post.id, post.content)
    setPost((prev: any) => ({ ...prev, content: v.content }))
    toast(t.editorRollbackDone, "success")
    setVersionsOpen(false)
    setSelectedVersion(null)
  }

  const wordCount = useMemo(() => countTiptapChars(post.content), [post.content])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [tagsError, setTagsError] = useState<string | null>(null)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [split, setSplit] = useState(0.5)
  const [dragging, setDragging] = useState(false)
  const splitRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()
  const pageConfig: PageConfig = useMemo(() => parsePageConfig(post.pageConfig), [post.pageConfig])
  const siteSettings = useSiteSettings()
  const previewConfig = useMemo(
    () => withSiteDefaults(pageConfig, parsePageConfig(siteSettings.defaultPageConfig)),
    [pageConfig, siteSettings.defaultPageConfig]
  )

  useEffect(() => {
    const saved = localStorage.getItem("editor-split")
    if (saved) {
      const v = parseFloat(saved)
      if (!isNaN(v)) setSplit(Math.min(0.75, Math.max(0.25, v)))
    }
  }, [])

  useEffect(() => {
    if (!dragging) return
    document.body.style.userSelect = "none"
    return () => {
      document.body.style.userSelect = ""
    }
  }, [dragging])

  const toastRef = useRef(toast)
  toastRef.current = toast
  const [hasUnsaved, setHasUnsaved] = useState(false)
  const draftRestoredRef = useRef(false)

  const isDraftDirty = (p: any) =>
    (p?.title || "").trim().length > 0 || JSON.stringify(p?.content ?? {}).length > 80

  useEffect(() => {
    if (!isNew || draftRestoredRef.current) return
    draftRestoredRef.current = true
    try {
      const raw = localStorage.getItem(NEW_DRAFT_KEY)
      if (!raw) return
      const saved = JSON.parse(raw)
      if (!isDraftDirty(saved)) return
      setPost((prev: any) => ({ ...prev, ...saved, id: "new" }))
      setHasUnsaved(true)
      toastRef.current(t.editorDraftRestored, "success")
    } catch {}
  }, [isNew, t.editorDraftRestored])

  useEffect(() => {
    if (!isNew) return
    const timer = setTimeout(() => {
      const cur = postRef.current
      if (!isDraftDirty(cur)) return
      try {
        localStorage.setItem(NEW_DRAFT_KEY, JSON.stringify(cur))
        setHasUnsaved(true)
      } catch {}
    }, 1000)
    return () => clearTimeout(timer)
  }, [post, isNew])

  useEffect(() => {
    if (!isNew || !hasUnsaved) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ""
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [isNew, hasUnsaved])

  const handleAutoSave = useCallback(async (): Promise<boolean> => {
    const current = postRef.current
    if (isNew) return false
    const tagsArr: string[] =
      typeof current.tags === "string"
        ? (current.tags as string)
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean)
        : Array.isArray(current.tags)
        ? current.tags.map((tg: string) => String(tg).trim()).filter(Boolean)
        : []
    const payload: any = {
      title: current.title || current.titleZh || "未命名",
      titleZh: current.titleZh || current.title || "未命名",
      slug: current.slug || slugify(current.title || "") || undefined,
      excerpt: current.excerpt ?? "",
      excerptZh: current.excerptZh ?? current.excerpt ?? "",
      content: current.content,
      categoryId: current.categoryId || null,
      tags: tagsArr,
      pageConfig,
      seoTitle: current.seoTitle || undefined,
      seoDescription: current.seoDescription || undefined,
      seoKeywords: Array.isArray(current.seoKeywords) ? current.seoKeywords : undefined,
      canonicalUrl: current.canonicalUrl || undefined,
      ogImage: current.ogImage || undefined,
      noIndex: !!current.noIndex,
      readTime: current.readTime || undefined,
      author: current.author || undefined,
      authorInitial: current.authorInitial || undefined,
      featured: !!current.featured,
    }
    setSaveState("saving")
    try {
      const res = await fetch(`/api/posts/${current.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || `HTTP ${res.status}`)
      }
      setLastSaved(new Date())
      setAutosaveError("")
      setSaveState("saved")
      return true
    } catch (e: any) {
      console.error("autosave failed:", e)
      setAutosaveError(e?.message || "unknown")
      setSaveState("error")
      return false
    }
  }, [isNew, pageConfig])

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const didMountAutoSaveRef = useRef(false)
  useEffect(() => {
    if (isNew) return
    if (!didMountAutoSaveRef.current) {
      didMountAutoSaveRef.current = true
      return
    }
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
    autoSaveTimerRef.current = setTimeout(() => {
      snapVersion(post.id, post.content)
      void handleAutoSave()
    }, 3000)
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
    }
  }, [post, isNew, handleAutoSave])

  const handleTitleChange = useCallback(
    (v: string) => {
      setPost((prev: any) => {
        const next: any = zh
          ? { ...prev, titleZh: v, ...(isNew || !prev.title || prev.title === prev.titleZh ? { title: v } : {}) }
          : { ...prev, title: v, ...(isNew || !prev.titleZh || prev.titleZh === prev.title ? { titleZh: v } : {}) }
        if (!prev.slug) {
          const s = slugify(v)
          if (s) next.slug = s
        }
        return next
      })
    },
    [zh, isNew]
  )

  const handleSave = useCallback(
    async (status: string, silent = false) => {
      const current = postRef.current
      if (!silent) {
        setErrorMsg(null)
        setTagsError(null)
        setCategoryError(null)
      }

      const tagsArr: string[] =
        typeof current.tags === "string"
          ? (current.tags as string)
              .split(",")
              .map((s: string) => s.trim())
              .filter(Boolean)
          : Array.isArray(current.tags)
          ? current.tags.map((tg: string) => String(tg).trim()).filter(Boolean)
          : []

      if (!isNew && (status === "published" || status === "draft")) {
        if (!silent) setSaving(true)
        try {
          const payload: any = {
            title: current.title || current.titleZh || "未命名",
            titleZh: current.titleZh || current.title || "未命名",
            slug: current.slug || slugify(current.title || "") || undefined,
            excerpt: current.excerpt ?? "",
            excerptZh: current.excerptZh ?? current.excerpt ?? "",
            content: current.content,
            status,
            categoryId: current.categoryId || null,
            tags: tagsArr,
            pageConfig,
            seoTitle: current.seoTitle || undefined,
            seoDescription: current.seoDescription || undefined,
            seoKeywords: Array.isArray(current.seoKeywords) ? current.seoKeywords : undefined,
            canonicalUrl: current.canonicalUrl || undefined,
            ogImage: current.ogImage || undefined,
            noIndex: !!current.noIndex,
            featured: !!current.featured,
            readTime: current.readTime || undefined,
            author: current.author || undefined,
            authorInitial: current.authorInitial || undefined,
          }
          const res = await fetch(`/api/posts/${current.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
          if (!res.ok) {
            const j = await res.json().catch(() => ({}))
            throw new Error(j.error || t.toastPublishFail)
          }
          setPost((prev: any) => ({ ...prev, status }))
          setLastSaved(new Date())
          setSaveState("saved")
          if (!silent) toast(status === "published" ? t.toastPublished : t.dashSaved, "success")
          router.refresh()
        } catch (e: any) {
          if (!silent) {
            setErrorMsg(e.message || t.toastPublishFail)
            toast(e.message || t.toastPublishFail, "error")
          }
        } finally {
          if (!silent) setSaving(false)
        }
        return
      }

      if (!silent && tagsArr.length === 0) {
        setTagsError(t.dashNeedTag)
        setMetaOpen(true)
        return
      }
      if (!silent && !current.categoryId) {
        setCategoryError(t.dashNeedCategory)
        setMetaOpen(true)
        return
      }
      if (!silent) setSaving(true)
      const payload = {
        title: (current.title || current.titleZh || "").trim(),
        titleZh: (current.titleZh || current.title || "").trim(),
        slug: current.slug || slugify(current.title || current.titleZh || "") || undefined,
        excerpt: current.excerpt ?? "",
        excerptZh: current.excerptZh ?? current.excerpt ?? "",
        content: current.content,
        status,
        categoryId: current.categoryId || null,
        tags: tagsArr,
        pageConfig,
        seoTitle: current.seoTitle || undefined,
        seoDescription: current.seoDescription || undefined,
        seoKeywords: Array.isArray(current.seoKeywords) ? current.seoKeywords : undefined,
        canonicalUrl: current.canonicalUrl || undefined,
        ogImage: current.ogImage || undefined,
        noIndex: !!current.noIndex,
        featured: !!current.featured,
        readTime: current.readTime || undefined,
        author: current.author || undefined,
        authorInitial: current.authorInitial || undefined,
      }
      try {
        let res: Response
        if (isNew) {
          res = await fetch("/api/posts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
          if (res.ok) {
            const d = await res.json()
            try {
              localStorage.removeItem(NEW_DRAFT_KEY)
            } catch {}
            setHasUnsaved(false)
            router.replace(`/dashboard/posts/${d.id}`)
          }
        } else {
          res = await fetch(`/api/posts/${current.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        }
        if (!res.ok) {
          const j = await res.json().catch(() => ({}))
          throw new Error(j.error || "save failed")
        }
        setLastSaved(new Date())
        setSaveState("saved")
        if (!silent) toast(t.dashSaved, "success")
        router.refresh()
      } catch (e: any) {
        if (!silent) {
          setErrorMsg(e.message || t.toastPublishFail)
          toast(e.message || t.toastPublishFail, "error")
        }
      } finally {
        if (!silent) setSaving(false)
      }
    },
    [isNew, pageConfig, router, toast, t]
  )

  // Ctrl+S / Cmd+S 快捷保存
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        if (isNew) {
          void handleSave(postRef.current.status || "draft")
        } else {
          void handleAutoSave().then((ok) => {
            if (ok) toastRef.current(t.dashSaved, "success")
            else toastRef.current(t.editorAutosaveFailed, "error")
          })
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isNew, handleSave, handleAutoSave, t.dashSaved])

  const confirmDelete = useCallback(async () => {
    try {
      const res = await fetch(`/api/posts/${postRef.current.id}`, { method: "DELETE" })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || `HTTP ${res.status}`)
      }
      toast(t.dashDeleted, "success")
      router.push("/dashboard/posts")
    } catch (e: any) {
      const msg = e?.message || (zh ? "删除失败" : "Delete failed")
      setErrorMsg(msg)
      toast(msg, "error")
    }
  }, [router, toast, t, zh])

  const onDividerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
  }, [])

  const onDividerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging || !splitRef.current) return
      const rect = splitRef.current.getBoundingClientRect()
      const ratio = (e.clientX - rect.left) / rect.width
      setSplit(Math.min(0.75, Math.max(0.25, ratio)))
    },
    [dragging]
  )

  const onDividerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setDragging(false)
    setSplit((prev) => {
      localStorage.setItem("editor-split", String(prev))
      return prev
    })
  }, [])

  const iconBtnCls = (active = false) =>
    `w-9 h-9 border rounded-none inline-flex items-center justify-center transition-colors ${
      active
        ? "border-[var(--dash-accent)] bg-[var(--dash-accent-soft)] text-[var(--dash-accent)]"
        : "border-[var(--dash-border)] bg-transparent text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80"
    }`

  const metaHasIssue = !!(categoryError || tagsError || errorMsg)

  return (
    <div className="flex flex-col h-screen -m-6 lg:-m-8 overflow-hidden">
      {/* ===== 吸顶高模糊写作顶栏 ===== */}
      <header className="h-14 border-b glass-bar px-4 flex items-center gap-3 shrink-0 z-20">
        <Link
          href="/dashboard/posts"
          className="text-xs mono tracking-[0.12em] uppercase text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors shrink-0 min-h-[36px] inline-flex items-center"
        >
          {t.editorBack}
        </Link>
        <div className="w-px h-4 bg-[var(--dash-border)] shrink-0" />
        <input
          value={(zh ? post.titleZh || post.title : post.title) || ""}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder={t.dashTitlePh}
          className="flex-1 min-w-[140px] max-w-[540px] bg-transparent border-0 px-1 py-1 serif text-[17px] font-semibold text-[var(--dash-text)] placeholder:text-[var(--dash-muted)]/60 focus:outline-none truncate"
        />
        <Badge tone={scheduledFuture ? "info" : post.status === "published" ? "ok" : "warn"}>
          <span suppressHydrationWarning>
            {scheduledFuture
              ? `${t.dashScheduledPrefix} ${new Date(post.publishedAt).toLocaleString(zh ? "zh-CN" : "en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Shanghai",
                })}`
              : post.status === "published"
              ? t.editorPublished
              : t.editorDraftBadge}
          </span>
        </Badge>

        <div className="flex-1" />

        {/* 三态阅读/写作视图切换 */}
        <div className="hidden lg:flex items-center border border-[var(--dash-border)] bg-[var(--dash-card)]/60 shrink-0">
          {([
            ["write", zh ? "写作" : "Write", Pencil],
            ["split", zh ? "分栏" : "Split", Columns2],
            ["preview", zh ? "预览" : "Preview", BookOpen],
          ] as const).map(([mode, label, Icon]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`h-8 px-2.5 inline-flex items-center gap-1.5 text-[11px] transition-colors ${
                viewMode === mode
                  ? "bg-[var(--dash-text)] text-[var(--dash-bg)] font-medium"
                  : "text-[var(--dash-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              <Icon className="w-3 h-3 stroke-[1.6]" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* 核心操作与工具图标 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Button size="sm" onClick={() => void handleSave("draft")} disabled={saving}>
            {saving ? t.editorSaving : t.editorSaveDraft}
          </Button>
          <Button size="sm" variant="primary" onClick={() => void handleSave("published")} disabled={saving}>
            {saving ? t.editorSaving : t.editorPublish}
          </Button>
          <span className="w-px h-4 bg-[var(--dash-border)] mx-0.5" aria-hidden />
          <button
            type="button"
            onClick={() => setMetaOpen((v) => !v)}
            className={`${iconBtnCls(metaOpen)} relative`}
            aria-label={zh ? "文章信息" : "Post metadata"}
            title={zh ? "展开/收起文章信息" : "Toggle post metadata"}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 stroke-[1.6]" />
            {metaHasIssue && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[var(--dash-danger)]" />
            )}
          </button>
          <button
            type="button"
            onClick={openVersions}
            className={iconBtnCls(versionsOpen)}
            aria-label={t.editorVersions}
            title={t.editorVersions}
          >
            <RotateCcw className="w-3.5 h-3.5 stroke-[1.6]" />
          </button>
          <button
            type="button"
            onClick={() => setScheduleOpen((v) => !v)}
            className={iconBtnCls(scheduleOpen)}
            aria-label={t.editorScheduleTitle}
            title={t.editorScheduleTitle}
          >
            <CalendarClock className="w-3.5 h-3.5 stroke-[1.6]" />
          </button>
          <button
            type="button"
            onClick={() => {
              setVersionsOpen(false)
              setShowConfig((v) => !v)
            }}
            className={iconBtnCls(showConfig)}
            aria-label={t.editorSettings}
            title={t.editorSettings}
          >
            <Settings className="w-3.5 h-3.5 stroke-[1.6]" />
          </button>
          {!isNew && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="w-9 h-9 border border-transparent inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)] hover:border-[var(--dash-danger-border)] transition-colors"
              aria-label={t.editorDeleteBtn}
              title={t.editorDeleteBtn}
            >
              <Trash2 className="w-3.5 h-3.5 stroke-[1.6]" />
            </button>
          )}
        </div>
      </header>

      {/* ===== 定时发布条 ===== */}
      {scheduleOpen && (
        <div className="border-b glass-bar px-5 py-2.5 flex flex-wrap items-center gap-3 shrink-0 z-10 animate-[ffIn_0.18s_var(--ease-out)]">
          <span className="text-xs text-[var(--dash-muted)]">{t.editorScheduleHint}</span>
          <input
            type="datetime-local"
            value={scheduleAt}
            onChange={(e) => setScheduleAt(e.target.value)}
            className="h-8 px-2.5 border border-[var(--dash-border)] rounded-none bg-[var(--dash-card)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-accent)]"
          />
          <Button
            size="sm"
            variant="primary"
            disabled={!scheduleAt || saving || isNew}
            onClick={async () => {
              setSaving(true)
              setErrorMsg("")
              try {
                const res = await fetch(`/api/posts/${post.id}`, {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: "published", publishedAt: new Date(scheduleAt).toISOString() }),
                })
                if (!res.ok) {
                  const j = await res.json().catch(() => ({}))
                  throw new Error(j.error || t.toastScheduleFail)
                }
                setPost((prev: any) => ({
                  ...prev,
                  status: "published",
                  publishedAt: new Date(scheduleAt).toISOString(),
                }))
                toast(
                  `${t.editorScheduledDone} · ${new Date(scheduleAt).toLocaleString(zh ? "zh-CN" : "en-US")}`,
                  "success"
                )
                setScheduleOpen(false)
              } catch (e: any) {
                setErrorMsg(e.message || t.toastScheduleFail)
                toast(e.message || t.toastScheduleFail, "error")
              } finally {
                setSaving(false)
              }
            }}
          >
            {saving ? t.editorProcessing : t.editorConfirmSchedule}
          </Button>
          <button
            type="button"
            onClick={() => setScheduleOpen(false)}
            className="text-xs text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
          >
            {t.editorCancel}
          </button>
        </div>
      )}

      {/* ===== 可折叠文章元数据抽屉条（默认对旧稿收起，专注正文） ===== */}
      {metaOpen && (
        <div className="border-b glass-bar px-5 py-3 shrink-0 z-10 animate-[ffIn_0.18s_var(--ease-out)]">
          <div className="flex flex-wrap gap-3 items-end">
            <FormField label={t.formSlug} className="flex-[1.2] min-w-[160px]">
              <Input
                value={post.slug || ""}
                onChange={(e) => setPost({ ...post, slug: e.target.value })}
                placeholder="auto"
                className="font-mono text-xs h-9"
              />
            </FormField>
            <FormField label={t.formCategory} error={categoryError} className="w-[130px] shrink-0">
              <DropdownSelect
                value={post.categoryId || ""}
                onChange={(v) => setPost({ ...post, categoryId: v || null })}
                options={[
                  { value: "", label: t.dashUncategorized },
                  ...categories.map((c) => ({
                    value: c.id,
                    label: zh ? c.nameZh || c.name : c.name,
                  })),
                ]}
                ariaLabel={t.formCategory}
                triggerClassName="h-9 min-h-[36px] text-xs px-2.5"
              />
            </FormField>
            <FormField label={t.formTags} error={tagsError} className="flex-1 min-w-[140px]">
              <Input
                value={post.tags?.join ? post.tags.join(", ") : post.tags || ""}
                onChange={(e) => setPost({ ...post, tags: e.target.value.split(",") })}
                placeholder={t.formTagsPlaceholder}
                className="h-9"
              />
            </FormField>
            <FormField label={t.formExcerpt} className="flex-[2] min-w-[220px]">
              <Input
                value={(zh ? post.excerptZh || post.excerpt : post.excerpt) || ""}
                onChange={(e) => {
                  const v = e.target.value
                  setPost((prev: any) =>
                    zh
                      ? { ...prev, excerptZh: v, ...(isNew || !prev.excerpt || prev.excerpt === prev.excerptZh ? { excerpt: v } : {}) }
                      : { ...prev, excerpt: v, ...(isNew || !prev.excerptZh || prev.excerptZh === prev.excerpt ? { excerptZh: v } : {}) }
                  )
                }}
                placeholder={t.dashExcerptPh}
                className="h-9"
              />
            </FormField>
            <FormField label={t.formReadTime} className="w-[84px] shrink-0">
              <Input
                value={post.readTime || ""}
                onChange={(e) => setPost({ ...post, readTime: e.target.value })}
                placeholder="5 min"
                className="h-9 text-xs px-2"
              />
            </FormField>
            <FormField label={t.formAuthor} className="w-[100px] shrink-0">
              <Input
                value={post.author || ""}
                onChange={(e) => {
                  const v = e.target.value
                  setPost({
                    ...post,
                    author: v,
                    authorInitial: v.trim() ? v.trim().charAt(0).toUpperCase() : "Y",
                  })
                }}
                placeholder="Yahajiang"
                className="h-9 text-xs px-2"
              />
            </FormField>
            <div className="h-9 flex items-center pl-1">
              <Toggle
                checked={!!post.featured}
                onChange={(e) => setPost({ ...post, featured: e.target.checked })}
                label={t.dashRecommend}
              />
            </div>
          </div>
          {errorMsg && <p className="text-xs text-[var(--dash-danger)] mt-2">{errorMsg}</p>}
        </div>
      )}

      {/* ===== 主工作区：写作 / 分栏 / 预览 + 磨砂侧抽屉 ===== */}
      <div className="flex-1 min-h-0 flex relative">
        <div ref={splitRef} className="flex-1 flex min-w-0">
          {viewMode !== "preview" && (
            <div
              className="flex flex-col min-w-0"
              style={{ width: viewMode === "split" ? `${split * 100}%` : "100%" }}
            >
              <div className="flex-1 min-h-0 overflow-y-auto">
                <div className={viewMode === "write" ? "max-w-3xl mx-auto px-6 py-6" : "w-full p-5"}>
                  <TiptapEditor
                    content={post.content}
                    onUpdate={(json) => setPost((prev: any) => ({ ...prev, content: json }))}
                  />
                </div>
              </div>
            </div>
          )}

          {viewMode === "split" && (
            <div
              onPointerDown={onDividerDown}
              onPointerMove={onDividerMove}
              onPointerUp={onDividerUp}
              title={zh ? "拖动调整分栏比例" : "Drag to resize split"}
              className={`w-[5px] shrink-0 flex items-center justify-center cursor-col-resize touch-none transition-colors ${
                dragging ? "bg-[var(--dash-accent)]/25" : "bg-[var(--dash-border)]/70 hover:bg-[var(--dash-accent)]/15"
              }`}
            >
              <div
                className={`w-px h-9 transition-colors ${
                  dragging ? "bg-[var(--dash-accent)]" : "bg-[var(--dash-muted)]/40"
                }`}
              />
            </div>
          )}

          {viewMode !== "write" && (
            <div className="flex-1 min-w-0 flex flex-col">
              <div className="sticky top-0 z-10 glass-bar border-b px-5 py-2 flex items-center justify-between mono text-[10px] tracking-[0.16em] uppercase text-[var(--dash-muted)]">
                <span>{zh ? "实时预览 · 与前台一致" : "Live Preview"}</span>
                <span className="normal-case tracking-normal text-[11px]">
                  {previewConfig.layout} / {previewConfig.fontFamily} / {previewConfig.maxWidth}
                </span>
              </div>
              <div className="flex-1 overflow-y-auto">
                <PreviewPanel content={post.content} post={post} pageConfig={previewConfig} categories={categories} />
              </div>
            </div>
          )}
        </div>

        {/* 磨砂页面配置抽屉 */}
        {showConfig && (
          <ConfigPanel
            value={pageConfig}
            onChange={(v) => setPost((prev: any) => ({ ...prev, pageConfig: v }))}
            onClose={() => setShowConfig(false)}
          />
        )}

        {/* 磨砂版本历史抽屉 */}
        {versionsOpen && (
          <aside className="w-[320px] shrink-0 border-l glass-dialog flex flex-col h-full animate-[ffIn_0.18s_var(--ease-out)]">
            <div className="h-12 px-5 flex items-center justify-between border-b border-[var(--glass-border)] shrink-0">
              <span className="text-[13px] font-semibold text-[var(--dash-text)]">{t.editorVersions}</span>
              <button
                type="button"
                onClick={() => setVersionsOpen(false)}
                aria-label={zh ? "关闭" : "Close"}
                className="w-8 h-8 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {versions.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--dash-muted)] leading-relaxed">
                {t.editorNoVersions}
                <br />
                {t.editorVersionsHint}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto divide-y divide-[var(--dash-border)]/60">
                {versions.map((v, i) => {
                  const selected = selectedVersion?.at === v.at
                  return (
                    <div
                      key={v.at}
                      className={`px-5 py-3.5 cursor-pointer transition-colors ${
                        selected ? "bg-[var(--dash-accent-soft)]" : "hover:bg-[var(--dash-bg)]/60"
                      }`}
                      onClick={() => setSelectedVersion(v)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="mono text-[11px] font-medium text-[var(--dash-text)] tabular-nums">
                          {new Date(v.at).toLocaleString(zh ? "zh-CN" : "en-US")}
                        </span>
                        <span className="mono text-[10px] text-[var(--dash-muted)] tabular-nums">
                          {v.words} {zh ? "字" : "chars"}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11px] text-[var(--dash-muted)]">
                          {i === 0
                            ? t.editorLatest
                            : t.editorMinAgo(Math.max(1, Math.round((Date.now() - v.at) / 60000)))}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            rollbackTo(v)
                          }}
                          className="text-[11px] px-2.5 py-1 border border-[var(--dash-border)] bg-transparent text-[var(--dash-text)] hover:border-[var(--dash-accent)] hover:text-[var(--dash-accent)] transition-colors"
                        >
                          {t.editorRollback}
                        </button>
                      </div>
                    </div>
                  )
                })}
                <div className="px-5 py-3 text-[11px] text-[var(--dash-muted)]">{t.editorRollbackNote}</div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* ===== 底部高模糊状态栏 ===== */}
      <footer className="h-8 border-t glass-bar px-5 flex items-center justify-between mono text-[10px] tracking-[0.06em] text-[var(--dash-muted)] shrink-0">
        <span className="tabular-nums">
          {t.editorWords(wordCount)} · {post.status === "published" ? t.editorPublished : t.editorDraftBadge}
          {lastSaved && ` · ${t.editorLastSaved} ${lastSaved.toLocaleTimeString()}`}
        </span>
        <span className={`flex items-center gap-2 ${saveState === "error" ? "text-[var(--dash-danger)] font-medium" : ""}`}>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              saveState === "error"
                ? "bg-[var(--dash-danger)]"
                : saveState === "saving"
                ? "bg-[var(--dash-warn)]"
                : saveState === "saved"
                ? "bg-[var(--dash-ok)]"
                : "bg-[var(--dash-muted)]/40"
            }`}
            aria-hidden
          />
          <span>
            {saveState === "error"
              ? `${t.editorAutosaveFailed}：${autosaveError}`
              : saveState === "saving"
              ? t.editorAutosaveSaving
              : `${t.editorAutosaveHint} · ⌘S`}
          </span>
        </span>
      </footer>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t.editorDeleteConfirm}
        description={t.editorDeleteDesc(post.title || post.slug || post.id)}
        confirmText={t.editorDeleteBtn}
        variant="danger"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
