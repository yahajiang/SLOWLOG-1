"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Plus, X } from "lucide-react"
import { useToast } from "@/components/ui/Toast"
import { DropdownSelect } from "@/components/ui/DropdownSelect"
import { useLang } from "@/lib/lang-context"
import { SettingsPageSkeleton } from "@/components/dashboard/Skeleton"
import { ListError } from "@/components/ui/ListError"
import { loadObject } from "@/lib/admin-fetch"
import { AccountCard } from "@/components/dashboard/AccountCard"

const input =
  "mt-1.5 w-full min-h-[40px] px-3 py-2 text-[13px] border border-[var(--dash-border)] rounded-none bg-[var(--dash-bg)]/70 focus:bg-[var(--dash-card)] focus:border-[var(--dash-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--dash-accent)]/20 transition-colors"
const rowInput =
  "min-h-[40px] px-3 py-2 text-[13px] border border-[var(--dash-border)] rounded-none bg-[var(--dash-bg)]/70 focus:bg-[var(--dash-card)] focus:border-[var(--dash-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--dash-accent)]/20 transition-colors"
const label = "mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]"

function Section({
  title,
  applies,
  children,
  className = "",
}: {
  title: string
  applies: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`glass-card border rounded-none p-6 ${className}`}>
      <div className="flex items-center gap-2.5">
        <span className="w-4 h-px bg-[var(--dash-accent)]" aria-hidden />
        <h2 className="text-[14px] font-semibold tracking-wide text-[var(--dash-text)]">{title}</h2>
      </div>
      <p className="text-[11px] text-[var(--dash-muted)] mt-1.5 leading-relaxed">{applies}</p>
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">{children}</div>
    </section>
  )
}

function Full({ children }: { children: React.ReactNode }) {
  return <div className="sm:col-span-2">{children}</div>
}

type SocialLink = { name: string; url: string }

