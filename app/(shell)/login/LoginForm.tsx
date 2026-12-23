"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { submitCredentialLogin } from "@/lib/login-shared";
import { useLang } from "@/lib/lang-context";
import { useSiteSettings } from "@/lib/settings-context";

export default function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const { t, lang } = useLang();
  const settings = useSiteSettings();
  const zh = lang === "zh";
  const changed = searchParams.get("changed");
  const siteName = settings.siteName || (zh ? "慢日志" : "SlowLog");
  const siteNameEn = settings.siteNameEn || "SLOWLOG";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const out = await submitCredentialLogin(username, password, "/dashboard");
      if (out !== "ok") {
        setError(out === "invalid" ? t.loginFailed : t.loginNetworkError);
        setLoading(false);
      }
    } catch {
      setError(t.loginNetworkError);
      setLoading(false);
    }
  }

  return (
    <main id="main-content" className="min-h-screen bg-[var(--yh-bg)] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="paper-grain" aria-hidden />
      <span aria-hidden className="tick tick-tl" />
      <span aria-hidden className="tick tick-tr" />
      <span aria-hidden className="tick tick-bl" />
      <span aria-hidden className="tick tick-br" />

      <div className="relative w-full max-w-sm animate-[fadeInUp_0.5s_var(--ease-out)_both]">
        <div className="flex flex-col items-center gap-3 mb-10 text-center">
          <span className="w-11 h-11 rounded-full bg-[var(--yh-text)] text-[var(--yh-bg)] flex items-center justify-center serif italic text-[17px]">
            S
          </span>
          <div>
            <h1 className="serif text-[28px] font-semibold tracking-tight">{siteName}</h1>
            <p className="mono text-[10px] tracking-[0.22em] uppercase text-[var(--yh-muted)] mt-1.5">
              {siteNameEn} · {zh ? "写作台" : "Studio"}
            </p>
          </div>
        </div>

        {changed && (
          <div role="status" className="mb-5 text-[13px] text-[var(--yh-text)] border-l-2 border-l-[var(--yh-accent)] pl-3.5 py-2">
            {zh ? "账户已更新，请使用新凭据登录。" : "Account updated. Please sign in with your new credentials."}
          </div>
        )}

        <div className="border-t border-b border-[var(--yh-border)]/80 py-8">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label htmlFor="login-username" className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)] block mb-2">
                {zh ? "用户名" : "Username"}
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
                  aria-label={showPwd ? (zh ? "隐藏密码" : "Hide password") : (zh ? "显示密码" : "Show password")}
                >
                  {showPwd ? <EyeOff className="w-4 h-4 stroke-[1.6]" /> : <Eye className="w-4 h-4 stroke-[1.6]" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="text-[13px] text-[var(--dash-danger)] border-l-2 border-l-[var(--dash-danger)] pl-3.5 py-1.5 animate-[ffIn_0.2s_ease-out]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !username || !password}
              className="w-full py-3 bg-[var(--yh-text)] text-[var(--yh-bg)] mono text-[11px] tracking-[0.2em] uppercase hover:bg-[var(--yh-accent)] active:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-none min-h-[48px]"
            >
              {loading ? (zh ? "登录中…" : "Signing in…") : (zh ? "进入写作台" : "Sign in")}
            </button>
          </form>
        </div>

        <div className="flex items-center justify-between mt-6">
          <Link
            href="/"
            className="mono text-[11px] tracking-[0.14em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center"
          >
            ← {zh ? "返回站点" : "Back to site"}
          </Link>
          <span className="mono text-[10px] text-[var(--yh-muted)]/60">
            &copy; {new Date().getFullYear()} Yahajiang
          </span>
        </div>
      </div>
    </main>
  );
}
