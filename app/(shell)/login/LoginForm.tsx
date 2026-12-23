"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Eye, EyeOff } from "lucide-react"
import { submitCredentialLogin } from "@/lib/login-shared"
import { useLang } from "@/lib/lang-context"
import { useSiteSettings } from "@/lib/settings-context"
import { pickStudioMotto } from "@/lib/taglines"
import { APP_VERSION } from "@/lib/version"

const DEFAULT_GITHUB_URL = "https://github.com/yahajiang/SLOWLOG-1"

export default function LoginForm() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const searchParams = useSearchParams()
  const { t, lang } = useLang()
  const settings = useSiteSettings()
  const zh = lang === "zh"
  const [motto, setMotto] = useState("")
  useEffect(() => {
    setMotto(pickStudioMotto(lang))
  }, [lang])
  const changed = searchParams.get("changed")
  const siteName = settings.siteName || (zh ? "慢日志" : "SlowLog")
  const siteNameEn = settings.siteNameEn || "SLOWLOG"
  const githubUrl =
    (Array.isArray(settings.socialLinks)
      ? settings.socialLinks.find((l) => /github/i.test(l.name) || /github\.com/i.test(l.url))?.url
      : undefined) || DEFAULT_GITHUB_URL

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)

    try {
      const out = await submitCredentialLogin(username, password, "/dashboard")
      if (out !== "ok") {
        setError(out === "invalid" ? t.loginFailed : t.loginNetworkError)
        setLoading(false)
      }
    } catch {
      setError(t.loginNetworkError)
      setLoading(false)
    }
  }

  return (
    <main id="main-content" className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      <div className="paper-grain" aria-hidden />
      <span aria-hidden className="tick tick-tl" />
      <span aria-hidden className="tick tick-tr" />
      <span aria-hidden className="tick tick-bl" />
      <span aria-hidden className="tick tick-br" />

      <div className="relative w-full max-w-[400px] animate-[pageIn_0.3s_var(--ease-out)_both]">
        <div className="flex flex-col items-center gap-3 mb-8 text-center">
          <span className="w-11 h-11 rounded-full bg-[var(--yh-text)] text-[var(--yh-bg)] flex items-center justify-center serif italic text-[17px]">
            S
          </span>
          <div>
            <h1 className="serif text-[28px] font-semibold tracking-tight">{siteName}</h1>
            <p className="mono text-[10px] tracking-[0.22em] uppercase text-[var(--yh-muted)] mt-1.5">
              {siteNameEn} · {zh ? "写作台" : "Editorial Studio"}
            </p>
          </div>
        </div>

        {changed && (
          <div role="status" className="mb-5 text-[13px] text-[var(--yh-text)] glass-card border border-l-2 border-l-[var(--yh-accent)] px-4 py-2.5">
            {zh ? "账户已更新，请使用新凭据登录。" : "Account updated. Please sign in with your new credentials."}
          </div>
        )}

        <div className="glass-surface border p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label htmlFor="login-username" className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)] block mb-2">
                {zh ? "用户名 / 邮箱" : "Username / Email"}
              </label>
              <input
                id="login-username"
                name="username"
                autoComplete="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                className="w-full min-h-[48px] px-0 py-2.5 text-[15px] border-0 border-b border-[var(--yh-border)] bg-transparent focus:border-[var(--yh-text)] focus:outline-none transition-colors rounded-none disabled:opacity-60"
                placeholder={zh ? "请输入用户名" : "Enter username"}
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)] block mb-2">
                {zh ? "密码" : "Password"}
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  autoComplete="current-password"
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="w-full min-h-[48px] pl-0 pr-12 py-2.5 text-[15px] border-0 border-b border-[var(--yh-border)] bg-transparent focus:border-[var(--yh-text)] focus:outline-none transition-colors rounded-none disabled:opacity-60"
                  placeholder={zh ? "请输入密码" : "Enter password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-0 top-1/2 -translate-y-1/2 w-12 h-12 inline-flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
                  aria-label={showPwd ? (zh ? "隐藏密码" : "Hide password") : zh ? "显示密码" : "Show password"}
                >
                  {showPwd ? <EyeOff className="w-4 h-4 stroke-[1.6]" /> : <Eye className="w-4 h-4 stroke-[1.6]" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="text-[13px] text-[var(--dash-danger)] bg-[var(--dash-danger-soft)] border-l-2 border-l-[var(--dash-danger)] px-3.5 py-2 animate-[ffIn_0.2s_ease-out]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !username || !password}
              className="w-full py-3 bg-[var(--yh-text)] text-[var(--yh-bg)] mono text-[11px] tracking-[0.2em] uppercase hover:bg-[var(--yh-accent)] active:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-none min-h-[48px]"
            >
              {loading ? (zh ? "登录中…" : "Signing in…") : zh ? "进入写作台" : "Sign in"}
            </button>
          </form>
        </div>

        <div className="flex items-center justify-between mt-5">
          <Link
            href="/"
            className="mono text-[11px] tracking-[0.14em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center"
          >
            ← {zh ? "返回站点" : "Back to site"}
          </Link>
          <div className="flex items-center gap-3 mono text-[11px] tracking-[0.12em] text-[var(--yh-muted)]">
            <span className="text-[10px] opacity-75 tabular-nums">{APP_VERSION}</span>
            <span className="opacity-35">·</span>
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="uppercase hover:text-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              <span>GitHub</span>
            </a>
          </div>
        </div>
        {motto && (
          <p className="text-center serif italic text-[13px] text-[var(--yh-muted)]/75 mt-4">
            {motto}
          </p>
        )}
      </div>
    </main>
  )
}
