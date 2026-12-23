import type { ReactNode } from "react"

const tones = {
  ok: "bg-[var(--dash-ok-soft)] text-[var(--dash-ok)] border-[var(--dash-ok-border)]",
  warn: "bg-[var(--dash-warn-soft)] text-[var(--dash-warn)] border-[var(--dash-warn-border)]",
  info: "bg-[var(--dash-info-soft)] text-[var(--dash-info)] border-[var(--dash-info-border)]",
} as const

const dots = {
  ok: "bg-[var(--dash-ok)]",
  warn: "bg-[var(--dash-warn)]",
  info: "bg-[var(--dash-info)]",
} as const

export function Badge({
  tone = "ok",
  children,
}: {
  tone?: keyof typeof tones
  children: ReactNode
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-none border font-medium whitespace-nowrap ${tones[tone]}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dots[tone]}`} aria-hidden />
      {children}
    </span>
  )
}
