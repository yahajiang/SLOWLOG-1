"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { useSiteSettings } from "@/lib/settings-context";
import { pickTagline } from "@/lib/taglines";

const DEFAULT_GITHUB_URL = "https://github.com/yahajiang/slowlog";

function GitHubMark() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0 opacity-80">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function Footer() {
  const { t, lang } = useLang();
  const [showTop, setShowTop] = useState(false);
  const [tagline, setTagline] = useState(t.footerTagline);
  const settings = useSiteSettings();
  const siteName = settings.siteName || "慢日志";
  const siteNameEn = settings.siteNameEn || "SLOWLOG";
  const motto = (lang === "zh" ? settings.footerText : settings.footerTextEn) || tagline;
  const socialLinks = settings.socialLinks;
  const hasGithubInSocial = socialLinks.some(
    (s) => /github/i.test(s.name) || /github\.com/i.test(s.url)
  );

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const next = window.scrollY > 400;
        setShowTop((prev) => (prev === next ? prev : next));
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    setTagline(pickTagline(lang));
  }, [lang]);

  return (
    <footer className="mt-auto w-full border-t border-[var(--yh-border)]/70">
      <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 py-8 flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-[13px]">
          <span className="font-medium text-[var(--yh-text)]">{siteName}</span>
          <span className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--yh-muted)]/75">{siteNameEn}</span>
          <span aria-hidden className="text-[var(--yh-border)] hidden sm:inline">—</span>
          <span className="hidden sm:inline serif italic text-[14px] text-[var(--yh-muted)]">{motto}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 mono text-[11px] text-[var(--yh-muted)]/85">
          <span>© {new Date().getFullYear()} Yahajiang</span>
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
        </div>
      </div>

      {showTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 w-12 h-12 rounded-none glass-surface text-[var(--yh-muted)] hover:text-[var(--yh-text)] border hover:border-[var(--yh-muted)] flex items-center justify-center transition-colors duration-[var(--duration-normal)] z-40 animate-[fadeIn_0.3s_var(--ease-out)]"
          aria-label="Back to top"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 12V4M4 7l4-4 4 4" />
          </svg>
        </button>
      )}
    </footer>
  );
}