export function SettingsForm() {
  const router = useRouter()
  const [form, setForm] = useState<any>(null)
  const [postsPerPageInput, setPostsPerPageInput] = useState("10")
  const [saving, setSaving] = useState(false)
  const [loadErr, setLoadErr] = useState<string | null>(null)
  const { toast } = useToast()
  const { lang } = useLang()
  const zh = lang === "zh"

  const load = async () => {
    const r = await loadObject("/api/settings")
    setForm(r.data)
    if (r.data?.postsPerPage != null) setPostsPerPageInput(String(r.data.postsPerPage))
    setLoadErr(r.error)
  }
  useEffect(() => {
    void load()
  }, [])

  const links: SocialLink[] = Array.isArray(form?.socialLinks) ? form.socialLinks : []
  const setLink = (i: number, patch: Partial<SocialLink>) => {
    const arr = [...links]
    arr[i] = { ...arr[i], ...patch }
    setForm({ ...form, socialLinks: arr })
  }
  const addLink = () => setForm({ ...form, socialLinks: [...links, { name: "", url: "https://" }] })
  const delLink = (i: number) =>
    setForm({ ...form, socialLinks: links.filter((_: SocialLink, j: number) => j !== i) })

  const save = async () => {
    setSaving(true)
    const parsedPerPage = Math.min(100, Math.max(1, parseInt(postsPerPageInput, 10) || 10))
    setPostsPerPageInput(String(parsedPerPage))
    const payload = { ...form, postsPerPage: parsedPerPage }
    setForm(payload)
    const r = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    setSaving(false)
    if (r.ok) {
      toast(zh ? "设置已保存" : "Settings saved", "success")
      router.refresh()
    } else {
      const j = await r.json().catch(() => ({}))
      toast(j.error || (zh ? "保存失败" : "Save failed"), "error")
    }
  }

  if (loadErr) return <ListError onRetry={() => void load()} />
  if (!form) return <SettingsPageSkeleton />

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <Section
          title={zh ? "站点信息" : "Site Info"}
          applies={
            zh
              ? "作用于：浏览器标题 · 顶部导航 · 搜索引擎摘要 · RSS"
              : "Applies to: browser title · header · SEO snippets · RSS"
          }
        >
          <div>
            <label className={label}>{zh ? "站点名称" : "Site Name"}</label>
            <input value={form.siteName || ""} onChange={(e) => setForm({ ...form, siteName: e.target.value })} className={input} />
          </div>
          <div>
            <label className={label}>{zh ? "英文站名" : "Site Name (EN)"}</label>
            <input value={form.siteNameEn || ""} onChange={(e) => setForm({ ...form, siteNameEn: e.target.value })} className={input} placeholder="SlowLog" />
          </div>
          <Full>
            <label className={label}>{zh ? "站点描述" : "Description"}</label>
            <input value={form.siteDescription || ""} onChange={(e) => setForm({ ...form, siteDescription: e.target.value })} className={input} />
          </Full>
          <Full>
            <label className={label}>{zh ? "英文描述" : "Description (EN)"}</label>
            <input value={form.siteDescriptionEn || ""} onChange={(e) => setForm({ ...form, siteDescriptionEn: e.target.value })} className={input} />
          </Full>
          <Full>
            <label className={label}>{zh ? "关键词" : "Keywords"}</label>
            <input value={form.siteKeywords || ""} onChange={(e) => setForm({ ...form, siteKeywords: e.target.value })} className={input} />
          </Full>
        </Section>

        <Section
          title={zh ? "页脚与社交" : "Footer & Social"}
          applies={
            zh
              ? "作用于：全站页脚随机格言池与社交链接（留空则仅从内置格言库随机展示）"
              : "Applies to: footer rotating tagline pool & social links (leave blank to rotate built-in lines)"
          }
          className="flex flex-col"
        >
          <div>
            <label className={label}>{zh ? "附加页脚文案" : "Extra footer tagline"}</label>
            <input
              value={form.footerText || ""}
              onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              className={input}
              placeholder={zh ? "留空则全量随机展示" : "Leave blank for random pool"}
            />
          </div>
          <div>
            <label className={label}>{zh ? "附加页脚文案（英文）" : "Extra footer tagline (EN)"}</label>
            <input
              value={form.footerTextEn || ""}
              onChange={(e) => setForm({ ...form, footerTextEn: e.target.value })}
              className={input}
              placeholder={zh ? "留空则全量随机展示" : "Leave blank for random pool"}
            />
          </div>
          <Full>
            <label className={label}>{zh ? "社交链接" : "Social links"}</label>
            <div className="mt-1.5 space-y-2">
              {links.map((l, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    value={l.name}
                    onChange={(e) => setLink(i, { name: e.target.value })}
                    className={`${rowInput} w-28 sm:w-32 shrink-0`}
                    placeholder={zh ? "名称" : "Name"}
                  />
                  <input
                    value={l.url}
                    onChange={(e) => setLink(i, { url: e.target.value })}
                    className={`${rowInput} flex-1 min-w-0 font-mono text-xs`}
                    placeholder="https://…"
                  />
                  <button
                    type="button"
                    onClick={() => delLink(i)}
                    title={zh ? "删除" : "Remove"}
                    aria-label={zh ? "删除社交链接" : "Remove social link"}
                    className="shrink-0 w-10 h-10 flex items-center justify-center text-[var(--dash-muted)] hover:text-[var(--dash-danger)] hover:bg-[var(--dash-danger-soft)] border border-[var(--dash-border)] rounded-none transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {links.length < 10 && (
                <button
                  type="button"
                  onClick={addLink}
                  className="min-h-[36px] inline-flex items-center gap-1.5 text-xs px-3 border border-[var(--dash-border)] rounded-none bg-transparent hover:bg-[var(--dash-bg)]/80 text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{zh ? "添加链接" : "Add link"}</span>
                </button>
              )}
            </div>
          </Full>
        </Section>

        <Section
          title={zh ? "品牌资源" : "Brand Assets"}
          applies={
            zh
              ? "作用于：浏览器标签图标（Favicon）· 顶部导航 Logo（留空使用内置 S 印章）"
              : "Applies to: favicon & header logo (leave blank for built-in S mark)"
          }
        >
          <div>
            <label className={label}>Favicon URL</label>
            <input value={form.siteIconUrl || ""} onChange={(e) => setForm({ ...form, siteIconUrl: e.target.value })} className={`${input} font-mono text-xs`} placeholder="https://…" />
          </div>
          <div>
            <label className={label}>Logo URL</label>
            <input value={form.logoUrl || ""} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className={`${input} font-mono text-xs`} placeholder="https://…" />
          </div>
        </Section>

        <Section
          title={zh ? "阅读与外观" : "Reading & Appearance"}
          applies={
            zh
              ? "作用于：后台文章列表分页 · 访客未选择主题时的默认外观"
              : "Applies to: dashboard pagination & default visitor theme"
          }
          className="flex flex-col"
        >
          <div>
            <label className={label}>{zh ? "每页文章数" : "Posts per page"}</label>
            <input
              type="number"
              min={1}
              max={100}
              value={postsPerPageInput}
              onChange={(e) => setPostsPerPageInput(e.target.value)}
              onBlur={() => {
                const n = Math.min(100, Math.max(1, parseInt(postsPerPageInput, 10) || 10))
                setPostsPerPageInput(String(n))
                setForm({ ...form, postsPerPage: n })
              }}
              className={`${input} tabular-nums`}
            />
          </div>
          <div>
            <label className={label}>{zh ? "默认主题" : "Default theme"}</label>
            <div className="mt-1.5">
              <DropdownSelect
                className="w-full"
                triggerClassName="min-h-[40px]"
                value={form.theme || "system"}
                onChange={(v) => setForm({ ...form, theme: v })}
                options={[
                  { value: "light", label: zh ? "浅色（宣纸）" : "Light" },
                  { value: "dark", label: zh ? "深色（夜墨）" : "Dark" },
                  { value: "system", label: zh ? "跟随系统" : "System" },
                ]}
                ariaLabel={zh ? "主题" : "Theme"}
              />
            </div>
          </div>
          <Full>
            <div className="pt-3 border-t border-[var(--dash-border)]/60 flex justify-end">
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving}
                className="min-h-[40px] px-6 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[13px] font-medium hover:bg-[var(--dash-accent)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? (zh ? "保存中…" : "Saving…") : zh ? "保存站点设置" : "Save settings"}
              </button>
            </div>
          </Full>
        </Section>
      </div>

      <AccountCard />
    </div>
  )
}
