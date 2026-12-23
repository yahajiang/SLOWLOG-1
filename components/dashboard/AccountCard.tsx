"use client"
import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { Eye, EyeOff } from "lucide-react"
import { useToast } from "@/components/ui/Toast"
import { useLang } from "@/lib/lang-context"

/**
 * 账号管理卡片：自动回填当前账号邮箱与名称；
 * 支持单独改密码（邮箱/名称保持原值）、单独改邮箱或名称（新密码留空），或一并更新。
 */
export function AccountCard() {
  const { t, lang } = useLang()
  const zh = lang === "zh"
  const { toast } = useToast()
  const router = useRouter()
  const pathname = usePathname()
  const [initialEmail, setInitialEmail] = useState("")
  const [initialName, setInitialName] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch("/api/auth/change-password", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return
        const em = d.email || ""
        const nm = d.name || ""
        setInitialEmail(em)
        setInitialName(nm)
        setEmail(em)
        setName(nm)
      })
      .catch(() => {})
  }, [])

  const trimmedEmail = email.trim()
  const trimmedName = name.trim()
  const hasPasswordChange = password.length > 0
  const hasEmailChange = Boolean(trimmedEmail && trimmedEmail.toLowerCase() !== initialEmail.toLowerCase())
  const hasNameChange = Boolean(trimmedName && trimmedName !== initialName)
  const hasAnyChange = hasPasswordChange || hasEmailChange || hasNameChange

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!currentPassword) {
      setError(zh ? "请输入当前密码以验证身份" : "Enter current password")
      return
    }
    if (hasPasswordChange) {
      if (password.length < 8) {
        setError(zh ? "新密码至少 8 位" : "New password must be at least 8 characters")
        return
      }
      if (password !== confirmPassword) {
        setError(zh ? "两次新密码不一致" : "Passwords do not match")
        return
      }
    }
    if (!hasAnyChange) {
      setError(zh ? "未检测到需要修改的内容" : "No changes to save")
      return
    }

    setSaving(true)
    try {
      const payload: Record<string, string> = { currentPassword }
      if (trimmedEmail) payload.email = trimmedEmail
      if (trimmedName) payload.name = trimmedName
      if (hasPasswordChange) {
        payload.password = password
        payload.confirmPassword = confirmPassword
      }
      const r = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        setError(d.error || (zh ? "修改失败" : "Update failed"))
        setSaving(false)
        return
      }
      if (d.requiresRelogin !== false) {
        toast(t.acctSaved, "success")
        await signOut({ redirect: false })
        router.push(pathname.startsWith("/m") ? "/m/login?changed=1" : "/login?changed=1")
      } else {
        toast(zh ? "账号资料已更新" : "Account profile updated", "success")
        setInitialName(d.name || trimmedName)
        setCurrentPassword("")
        setSaving(false)
        router.refresh()
      }
    } catch {
      setError(zh ? "网络错误" : "Network error")
      setSaving(false)
    }
  }

  const input =
    "mt-1.5 w-full min-h-[40px] px-3 py-2 text-[13px] border border-[var(--dash-border)] rounded-none bg-[var(--dash-bg)]/70 focus:bg-[var(--dash-card)] focus:border-[var(--dash-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--dash-accent)]/20 transition-colors"
  const label = "mono text-[10px] tracking-[0.14em] uppercase text-[var(--dash-muted)]"

  return (
    <section className="glass-card border rounded-none p-6 flex flex-col">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-4 h-px bg-[var(--dash-accent)]" aria-hidden />
          <h2 className="text-[14px] font-semibold tracking-wide text-[var(--dash-text)]">{t.acctTitle}</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowPwd((v) => !v)}
          className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 text-xs text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
        >
          {showPwd ? <EyeOff className="w-3.5 h-3.5 stroke-[1.6]" /> : <Eye className="w-3.5 h-3.5 stroke-[1.6]" />}
          <span>{showPwd ? (zh ? "隐藏密码" : "Hide") : zh ? "显示密码" : "Show"}</span>
        </button>
      </div>
      <p className="text-[11px] text-[var(--dash-muted)] mt-1.5 mb-5 leading-relaxed">
        {zh
          ? `可单独修改密码（保持原邮箱不动）或同时更换邮箱与显示名称${initialEmail ? ` · 当前登录：${initialEmail}` : ""}`
          : `Update password alone or change email & name${initialEmail ? ` · Signed in as ${initialEmail}` : ""}`}
      </p>

      <form onSubmit={submit} className="flex-1 flex flex-col">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={label}>{t.acctCurrent} *</label>
              <input
                type={showPwd ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={input}
                autoComplete="current-password"
                placeholder={zh ? "必填，验证身份" : "Required"}
              />
            </div>
            <div>
              <label className={label}>{zh ? "登录邮箱（可保持不变）" : "Email (optional)"}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={input}
                placeholder={initialEmail || "your@email.com"}
              />
            </div>
            <div>
              <label className={label}>{zh ? "显示名称（可保持不变）" : "Display Name (optional)"}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={input}
                placeholder={initialName || (zh ? "显示名称" : "Display name")}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>{zh ? "新密码（不改密码可留空）" : "New Password (optional)"}</label>
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
                autoComplete="new-password"
                placeholder={zh ? "至少 8 位；留空则保持原密码" : "At least 8 chars; blank to keep"}
              />
            </div>
            <div>
              <label className={label}>{t.acctConfirm}</label>
              <input
                type={showPwd ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={input}
                autoComplete="new-password"
                placeholder={zh ? "再次输入新密码" : "Re-enter new password"}
              />
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 text-[13px] text-[var(--dash-danger)] border-l-2 border-l-[var(--dash-danger)] bg-[var(--dash-danger-soft)] px-4 py-2.5"
          >
            {error}
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-[var(--dash-border)]/60 flex justify-end">
          <button
            type="submit"
            disabled={saving || !currentPassword || !hasAnyChange || (hasPasswordChange && !confirmPassword)}
            className="min-h-[40px] px-6 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[13px] font-medium hover:bg-[var(--dash-accent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? (zh ? "保存中…" : "Saving…") : t.acctSave}
          </button>
        </div>
      </form>
    </section>
  )
}
