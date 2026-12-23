"use client"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { Eye, EyeOff } from "lucide-react"
import { useToast } from "@/components/ui/Toast"
import { useLang } from "@/lib/lang-context"

/** 账号管理卡片：基于 /api/auth/change-password（当前密码复核 + 两次确认 + 显隐切换） */
export function AccountCard() {
  const { t, lang } = useLang()
  const zh = lang === "zh"
  const { toast } = useToast()
  const router = useRouter()
  const [currentPassword, setCurrentPassword] = useState("")
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (password !== confirmPassword) {
      setError(zh ? "两次密码不一致" : "Passwords do not match")
      return
    }
    setSaving(true)
    try {
      const r = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, email, password, name, confirmPassword }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) {
        setError(d.error || (zh ? "修改失败" : "Update failed"))
        setSaving(false)
        return
      }
      toast(t.acctSaved, "success")
      await signOut({ redirect: false })
      router.push("/login?changed=1")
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
      <p className="text-[11px] text-[var(--dash-muted)] mt-1.5 mb-5 leading-relaxed">{t.acctDesc}</p>

      <form onSubmit={submit} className="flex-1 flex flex-col">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={label}>{t.acctCurrent}</label>
              <input
                type={showPwd ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={input}
                autoComplete="current-password"
              />
            </div>
            <div>
              <label className={label}>{t.acctEmail}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={input}
                placeholder="your@email.com"
              />
            </div>
            <div>
              <label className={label}>{t.acctName}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={input}
                placeholder={zh ? "显示名称" : "Display name"}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>{t.acctNewPass}</label>
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
                autoComplete="new-password"
                placeholder={zh ? "至少 8 位" : "At least 8 characters"}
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
            disabled={saving || !currentPassword || !email || !password || !confirmPassword || !name}
            className="min-h-[40px] px-6 bg-[var(--dash-text)] text-[var(--dash-bg)] text-[13px] font-medium hover:bg-[var(--dash-accent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? (zh ? "保存中…" : "Saving…") : t.acctSave}
          </button>
        </div>
      </form>
    </section>
  )
}
