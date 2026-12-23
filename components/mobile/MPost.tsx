"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, ExternalLink, Link2, Search } from "lucide-react";
import { useLang } from "@/lib/lang-context";
import { getReadProgress, saveReadProgress, clearReadProgress } from "@/lib/read-progress";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CategoryBadge } from "@/components/CategoryBadge";
import { ReadingProgress } from "@/components/ReadingProgress";
import { TocDrawer } from "@/components/TocDrawer";
import { Lightbox } from "@/components/Lightbox";
import { MFooter } from "./MFooter";
import { parsePageConfig, withSiteDefaults } from "@/lib/page-config";
import { useSiteSettings } from "@/lib/settings-context";
import { PostRenderer } from "@/components/editor/PostRenderer";
import { formatDisplayDate } from "@/lib/relative-time";

const REPO_MAP: Record<string, string> = {
  "soulsync-emotion-engine-architecture": "https://github.com/yahajiang/astrbot_plugin_soulsync",
  "tauri-react-print-assistant": "https://github.com/yahajiang/print-assistant",
  "soulsync-bistro-emotion-food": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync-bistro",
  "soulsync-mirror-self-exploration": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync_mirror",
  "soulsync-shield-prompt-injection": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync-shield",
  "soulsync-menu-image-generator": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync-menu",
};

