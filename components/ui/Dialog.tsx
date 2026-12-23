"use client"
import { useEffect, useRef, useState } from "react"
import { useLang } from "@/lib/lang-context"

/**
 * 对话框焦点管理 + 滚动锁（两个框共用一处实现）：
 * 打开时锁定页面滚动、把焦点移进面板、Tab 在面板内循环、关闭时归还焦点。
 */
function useDialogFocus<T extends HTMLElement>(open: boolean) {
  const panelRef = useRef<T | null>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])'
        ) || []
      ).filter((el) => !el.hasAttribute("disabled"))
    ;(focusables()[0] || panelRef.current)?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !panelRef.current) return
      const els = focusables()
      if (!els.length) return
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = prevOverflow
      prev?.focus?.()
    }
  }, [open])
  return panelRef
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title = "确认操作",
  description,
  confirmText,
  cancelText,
  variant = "default",
  onConfirm,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  title?: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: "default" | "danger"
  onConfirm: () => void
}) {
  const [render, setRender] = useState(open)
  const { t } = useLang()
  useEffect(() => {
    if (open) {
      setRender(true)
      return
    }
    const tid = setTimeout(() => setRender(false), 180)
    return () => clearTimeout(tid)
  }, [open])
  useEffect(() => {
    if (!open) return
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false)
    }
    window.addEventListener("keydown", onEsc)
    return () => window.removeEventListener("keydown", onEsc)
  }, [open, onOpenChange])
  const panelRef = useDialogFocus<HTMLDivElement>(open && render)
  if (!render) return null
  const closing = !open
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className={`absolute inset-0 bg-black/35 backdrop-blur-md transition-opacity duration-[var(--duration-fast)] animate-[maskIn_0.18s_var(--ease-out)] ${closing ? "opacity-0" : "opacity-100"}`}
        onClick={() => onOpenChange(false)}
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative glass-dialog border rounded-none w-full max-w-md p-6 sm:p-7 ${closing ? "opacity-0 scale-[0.985] transition-[opacity,transform] duration-[var(--duration-fast)]" : "animate-[scaleIn_0.18s_var(--ease-out)]"}`}
      >
        <div className="flex items-center gap-2.5 mb-2">
          <span
            className={`w-4 h-px ${variant === "danger" ? "bg-[var(--dash-danger)]" : "bg-[var(--dash-accent)]"}`}
            aria-hidden
          />
          <h3 id="confirm-dialog-title" className="serif text-lg font-semibold tracking-tight text-[var(--dash-text)]">
            {title}
          </h3>
        </div>
        {description && (
          <p className="text-[13px] text-[var(--dash-muted)] mt-2 leading-relaxed">{description}</p>
        )}
        <div className="flex justify-end gap-2.5 mt-7">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 min-h-[44px] text-[13px] border border-[var(--dash-border)] rounded-none text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 transition-colors bg-transparent focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--dash-accent)]"
          >
            {cancelText ?? t.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
            className={`px-5 min-h-[44px] text-[13px] rounded-none transition-colors font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${
              variant === "danger"
                ? "bg-[var(--dash-danger)] text-[var(--dash-danger-fg)] hover:bg-[var(--dash-danger-strong)] border border-[var(--dash-danger)] focus-visible:outline-[var(--dash-danger)]"
                : "bg-[var(--dash-text)] text-[var(--dash-bg)] hover:bg-[var(--dash-accent)] border border-transparent focus-visible:outline-[var(--dash-accent)]"
            }`}
          >
            {confirmText ?? t.confirm}
          </button>
        </div>
      </div>
    </div>
  )
}

export function PromptDialog({
  open,
  onOpenChange,
  title,
  placeholder,
  defaultValue = "",
  onConfirm,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  title: string
  placeholder?: string
  defaultValue?: string
  onConfirm: (value: string) => void
}) {
  const [render, setRender] = useState(open)
  const { t } = useLang()
  useEffect(() => {
    if (open) {
      setRender(true)
      return
    }
    const tid = setTimeout(() => setRender(false), 180)
    return () => clearTimeout(tid)
  }, [open])
  useEffect(() => {
    if (!open) return
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false)
    }
    window.addEventListener("keydown", onEsc)
    return () => window.removeEventListener("keydown", onEsc)
  }, [open, onOpenChange])
  const panelRef = useDialogFocus<HTMLFormElement>(open && render)
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const v = String(fd.get("value") || "").trim()
    if (!v) return
    onConfirm(v)
    onOpenChange(false)
  }
  if (!render) return null
  const closing = !open
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-dialog-title"
    >
      <div
        className={`absolute inset-0 bg-black/35 backdrop-blur-md transition-opacity duration-[var(--duration-fast)] animate-[maskIn_0.18s_var(--ease-out)] ${closing ? "opacity-0" : "opacity-100"}`}
        onClick={() => onOpenChange(false)}
      />
      <form
        ref={panelRef}
        tabIndex={-1}
        onSubmit={handleSubmit}
        className={`relative glass-dialog border rounded-none w-full max-w-md p-6 sm:p-7 ${closing ? "opacity-0 scale-[0.985] transition-[opacity,transform] duration-[var(--duration-fast)]" : "animate-[scaleIn_0.18s_var(--ease-out)]"}`}
      >
        <div className="flex items-center gap-2.5 mb-4">
          <span className="w-4 h-px bg-[var(--dash-accent)]" aria-hidden />
          <h3 id="prompt-dialog-title" className="serif text-lg font-semibold tracking-tight text-[var(--dash-text)]">
            {title}
          </h3>
        </div>
        <input
          name="value"
          defaultValue={defaultValue}
          placeholder={placeholder}
          autoFocus
          className="w-full min-h-[42px] px-3 py-2 text-sm border border-[var(--dash-border)] rounded-none focus:outline-none focus:border-[var(--dash-accent)] focus:ring-1 focus:ring-[var(--dash-accent)]/20 bg-[var(--dash-bg)]/80 focus:bg-[var(--dash-card)] transition-colors"
        />
        <div className="flex justify-end gap-2.5 mt-6">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 min-h-[44px] text-[13px] border border-[var(--dash-border)] rounded-none text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80 bg-transparent transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--dash-accent)]"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="px-5 min-h-[44px] text-[13px] bg-[var(--dash-text)] text-[var(--dash-bg)] rounded-none hover:bg-[var(--dash-accent)] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--dash-accent)]"
          >
            {t.confirm}
          </button>
        </div>
      </form>
    </div>
  )
}
