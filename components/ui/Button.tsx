import type { ButtonHTMLAttributes } from "react"

const variants = {
  primary: "bg-[var(--dash-text)] text-[var(--dash-bg)] hover:bg-[var(--dash-accent)] border border-transparent",
  secondary: "bg-[var(--dash-card)]/85 border border-[var(--dash-border)] text-[var(--dash-text)] hover:border-[var(--dash-muted)]/60 hover:bg-[var(--dash-bg)]/80",
  ghost: "bg-transparent border border-transparent text-[var(--dash-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/80",
  danger: "bg-transparent border border-transparent text-[var(--dash-danger)] hover:text-[var(--dash-danger-strong)] hover:bg-[var(--dash-danger-soft)] hover:border-[var(--dash-danger-border)]",
} as const

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
  size?: "sm" | "md"
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-none transition-[color,background-color,border-color,opacity] duration-[var(--duration-fast)] active:opacity-80 disabled:opacity-45 disabled:pointer-events-none ${
        size === "sm" ? "px-3 py-1.5 text-xs min-h-[34px]" : "px-3.5 py-2 text-[13px] min-h-[38px]"
      } ${variants[variant]} ${className}`}
      {...props}
    />
  )
}
