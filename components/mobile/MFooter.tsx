"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useLang } from "@/lib/lang-context"
import { useSiteSettings } from "@/lib/settings-context"
import { pickTagline } from "@/lib/taglines"
import { APP_VERSION } from "@/lib/version"

interface MFooterProps {
  /** 对应的桌面端地址（“桌面版”按钮跳转用） */
  desktopHref: string
}

/** 移动端页脚：书末版记感，每次访问与切换页面随机展示格言 + 版本号 */
export function MFooter({ desktopHref }: MFooterProps) {
  const { t, lang } = useLang()
  const pathname = usePathname()
  const settings = useSiteSettings()
  const customFooter = lang === "zh" ? settings.footerText : settings.footerTextEn
  const [motto, setMotto] = useState(t.footerTagline)
  const socialLinks = settings.socialLinks
  const hasGithubInSocial = socialLinks.some(
    (s) => /github/i.test(s.name) || /github\.com/i.test(s.url)
  )

  useEffect(() => {
    setMotto((prev) => pickTagline(lang, prev, customFooter))
  }, [lang, pathname, customFooter])

  function goDesktop() {
    document.cookie = "view=desktop; path=/; max-age=31536000"
    window.location.href = desktopHref
  }

  return (
    <footer className="mt-auto w-full border-t border-[var(--yh-border)]/70 pb-[env(safe-area-inset-bottom)]">
      <div className="w-full mx-auto px-5 py-8 flex flex-col items-center gap-3 text-center">
        <div className="flex items-center gap-2 text-[13px]">
          <span className="font-medium text-[var(--yh-text)]">{settings.siteName || "慢日志"}</span>
          <span className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--yh-muted)]/75">
            {settings.siteNameEn || "SLOWLOG"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMotto((prev) => pickTagline(lang, prev, customFooter))}
          title={lang === "zh" ? "点击随机换一句" : "Click for another line"}
          className="serif italic text-[14px] text-[var(--yh-muted)] active:opacity-60 transition-opacity"
        >
          — {motto}
        </button>
        <div className="flex flex-wrap items-center justify-center gap-x-3 mono text-[11px] text-[var(--yh-muted)]/85">
          <a href="mailto:yahajiang@gmail.com" className="hover:text-[var(--yh-text)] transition-colors min-h-[48px] flex items-center active:opacity-60">
            yahajiang@gmail.com
          </a>
          {!hasGithubInSocial && (
            <span className="inline-flex items-center gap-3">
              <span className="opacity-35">·</span>
              <a
                href="https://github.com/yahajiang/SLOWLOG-1"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center gap-1.5 active:opacity-60"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0 opacity-80">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>GitHub</span>
              </a>
            </span>
          )}
          {socialLinks.map((s) => (
            <span key={s.url} className="inline-flex items-center gap-3">
              <span className="opacity-35">·</span>
              <a
                href={/^https?:\/\//i.test(s.url) ? s.url : "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center gap-1.5 active:opacity-60"
              >
                {(/github/i.test(s.name) || /github\.com/i.test(s.url)) && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0 opacity-80">
                    <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                  </svg>
                )}
                <span>{s.name}</span>
              </a>
            </span>
          ))}
          <span className="opacity-35">·</span>
          <a
            href="/design/showcase.html"
            className="hover:text-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center active:opacity-60"
          >
            {lang === "zh" ? "设计展板" : "Showcase"}
          </a>
        </div>
        <div className="flex items-center gap-3 mono text-[10px] text-[var(--yh-muted)]/75">
          <span>© {new Date().getFullYear()} Yahajiang</span>
          <span className="opacity-35">·</span>
          <span className="tabular-nums">{APP_VERSION}</span>
          <span className="opacity-35">·</span>
          <button
            type="button"
            onClick={goDesktop}
            className="min-h-[48px] inline-flex items-center underline underline-offset-4 decoration-[var(--yh-border)] hover:text-[var(--yh-text)] active:opacity-60 transition-colors"
          >
            {lang === "zh" ? "桌面版" : "Desktop"}
          </button>
        </div>
      </div>
    </footer>
  )
}
