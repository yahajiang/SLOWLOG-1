"use client"
import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react"
import { X } from "lucide-react"

type Toast = { id: number; msg: string; type?: "success" | "error" | "info"; leaving?: boolean }

const Ctx = createContext<{ toast: (msg: string, type?: Toast["type"]) => void } | null>(null)

export function useToast() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("useToast outside ToastProvider")
  return ctx
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timersRef = useRef<number[]>([])
  useEffect(() => () => { timersRef.current.forEach((t) => window.clearTimeout(t)) }, [])

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.map((x) => (x.id === id ? { ...x, leaving: true } : x)))
    timersRef.current.push(
      window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 240)
    )
  }, [])

  const toast = useCallback((msg: string, type: Toast["type"] = "info") => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t.slice(-3), { id, msg, type }])
    timersRef.current.push(
      window.setTimeout(() => setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x))), 2600)
    )
    timersRef.current.push(
      window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2860)
    )
  }, [])

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div role="status" aria-live="polite" className="fixed top-4 right-4 z-[100] space-y-2 pointer-events-none">
        {toasts.map((t) => {
          const accentBar =
            t.type === "success"
              ? "border-l-[var(--dash-ok)]"
              : t.type === "error"
              ? "border-l-[var(--dash-danger)]"
              : "border-l-[var(--dash-accent)]"
          const dotColor =
            t.type === "success"
              ? "bg-[var(--dash-ok)]"
              : t.type === "error"
              ? "bg-[var(--dash-danger)]"
              : "bg-[var(--dash-accent)]"
          return (
            <div
              key={t.id}
              role={t.type === "error" ? "alert" : undefined}
              className={`pointer-events-auto min-w-[min(240px,calc(100vw-2rem))] max-w-[min(360px,calc(100vw-2rem))] pl-3.5 pr-2.5 py-2.5 rounded-none glass-dialog border border-l-2 ${accentBar} text-[13px] text-[var(--dash-text)] flex items-center gap-2.5`}
              style={{
                animation: t.leaving
                  ? "slideOutRight 0.22s var(--ease-out) forwards"
                  : "slideInRight 0.24s var(--ease-out) both",
              }}
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} aria-hidden />
              <span className="flex-1 leading-snug">{t.msg}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="w-7 h-7 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors shrink-0"
                aria-label="Close"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </Ctx.Provider>
  )
}
