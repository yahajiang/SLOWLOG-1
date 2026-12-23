export function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="glass-card border rounded-none p-5 transition-colors duration-[var(--duration-normal)]">
      <p className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--dash-muted)] font-medium mb-2">
        {label}
      </p>
      <p className="serif text-2xl font-medium tracking-tight text-[var(--dash-text)] tabular-nums">
        {value}
      </p>
      {sub && <p className="text-xs text-[var(--dash-muted)] mt-1">{sub}</p>}
    </div>
  )
}
