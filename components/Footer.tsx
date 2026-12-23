"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useLang } from "@/lib/lang-context"
import { useSiteSettings } from "@/lib/settings-context"
import { pickTagline } from "@/lib/taglines"
import { APP_VERSION } from "@/lib/version"
import { BackToTop } from "@/components/BackToTop"

const DEFAULT_GITHUB_URL = "https://github.com/yahajiang/SLOWLOG-1"

function GitHubMark() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0 opacity-80">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

export function Footer({ backToTopBottom = 24 }: { backToTopBottom?: number } = {}) {
  const { t, lang } = useLang()
  const pathname = usePathname()
  const settings = useSiteSettings()
  const siteName = settings.siteName || "慢日志"
  const siteNameEn = settings.siteNameEn || "SLOWLOG"
  const customFooter = lang === "zh" ? settings.footerText : settings.footerTextEn
  const [motto, setMotto] = useState(t.footerTagline)
  const socialLinks = settings.socialLinks
  const hasGithubInSocial = socialLinks.some(
    (s) => /github/i.test(s.name) || /github\.com/i.test(s.url)
  )

  useEffect(() => {
    setMotto((prev) => pickTagline(lang, prev, customFooter))
  }, [lang, pathname, customFooter])

  const shuffleMotto = () => {
    setMotto((prev) => pickTagline(lang, prev, customFooter))
  }

  return (
    <footer className="mt-auto w-full border-t border-[var(--yh-border)]/70">
      <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 py-8 flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-[13px]">
          <span className="font-medium text-[var(--yh-text)]">{siteName}</span>
          <span className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--yh-muted)]/75">{siteNameEn}</span>
          <span aria-hidden className="text-[var(--yh-border)] hidden sm:inline">—</span>
          <button
            type="button"
            onClick={shuffleMotto}
            title={lang === "zh" ? "点击随机换一句" : "Click for another line"}
            className="hidden sm:inline serif italic text-[14px] text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors cursor-pointer text-left"
          >
            {motto}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 mono text-[11px] text-[var(--yh-muted)]/85">
          <span>© {new Date().getFullYear()} Yahajiang</span>
          <span className="opacity-35">·</span>
          <span className="tabular-nums text-[var(--yh-muted)]/75" title={lang === "zh" ? "当前版本" : "Version"}>
            {APP_VERSION}
          </span>
          <span className="opacity-35">·</span>
          <a href="mailto:yahajiang@gmail.com" className="inline-flex items-center min-h-[48px] hover:text-[var(--yh-text)] transition-colors">
            yahajiang@gmail.com
          </a>
          {!hasGithubInSocial && (
            <span className="inline-flex items-center gap-3">
              <span className="opacity-35">·</span>
              <a
                href={DEFAULT_GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 min-h-[48px] hover:text-[var(--yh-text)] transition-colors"
                aria-label="GitHub"
              >
                <GitHubMark />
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
                className="inline-flex items-center gap-1.5 min-h-[48px] hover:text-[var(--yh-text)] transition-colors"
              >
                {/github/i.test(s.name) || /github\.com/i.test(s.url) ? <GitHubMark /> : null}
                <span>{s.name}</span>
              </a>
            </span>
          ))}
          <span className="inline-flex items-center gap-3">
            <span className="opacity-35">·</span>
            <a
              href="/design/showcase.html"
              className="inline-flex items-center min-h-[48px] hover:text-[var(--yh-text)] transition-colors"
            >
              {lang === "zh" ? "设计展板" : "Showcase"}
            </a>
          </span>
          <span className="hidden sm:inline-flex items-center gap-3">
            <span className="opacity-35">·</span>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("sl-open-shortcuts"))}
              className="inline-flex items-center gap-1 min-h-[48px] hover:text-[var(--yh-text)] transition-colors"
              title={lang === "zh" ? "查看键盘快捷键 (?)" : "Keyboard shortcuts (?)"}
            >
              <span>?</span>
              <span>{lang === "zh" ? "快捷键" : "Keys"}</span>
            </button>
          </span>
        </div>
      </div>

      <BackToTop bottomOffset={backToTopBottom} />
    </footer>
  )
}
