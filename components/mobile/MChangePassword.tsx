"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { signOut } from "next-auth/react"
import { Eye, EyeOff } from "lucide-react"
import { useLang } from "@/lib/lang-context"
import { BrandMark } from "@/components/ui/Panel"

/** 移动端首次改密（N-7）：和纸高模糊卡片 + 密码显隐切换 */
export function MChangePassword() {
  const { lang } = useLang()
  const zh = lang === "zh"
  const [currentPassword, setCurrentPassword] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [newName, setNewName] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")

    const trimmedEmail = newEmail.trim()
    const trimmedPwd = newPassword.trim()
    const trimmedConfirm = confirmPassword.trim()
    const trimmedName = newName.trim()

    if (!currentPassword.trim() || !trimmedEmail || !trimmedPwd || !trimmedName) {
      setError(zh ? "请填写所有字段" : "Please fill in all fields")
      return
    }
    if (trimmedPwd.length < 8) {
      setError(zh ? "密码至少 8 位" : "Password must be at least 8 characters")
      return
    }
    if (trimmedPwd !== trimmedConfirm) {
      setError(zh ? "两次密码不一致" : "Passwords do not match")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          email: trimmedEmail,
          password: trimmedPwd,
          confirmPassword: trimmedConfirm,
          name: trimmedName,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || (zh ? "修改失败" : "Update failed"))
        setLoading(false)
        return
      }
      await signOut({ redirect: false })
      router.push("/m/login?changed=1")
      router.refresh()
    } catch {
      setError(zh ? "网络错误" : "Network error")
      setLoading(false)
    }
  }

  const inputCls =
    "w-full px-3 py-3 text-base border border-[var(--yh-border)] bg-[var(--dash-bg)]/70 focus:bg-[var(--dash-card)] focus:border-[var(--yh-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--yh-accent)]/20 transition-colors rounded-none min-h-[48px]"
  const labelCls = "mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)] block mb-1.5"

  return (
    <div data-m="1" className="min-h-screen flex items-center justify-center p-5 relative overflow-hidden">
      <div className="paper-grain" aria-hidden />
      <div className="relative w-full max-w-sm section-in">
        <div className="flex flex-col items-center text-center mb-6">
          <Link href="/m" className="inline-flex items-center gap-2.5 active:opacity-60">
            <BrandMark className="w-8 h-8 text-[13px]" />
            <span className="serif text-xl font-semibold">慢日志</span>
          </Link>
          <p className="mono text-[10px] tracking-[0.2em] uppercase text-[var(--yh-muted)] mt-2">
            {zh ? "修改账号与密码" : "Update Account & Password"}
          </p>
        </div>

        <div className="mb-4 text-[13px] leading-relaxed text-[var(--yh-text)] glass-card border border-l-2 border-l-[var(--yh-accent)] px-4 py-3">
          {zh
            ? "请验证当前密码，并设置新的登录邮箱、密码和显示名称。"
            : "Verify your current password and set your new email, password, and display name."}
        </div>

        <div className="glass-surface border p-6">
          <div className="flex justify-end mb-3">
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-xs text-[var(--yh-muted)] active:opacity-60"
            >
              {showPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPwd ? (zh ? "隐藏密码" : "Hide") : zh ? "显示密码" : "Show"}</span>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={labelCls}>{zh ? "当前密码" : "Current Password"}</label>
              <input
                type={showPwd ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls}
                placeholder={zh ? "验证身份用" : "Verify your identity"}
              />
            </div>

            <div>
              <label className={labelCls}>{zh ? "新邮箱" : "New Email"}</label>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className={inputCls}
                placeholder="your@email.com"
              />
            </div>

            <div>
              <label className={labelCls}>{zh ? "新密码" : "New Password"}</label>
              <input
                type={showPwd ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
                placeholder={zh ? "至少 8 位" : "At least 8 characters"}
              />
            </div>

            <div>
              <label className={labelCls}>{zh ? "确认密码" : "Confirm Password"}</label>
              <input
                type={showPwd ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputCls}
                placeholder={zh ? "再次输入密码" : "Re-enter password"}
              />
            </div>

            <div>
              <label className={labelCls}>{zh ? "显示名称" : "Display Name"}</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className={inputCls}
                placeholder={zh ? "您的名称" : "Your name"}
              />
            </div>

            {error && (
              <div role="alert" className="text-[13px] text-[var(--dash-danger)] bg-[var(--dash-danger-soft)] border-l-2 border-l-[var(--dash-danger)] px-3.5 py-2.5 animate-[ffIn_0.2s_ease-out]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={
                loading ||
                !currentPassword ||
                !newEmail.trim() ||
                !newPassword.trim() ||
                !confirmPassword ||
                !newName.trim()
              }
              className="w-full py-3.5 bg-[var(--yh-text)] text-[var(--yh-bg)] mono text-[11px] tracking-[0.2em] uppercase hover:bg-[var(--yh-accent)] active:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-none min-h-[48px]"
            >
              {loading ? (zh ? "保存中…" : "Saving…") : zh ? "确认修改" : "Confirm"}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-[var(--yh-muted)] mt-5">
          {zh
            ? "修改后将自动退出，请使用新凭据重新登录。"
            : "You will be signed out after this change. Sign in again with your new credentials."}
        </p>
      </div>
    </div>
  )
}