/** 移动端阅读页：极简幽灵顶栏 + 书扉标题 + 全宽正文 + 细线上下篇 + 抽屉目录 */
export function MPost({
  post: rawPost,
  rawPost: prismaRaw,
  prev,
  next,
}: {
  post: any;
  rawPost?: any;
  prev?: { id: string; title: string; titleZh?: string } | null;
  next?: { id: string; title: string; titleZh?: string } | null;
}) {
  const { t, lang } = useLang();
  const post =
    lang === "zh"
      ? {
          ...rawPost,
          title: rawPost.titleZh || rawPost.title,
          excerpt: rawPost.excerptZh || rawPost.excerpt,
          html: rawPost.htmlZh || rawPost.html,
          headings: rawPost.headingsZh || rawPost.headings,
        }
      : rawPost;
  const content = (prismaRaw as any)?.content || (rawPost as any).content;
  const siteSettings = useSiteSettings();
  const pageConfig = withSiteDefaults(
    parsePageConfig((prismaRaw as any)?.pageConfig),
    parsePageConfig(siteSettings.defaultPageConfig)
  );
  const [sysDark, setSysDark] = useState(false);
  const postId = rawPost.id || post.id;
  const [resumePct, setResumePct] = useState<number | null>(null);
  const [portalReady, setPortalReady] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  useEffect(() => setPortalReady(true), []);
  useEffect(
    () => () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    },
    []
  );

  // 移动端续读进度记忆与保存（与桌面端同源）
  useEffect(() => {
    const saved = getReadProgress(postId);
    if (saved && saved > 10 && saved < 92) setResumePct(saved);
  }, [postId]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    function onScroll() {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        const doc = document.documentElement;
        const total = doc.scrollHeight - window.innerHeight;
        if (total <= 0) return;
        const pct = Math.min(100, Math.round((window.scrollY / total) * 100));
        if (pct >= 98) clearReadProgress(postId);
        else if (pct > 3) saveReadProgress(postId, pct);
      }, 400);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer) clearTimeout(timer);
    };
  }, [postId]);

  const jumpToResume = () => {
    const doc = document.documentElement;
    const total = doc.scrollHeight - window.innerHeight;
    if (resumePct != null && total > 0) window.scrollTo({ top: (total * resumePct) / 100, behavior: "smooth" });
    setResumePct(null);
  };

  const shareOrCopy = async () => {
    const url = window.location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: post.title, url });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setLinkCopied(false), 1800);
    } catch {}
  };

  useEffect(() => {
    try {
      const key = `sl-viewed:${post.id}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      fetch(`/api/posts/${post.id}/view`, { method: "POST", keepalive: true }).catch(() => {});
    } catch {}
  }, [post.id]);
  useEffect(() => {
    if (pageConfig?.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSysDark(mq.matches);
    const fn = (e: MediaQueryListEvent) => setSysDark(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, [pageConfig?.theme]);
  const isDark = pageConfig?.theme === "dark" || (pageConfig?.theme === "system" && sysDark);
  const repoUrl =
    (prismaRaw as any)?.repoUrl || (rawPost as any)?.repoUrl || REPO_MAP[rawPost.id];

  return (
    <div data-m="1" className="min-h-screen flex flex-col bg-[var(--yh-bg)]">
      <Lightbox />
      <ReadingProgress />
      {portalReady && resumePct !== null && createPortal(
        <div
          id="sl-resume-bar"
          role="region"
          aria-label={t.resumeHint}
          className="fixed left-4 right-4 z-40 flex justify-center pointer-events-none"
          style={{ bottom: "calc(1.25rem + env(safe-area-inset-bottom))" }}
        >
          <div className="pointer-events-auto flex items-center gap-2 glass-surface border pl-4 pr-1 rounded-none animate-[fadeIn_0.25s_var(--ease-out)_both]">
            <span className="mono text-[11px] text-[var(--yh-muted)] whitespace-nowrap">
              {lang === "zh" ? `上次读到 ${resumePct}%` : `Left off at ${resumePct}%`}
            </span>
            <button
              type="button"
              onClick={jumpToResume}
              className="mono text-[11px] tracking-[0.14em] uppercase inline-flex items-center min-h-[48px] px-3 text-[var(--yh-accent)] active:opacity-60 font-medium whitespace-nowrap"
            >
              {lang === "zh" ? "继续" : "Resume"}
            </button>
            <button
              type="button"
              onClick={() => setResumePct(null)}
              className="mono text-[11px] min-h-[48px] min-w-[48px] inline-flex items-center justify-center text-[var(--yh-muted)] active:opacity-60"
              aria-label={lang === "zh" ? "关闭" : "Dismiss"}
            >
              ✕
            </button>
          </div>
        </div>,
        document.body
      )}
      <div className="sticky top-0 z-40 h-14 glass-bar border-b">
        <div className="w-full mx-auto px-4 h-full flex items-center justify-between gap-1">
          <Link
            href="/m"
            className="w-12 h-12 flex items-center justify-center text-[var(--yh-text)] -ml-2 rounded-none active:opacity-60 transition-opacity"
            aria-label={t.backToHome}
          >
            <ChevronLeft className="w-5 h-5 stroke-[1.6]" />
          </Link>
          <span className="flex items-center gap-1.5 min-w-0">
            <span className="w-6 h-6 rounded-full bg-[var(--yh-text)] text-[var(--yh-bg)] flex items-center justify-center serif italic text-[11px] shrink-0">S</span>
            <span className="font-semibold text-[14px] tracking-tight truncate">{siteSettings.siteName || "慢日志"}</span>
          </span>
          <div className="flex items-center shrink-0 -mr-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("sl-open-search"))}
              className="w-12 h-12 flex items-center justify-center text-[var(--yh-muted)] active:opacity-60 transition-opacity"
              aria-label={t.searchGlobalAria}
            >
              <Search className="w-[17px] h-[17px] stroke-[1.6]" />
            </button>
            <ThemeToggle size="sm" />
            <LanguageSwitcher size="sm" ghost />
          </div>
        </div>
      </div>

      <main id="main-content" className="flex-1 flex flex-col">
        <section className="pt-8 pb-6">
          <div className="w-full mx-auto px-5">
            <div className="flex items-center gap-x-2 gap-y-1 mb-4 flex-wrap mono text-[11px] text-[var(--yh-muted)]">
              <CategoryBadge category={post.category} />
              <span className="opacity-35">·</span>
              <span>{formatDisplayDate(post.date, lang)}</span>
              <span className="opacity-35">·</span>
              <span>{post.readTime}</span>
              {repoUrl && (
                <>
                  <span className="opacity-35">·</span>
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 active:opacity-60"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {t.viewRepo || "Repository"}
                  </a>
                </>
              )}
            </div>

            <h1
              className="serif text-[28px] font-semibold leading-[1.24] tracking-[-0.02em] mb-5 break-words"
              style={{ color: isDark ? "var(--yh-text)" : pageConfig?.primaryColor || undefined }}
            >
              {post.title}
            </h1>
            {post.excerpt && (
              <div
                className="border-l-[2px] pl-4 py-0.5 mt-2"
                style={{
                  borderColor: isDark
                    ? "rgba(255,255,255,0.16)"
                    : "color-mix(in oklab, var(--yh-accent) 28%, transparent)",
                }}
              >
                <p className="text-[15px] leading-[1.8] text-[var(--yh-muted)] italic">{post.excerpt}</p>
              </div>
            )}
          </div>
        </section>

        <section className="pb-12">
          <div className="w-full mx-auto px-5">
            <article className="min-w-0">
              {content ? (
                <PostRenderer content={content} pageConfig={pageConfig} />
              ) : (
                <p className="text-[15px] text-[var(--yh-muted)] py-6 text-center">{t.contentMissing}</p>
              )}
              <div className="flex items-center justify-between gap-3 flex-wrap mt-10 pt-5 border-t border-[var(--yh-border)]/70">
                <div className="flex gap-x-3 gap-y-1 flex-wrap">
                  {post.tags?.map((tag: string) => (
                    <span key={tag} className="mono text-[11px] text-[var(--yh-muted)]">#{tag}</span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={shareOrCopy}
                  className="mono text-[11px] tracking-[0.14em] uppercase inline-flex items-center gap-1.5 min-h-[48px] text-[var(--yh-muted)] active:opacity-60 transition-opacity shrink-0"
                >
                  {linkCopied ? <Check className="w-3.5 h-3.5 text-[var(--yh-accent)]" /> : <Link2 className="w-3.5 h-3.5 stroke-[1.6]" />}
                  <span>{linkCopied ? (lang === "zh" ? "已复制链接" : "Copied") : (lang === "zh" ? "分享文章" : "Share")}</span>
                </button>
              </div>
              <p className="mt-5 pt-5 border-t border-[var(--yh-border)]/50 text-[12.5px] leading-[1.8] text-[var(--yh-muted)]/85">
                {lang === "zh"
                  ? t.copyright(post.author, new Date().getFullYear())
                  : t.copyrightEn(post.author, new Date().getFullYear())}
              </p>
            </article>
            <TocDrawer headings={post.headings || []} />
          </div>
        </section>

        {(prev || next) && (
          <nav aria-label={lang === "zh" ? "上下篇" : "More posts"} className="px-5 pb-12">
            <div className="border-t border-[var(--yh-border)]/70 divide-y divide-[var(--yh-border)]/60">
              {prev && (
                <Link
                  href={`/m/posts/${prev.id}`}
                  rel="prev"
                  className="group flex items-center gap-3 py-4 min-h-[60px] active:opacity-60 transition-opacity"
                >
                  <ChevronLeft className="w-4 h-4 text-[var(--yh-muted)] shrink-0" />
                  <div className="min-w-0">
                    <p className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--yh-muted)] mb-0.5">{t.previous}</p>
                    <p className="serif text-[15px] text-[var(--yh-text)] leading-snug truncate">{lang === "zh" ? prev.titleZh || prev.title : prev.title}</p>
                  </div>
                </Link>
              )}
              {next && (
                <Link
                  href={`/m/posts/${next.id}`}
                  rel="next"
                  className="group flex items-center gap-3 justify-end text-right py-4 min-h-[60px] active:opacity-60 transition-opacity"
                >
                  <div className="min-w-0">
                    <p className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--yh-muted)] mb-0.5">{t.next}</p>
                    <p className="serif text-[15px] text-[var(--yh-text)] leading-snug truncate">{lang === "zh" ? next.titleZh || next.title : next.title}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--yh-muted)] shrink-0" />
                </Link>
              )}
            </div>
          </nav>
        )}
      </main>
      <MFooter desktopHref={`/posts/${post.id}`} />
    </div>
  );
}
