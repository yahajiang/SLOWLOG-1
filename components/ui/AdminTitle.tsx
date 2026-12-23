import type { ReactNode } from "react"

/**
 * 后台页面主标题（书卷编辑部风）：
 * 统一前台 serif 衬线语感，辅以可选的 mono 栏标与副标题，告别割裂的纯工具字体。
 */
export function AdminTitle({
  children,
  kicker,
  subtitle,
  className = "",
}: {
  children: ReactNode
  kicker?: string
  subtitle?: string
  className?: string
}) {
  return (
    <div className={className}>
      {kicker && (
        <p className="mono text-[10px] tracking-[0.22em] uppercase text-[var(--dash-muted)] mb-1">
          {kicker}
        </p>
      )}
      <h1 className="serif text-[26px] sm:text-[28px] font-semibold tracking-tight leading-tight text-[var(--dash-text)]">
        {children}
      </h1>
      {subtitle && (
        <p className="text-[13px] text-[var(--dash-muted)] mt-1.5 leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  )
}
