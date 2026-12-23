"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import { Eye, EyeOff } from "lucide-react"
import { useLang } from "@/lib/lang-context"
import { BrandMark } from "@/components/ui/Panel"
import { inputCls } from "@/components/ui/Input"

export default function ChangePasswordPage() {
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
      const isMobile = /Android.*Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent)
      router.push(isMobile ? "/m/login?changed=1" : "/login?changed=1")
    } catch {
      setError(zh ? "网络错误" : "Network error")
      setLoading(false)
    }
  }

  const label = "mono text-[10px] tracking-[0.18em] uppercase text-[var(--dash-muted)] block mb-1.5"

  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center p-4 section-in">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-7">
          <BrandMark className="w-10 h-10 text-[15px] mb-3" />
          <h1 className="serif text-2xl font-semibold text-[var(--dash-text)]">
            {zh ? "修改账号与密码" : "Update Account & Password"}
          </h1>
          <p className="text-[13px] text-[var(--dash-muted)] mt-2 leading-relaxed max-w-sm">
            {zh
              ? "请验证当前密码，并设置新的登录邮箱、密码与显示名称。"
              : "Verify your current password and set your new email, password, and display name."}
          </p>
        </div>

        <div className="glass-surface border p-7 rounded-none">
          <div className="flex justify-end mb-4">
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--dash-muted)] hover:text-[var(--dash-text)] transition-colors"
            >
              {showPwd ? <EyeOff className="w-3.5 h-3.5 stroke-[1.6]" /> : <Eye className="w-3.5 h-3.5 stroke-[1.6]" />}
              <span>{showPwd ? (zh ? "隐藏密码" : "Hide") : zh ? "显示密码" : "Show"}</span>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={label}>{zh ? "当前密码" : "Current Password"}</label>
              <input
                type={showPwd ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls("md", "admin")}
                placeholder={zh ? "用于验证身份" : "Verify your identity"}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>{zh ? "新邮箱" : "New Email"}</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className={inputCls("md", "admin")}
                  placeholder="your@email.com"
                  autoFocus
                />
              </div>
              <div>
                <label className={label}>{zh ? "显示名称" : "Display Name"}</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className={inputCls("md", "admin")}
                  placeholder={zh ? "您的名称" : "Your name"}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>{zh ? "新密码" : "New Password"}</label>
                <input
                  type={showPwd ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputCls("md", "admin")}
                  placeholder={zh ? "至少 8 位" : "At least 8 characters"}
                />
              </div>
              <div>
                <label className={label}>{zh ? "确认密码" : "Confirm Password"}</label>
                <input
                  type={showPwd ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputCls("md", "admin")}
                  placeholder={zh ? "再次输入密码" : "Re-enter password"}
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="text-[13px] text-[var(--dash-danger)] bg-[var(--dash-danger-soft)] border-l-2 border-l-[var(--dash-danger)] px-4 py-2.5 animate-[ffIn_0.2s_ease-out]"
              >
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
              className="w-full min-h-[44px] bg-[var(--dash-text)] text-[var(--dash-bg)] mono text-[11px] tracking-[0.18em] uppercase hover:bg-[var(--dash-accent)] active:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-none font-medium mt-2"
            >
              {loading ? (zh ? "保存中…" : "Saving…") : zh ? "确认修改" : "Confirm Update"}
            </button>
          </form>
        </div>

        <p className="text-center text-[11px] text-[var(--dash-muted)] mt-5">
          {zh ? "修改后将自动退出，请使用新凭据重新登录。" : "You will be signed out after updating. Sign in again with your new credentials."}
        </p>
      </div>
    </div>
  )
}
