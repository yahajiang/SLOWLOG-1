"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { Check } from "lucide-react"

export type DropdownOption = {
  value: string
  label: string
}

/** 后台筛选下拉：直角 + 和纸磨砂玻璃弹层 + 完整键盘上下键导航 */
export function DropdownSelect({
  value,
  onChange,
  options,
  className = "",
  triggerClassName = "",
  ariaLabel,
  minWidth = 0,
}: {
  value: string
  onChange: (v: string) => void
  options: DropdownOption[]
  className?: string
  triggerClassName?: string
  ariaLabel?: string
  minWidth?: number
}) {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const selected = options.find((o) => o.value === value) ?? options[0]

  const closeTimerRef = useRef<number | null>(null)
  const close = useCallback((returnFocus = false) => {
    setClosing(true)
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
      closeTimerRef.current = null
      if (returnFocus) triggerRef.current?.focus()
    }, 150)
  }, [])
  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current)
    },
    []
  )

  const openMenu = useCallback(() => {
    const idx = Math.max(0, options.findIndex((o) => o.value === value))
    setActiveIdx(idx)
    setOpen(true)
  }, [options, value])

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        close(true)
      } else if (e.key === "ArrowDown") {
        e.preventDefault()
        setActiveIdx((i) => (i + 1) % Math.max(1, options.length))
      } else if (e.key === "ArrowUp") {
        e.preventDefault()
        setActiveIdx((i) => (i - 1 + options.length) % Math.max(1, options.length))
      } else if (e.key === "Home") {
        e.preventDefault()
        setActiveIdx(0)
      } else if (e.key === "End") {
        e.preventDefault()
        setActiveIdx(Math.max(0, options.length - 1))
      } else if (e.key === "Enter" && activeIdx >= 0 && options[activeIdx]) {
        e.preventDefault()
        onChange(options[activeIdx].value)
        close(true)
      }
    }
    document.addEventListener("mousedown", onDoc)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDoc)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, close, options, activeIdx, onChange])

  return (
    <div ref={rootRef} className={`relative ${className}`} style={minWidth ? { minWidth } : undefined}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : openMenu())}
        className={`w-full min-h-[38px] px-3 py-1.5 text-[13px] border border-[var(--dash-border)] rounded-none bg-[var(--dash-card)]/85 text-left flex items-center justify-between gap-2 text-[var(--dash-text)] hover:border-[var(--dash-muted)]/60 focus:border-[var(--dash-accent)] focus:ring-1 focus:ring-[var(--dash-accent)]/20 focus:outline-none transition-colors ${triggerClassName}`}
      >
        <span className="truncate">{selected?.label ?? ""}</span>
        <svg
          className={`w-3 h-3 shrink-0 text-[var(--dash-muted)] transition-transform duration-[var(--duration-fast)] ${open ? "rotate-180" : ""}`}
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden
        >
          <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square" />
        </svg>
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-auto border glass-dialog py-1 ${closing ? "panel-out" : "panel-in"}`}
        >
          {options.map((o, idx) => {
            const active = o.value === value
            const highlighted = idx === activeIdx
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={active}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  onChange(o.value)
                  close()
                }}
                className={`w-full text-left px-3 py-2 text-[13px] flex items-center justify-between gap-2 transition-colors focus-visible:outline-none ${
                  active
                    ? "bg-[var(--dash-accent-soft)] text-[var(--dash-accent)] font-medium"
                    : highlighted
                    ? "bg-[var(--dash-bg)]/85 text-[var(--dash-text)]"
                    : "text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/70"
                }`}
              >
                <span className="truncate">{o.label}</span>
                {active && <Check className="w-3.5 h-3.5 shrink-0 text-[var(--dash-accent)]" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
