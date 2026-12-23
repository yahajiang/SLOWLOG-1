"use client"
import { X } from "lucide-react"
import type { PageConfig } from "@/lib/page-config"
import { useLang } from "@/lib/lang-context"
import { Toggle } from "@/components/ui/Toggle"

function toHexInput(val: string | undefined, fallback: string): string {
  if (!val) return fallback
  const s = val.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    return "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]
  }
  return fallback
}

export function ConfigPanel({
  value,
  onChange,
  onClose,
}: {
  value: PageConfig
  onChange: (v: PageConfig) => void
  onClose?: () => void
}) {
  const { lang } = useLang()
  const zh = lang === "zh"
  const set = (patch: Partial<PageConfig>) => onChange({ ...value, ...patch })

  const segBtn = (active: boolean) =>
    `flex-1 min-h-[36px] px-2.5 text-xs border rounded-none font-medium transition-colors inline-flex items-center justify-center ${
      active
        ? "bg-[var(--dash-text)] text-[var(--dash-bg)] border-[var(--dash-text)]"
        : "bg-transparent text-[var(--dash-muted)] border-[var(--dash-border)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-bg)]/70"
    }`

  const label = "mono text-[10px] tracking-[0.16em] uppercase text-[var(--dash-muted)] mb-2"

  return (
    <aside className="w-[320px] shrink-0 glass-dialog border-l h-full overflow-y-auto flex flex-col animate-[ffIn_0.18s_var(--ease-out)]">
      <div className="h-12 px-5 flex items-center justify-between border-b border-[var(--glass-border)] shrink-0">
        <span className="text-[13px] font-semibold text-[var(--dash-text)]">
          {zh ? "页面外观设置" : "Page Appearance"}
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={zh ? "关闭" : "Close"}
            className="w-8 h-8 inline-flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-5 space-y-6 flex-1">
        <div>
          <p className={label}>{zh ? "布局模板" : "Layout"}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {([
              ["standard", zh ? "标准" : "Standard"],
              ["magazine", zh ? "杂志" : "Magazine"],
              ["fullscreen", zh ? "宽屏" : "Full"],
            ] as const).map(([k, text]) => (
              <button key={k} type="button" onClick={() => set({ layout: k })} className={segBtn(value.layout === k)}>
                {text}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className={label}>{zh ? "主题倾向" : "Theme"}</p>
          <div className="flex gap-1.5">
            {([
              ["system", zh ? "跟随系统" : "System"],
              ["light", zh ? "宣纸浅" : "Light"],
              ["dark", zh ? "夜墨深" : "Dark"],
            ] as const).map(([k, text]) => (
              <button
                key={k}
                type="button"
                onClick={() => set({ theme: k })}
                className={segBtn((value.theme || "system") === k)}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className={label}>{zh ? "字体家族" : "Typography"}</p>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => set({ fontFamily: "sans" })} className={segBtn(value.fontFamily === "sans")}>
              {zh ? "无衬线" : "Sans"}
            </button>
            <button type="button" onClick={() => set({ fontFamily: "serif" })} className={segBtn(value.fontFamily === "serif")}>
              {zh ? "衬线书卷" : "Serif"}
            </button>
          </div>
        </div>

        <div>
          <p className={label}>{zh ? "阅读栏宽" : "Content Width"}</p>
          <div className="flex gap-1.5">
            {([
              ["narrow", zh ? "窄栏" : "Narrow"],
              ["medium", zh ? "适中" : "Medium"],
              ["wide", zh ? "宽栏" : "Wide"],
            ] as const).map(([k, text]) => (
              <button key={k} type="button" onClick={() => set({ maxWidth: k })} className={segBtn(value.maxWidth === k)}>
                {text}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className={label}>{zh ? "点缀色" : "Accent"}</p>
            <div className="flex items-center gap-2 border border-[var(--dash-border)] px-2 py-1.5 bg-[var(--dash-bg)]/60">
              <input
                type="color"
                value={toHexInput(value.primaryColor, "#4a6fb5")}
                onChange={(e) => set({ primaryColor: e.target.value })}
                className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0 shrink-0"
              />
              <span className="mono text-[11px] text-[var(--dash-muted)] truncate">
                {toHexInput(value.primaryColor, "#4a6fb5")}
              </span>
            </div>
          </div>
          <div>
            <p className={label}>{zh ? "纸面底色" : "Background"}</p>
            <div className="flex items-center gap-2 border border-[var(--dash-border)] px-2 py-1.5 bg-[var(--dash-bg)]/60">
              <input
                type="color"
                value={toHexInput(value.backgroundColor, "#fefdfa")}
                onChange={(e) => set({ backgroundColor: e.target.value })}
                className="w-6 h-6 border-0 bg-transparent cursor-pointer p-0 shrink-0"
              />
              <span className="mono text-[11px] text-[var(--dash-muted)] truncate">
                {toHexInput(value.backgroundColor, "#fefdfa")}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--dash-border)]/60">
          <Toggle
            checked={value.showTOC}
            onChange={(e) => set({ showTOC: e.target.checked })}
            label={zh ? "显示右侧文章目录（TOC）" : "Show Table of Contents"}
          />
        </div>

        <p className="text-[11px] leading-relaxed text-[var(--dash-muted)] pt-4 border-t border-[var(--dash-border)]/60">
          {zh
            ? "所有配置均实时同步至右侧预览区与前台读者端（共享同一套 PostRenderer）。"
            : "Changes apply immediately to both live preview and the public reader view."}
        </p>
      </div>
    </aside>
  )
}
