"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { SiteBrand } from "@/components/SiteBrand"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useLang } from "@/lib/lang-context"
import { catLabel } from "./HomeClient"
import { getReadProgress, saveReadProgress, clearReadProgress } from "@/lib/read-progress"
import {
  DEFAULT_READER_PREFS,
  getReaderPrefs,
  readerPrefsStyle,
  recordRecentRead,
  type ReaderPrefs,
} from "@/lib/reader-store"
import { LanguageSwitcher } from "./LanguageSwitcher"
import { ThemeToggle } from "./ThemeToggle"
import { SearchButton } from "./SearchButton"
import { CategoryBadge } from "./CategoryBadge"
import { ReadingProgress } from "./ReadingProgress"
import { TableOfContents } from "./TableOfContents"
import { TocDrawer } from "./TocDrawer"
import { Footer } from "./Footer"
import { ReaderTools } from "./ReaderTools"
import { SelectionQuote } from "./SelectionQuote"
import { useRelativeTime, formatDisplayDate } from "@/lib/relative-time"
import { Lightbox } from "./Lightbox"
import type { Post } from "@/lib/types"
import { parsePageConfig, withSiteDefaults } from "@/lib/page-config"
import { useSiteSettings } from "@/lib/settings-context"
import { ArrowLeft, Check, ExternalLink, Link2, Minimize2 } from "lucide-react"

const PostRenderer = dynamic(() => import("./editor/PostRenderer").then((m) => m.PostRenderer), {
  loading: () => <div className="animate-pulse h-96 bg-[var(--dash-card)]/30 rounded-none" />,
  ssr: false,
})

const REPO_MAP: Record<string, string> = {
  "soulsync-emotion-engine-architecture": "https://github.com/yahajiang/astrbot_plugin_soulsync",
  "tauri-react-print-assistant": "https://github.com/yahajiang/print-assistant",
  "soulsync-bistro-emotion-food": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync-bistro",
  "soulsync-mirror-self-exploration": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync_mirror",
  "soulsync-shield-prompt-injection": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync-shield",
  "soulsync-menu-image-generator": "https://github.com/yahajiang/astrbot_plugin_soulsync/tree/soulsync-menu",
}

export function PostClient({
  post: rawPost,
  rawPost: prismaRaw,
  relatedPosts = [],
  tocDrawer = false,
}: {
  post: Post
  rawPost?: any
  relatedPosts?: Post[]
  tocDrawer?: boolean
}) {
  const { t, lang } = useLang()
  const zh = lang === "zh"
  const pathname = usePathname()
  const treePrefix = pathname.startsWith("/t") ? "/t" : ""
  const relative = useRelativeTime(rawPost.createdAt || rawPost.date, lang)
  const post = zh
    ? {
        ...rawPost,
        title: rawPost.titleZh || rawPost.title,
        excerpt: rawPost.excerptZh || rawPost.excerpt,
        html: rawPost.htmlZh || rawPost.html,
        headings: rawPost.headingsZh || rawPost.headings,
      }
    : rawPost
  const content = (prismaRaw as any)?.content || (rawPost as any).content
  const siteSettings = useSiteSettings()
  const pageConfig = withSiteDefaults(
    parsePageConfig((prismaRaw as any)?.pageConfig),
    parsePageConfig(siteSettings.defaultPageConfig)
  )
  const [globalDark, setGlobalDark] = useState(false)
  useEffect(() => {
    const sync = () => setGlobalDark(document.documentElement.classList.contains("dark"))
    sync()
    const mo = new MutationObserver(sync)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [])
  // 尊重全站暗色开关；仅作者显式设置暗色主题时强制暗色，不再用默认 light 覆盖全站夜间模式
  const isDark = pageConfig?.theme === "dark" || globalDark
  const isFullscreen = pageConfig?.layout === "fullscreen"
  const showTOC = !isFullscreen && pageConfig?.showTOC !== false
  const readMinutes = parseInt(post.readTime) || 5

  const postId = rawPost.id || post.id
  const [resumePct, setResumePct] = useState<number | null>(null)
  const [portalReady, setPortalReady] = useState(false)
  const [linkCopied, setLinkCopied] = useState(false)
  const [titlePast, setTitlePast] = useState(false)
  const [scrollPct, setScrollPct] = useState(0)
  const [focusMode, setFocusMode] = useState(false)
  const [readerPrefs, setReaderPrefs] = useState<ReaderPrefs>(DEFAULT_READER_PREFS)
  const titleRef = useRef<HTMLHeadingElement | null>(null)
  const articleRef = useRef<HTMLElement | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setPortalReady(true)
    setReaderPrefs(getReaderPrefs())
  }, [])

  useEffect(
    () => () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
    },
    []
  )

  // 记录最近阅读，供 ⌘K 随时一键续读
  useEffect(() => {
    recordRecentRead({
      id: postId,
      title: rawPost.title,
      titleZh: rawPost.titleZh,
      category: rawPost.category,
      readTime: rawPost.readTime,
    })
  }, [postId, rawPost.title, rawPost.titleZh, rawPost.category, rawPost.readTime])

  // 监测正文主标题是否滚出视口：滚过即无缝滑入顶部磨砂栏（一镜到底镜头承接）
  useEffect(() => {
    const el = titleRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const io = new IntersectionObserver(
      ([entry]) => {
        setTitlePast(!entry.isIntersecting)
      },
      { rootMargin: "-56px 0px 0px 0px", threshold: 0 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [postId])

  // 专注阅读模式快捷键监听（F 切换，Esc 退出）
  useEffect(() => {
    const onToggle = () => setFocusMode((v) => !v)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && focusMode) setFocusMode(false)
    }
    window.addEventListener("sl-toggle-focus", onToggle)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("sl-toggle-focus", onToggle)
      window.removeEventListener("keydown", onKey)
    }
  }, [focusMode])

  const copyPostLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setLinkCopied(true)
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = window.setTimeout(() => setLinkCopied(false), 1800)
    } catch {}
  }

  // 浏览计数：每会话每篇一次
  useEffect(() => {
    try {
      const key = `sl-viewed:${post.id}`
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, "1")
      fetch(`/api/posts/${post.id}/view`, { method: "POST", keepalive: true }).catch(() => {})
    } catch {}
  }, [post.id])

  useEffect(() => {
    const saved = getReadProgress(postId)
    if (saved && saved > 10 && saved < 92) setResumePct(saved)
  }, [postId])

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    let raf = 0
    function onScroll() {
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0
          const doc = document.documentElement
          const total = doc.scrollHeight - window.innerHeight
          if (total > 0) {
            setScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100))))
          }
        })
      }
      if (timer) return
      timer = setTimeout(() => {
        timer = null
        const doc = document.documentElement
        const total = doc.scrollHeight - window.innerHeight
        if (total <= 0) return
        const pct = Math.min(100, Math.round((window.scrollY / total) * 100))
        if (pct >= 98) clearReadProgress(postId)
        else if (pct > 3) saveReadProgress(postId, pct)
      }, 400)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (timer) clearTimeout(timer)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [postId])

  const jumpToResume = () => {
    const doc = document.documentElement
    const total = doc.scrollHeight - window.innerHeight
    if (resumePct != null && total > 0) window.scrollTo({ top: (total * resumePct) / 100, behavior: "smooth" })
    setResumePct(null)
  }

  const scrollToTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
  }

  const repoUrl = (prismaRaw as any)?.repoUrl || (rawPost as any)?.repoUrl || REPO_MAP[(rawPost as any)?.slug || ""] || REPO_MAP[rawPost.id]

  return (
    <div
      data-focus-reading={focusMode ? "1" : undefined}
      className={`min-h-screen flex flex-col bg-[var(--yh-bg)] text-[var(--yh-text)] ${
        pageConfig?.theme === "dark" ? "dark" : ""
      }`}
      style={{
        ...(pageConfig?.backgroundColor && pageConfig.backgroundColor !== "#FFFFFF" && !isDark
          ? { backgroundColor: pageConfig.backgroundColor }
          : {}),
        ...(pageConfig?.primaryColor ? { ["--yh-accent" as any]: pageConfig.primaryColor } : {}),
      } as any}
    >
      <Lightbox />
      <ReadingProgress totalMinutes={readMinutes} />
      <SelectionQuote
        containerRef={articleRef}
        title={post.title}
        siteName={siteSettings.siteName || (zh ? "慢日志" : "SlowLog")}
      />

      {/* 专注阅读退出小胶囊（仅在专注模式下安静浮于右上角） */}
      {portalReady && focusMode && createPortal(
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed bottom-6 left-6 z-40 glass-surface border px-3.5 min-h-[40px] inline-flex items-center gap-2 mono text-[10px] tracking-[0.14em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors animate-[ffIn_0.2s_var(--ease-out)]"
        >
          <Minimize2 className="w-3.5 h-3.5 stroke-[1.6]" />
          <span>{zh ? "退出专注 · Esc" : "Exit Focus · Esc"}</span>
        </button>,
        document.body
      )}

      {/* 继续阅读提示条 */}
      {portalReady && resumePct !== null && createPortal(
        <div
          id="sl-resume-bar"
          role="region"
          aria-label={t.resumeHint}
          title={t.resumeHint}
          className="fixed left-1/2 -translate-x-1/2 z-40"
          style={{ bottom: 24 }}
        >
          <div className="flex items-center gap-3 glass-surface border pl-4 pr-1 rounded-none animate-[fadeIn_0.25s_var(--ease-out)_both]">
            <span className="mono text-[11px] text-[var(--yh-muted)] whitespace-nowrap">
              {zh ? `上次读到 ${resumePct}%` : `Left off at ${resumePct}%`}
            </span>
            <button
              type="button"
              onClick={jumpToResume}
              className="mono text-[11px] tracking-[0.14em] uppercase inline-flex items-center min-h-[48px] px-3 text-[var(--yh-accent)] hover:text-[var(--yh-text)] transition-colors rounded-none whitespace-nowrap font-medium"
            >
              {zh ? "继续阅读" : "Resume"}
            </button>
            <button
              type="button"
              onClick={() => setResumePct(null)}
              className="mono text-[11px] min-h-[48px] min-w-[48px] inline-flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
              aria-label={zh ? "关闭" : "Dismiss"}
            >
              ✕
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* 一镜到底书页顶栏：滚过主标题后，中轴无缝浮现文章标题与阅读进度 */}
      <div className="sticky top-0 z-40 h-[56px] glass-bar border-b focus-dim">
        <div className="w-full max-w-[min(92%,1180px)] 2xl:max-w-[min(70%,1600px)] mx-auto px-6 h-full flex items-center justify-between gap-4">
          <SiteBrand className="inline-flex items-center gap-2.5 min-h-[48px] hover:opacity-65 transition-opacity shrink-0" />

          {/* 滚过扉页标题后无缝滑入的文章标题与百分比 */}
          <button
            type="button"
            onClick={scrollToTop}
            aria-hidden={!titlePast}
            tabIndex={titlePast ? 0 : -1}
            title={zh ? "点击平滑回到文首" : "Scroll to top"}
            className={`hidden md:flex items-center gap-2.5 min-w-0 max-w-[44%] transition-[opacity,transform] duration-[280ms] ease-[var(--ease-out)] ${
              titlePast ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1 pointer-events-none"
            }`}
          >
            <span className="serif text-[14px] font-medium text-[var(--yh-text)] truncate">
              {post.title}
            </span>
            <span className="mono text-[10px] tabular-nums text-[var(--yh-muted)] shrink-0">
              {scrollPct}%
            </span>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <ReaderTools
              post={{
                id: postId,
                title: rawPost.title,
                titleZh: rawPost.titleZh,
                category: rawPost.category,
                readTime: rawPost.readTime,
              }}
              prefs={readerPrefs}
              onPrefsChange={setReaderPrefs}
              focusMode={focusMode}
              onToggleFocus={() => setFocusMode((v) => !v)}
            />
            <button
              type="button"
              onClick={copyPostLink}
              className="h-12 px-2.5 inline-flex items-center justify-center gap-1.5 text-[var(--yh-muted)] hover:text-[var(--yh-text)] active:opacity-60 transition-colors rounded-none"
              aria-label={linkCopied ? (zh ? "已复制链接" : "Link copied") : zh ? "复制文章链接" : "Copy article link"}
              title={linkCopied ? (zh ? "已复制链接" : "Link copied") : zh ? "复制文章链接" : "Copy link"}
            >
              {linkCopied ? (
                <Check className="w-[15px] h-[15px] text-[var(--yh-accent)] stroke-[1.8]" />
              ) : (
                <Link2 className="w-[15px] h-[15px] stroke-[1.6]" />
              )}
            </button>
            <SearchButton />
            <ThemeToggle />
            <LanguageSwitcher ghost />
            <span aria-hidden className="w-px h-4 bg-[var(--yh-border)]/80 mx-1" />
            <Link
              href={treePrefix || "/"}
              className="mono inline-flex items-center gap-1.5 min-h-[48px] px-2 text-[11px] tracking-[0.14em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors whitespace-nowrap"
              aria-label={t.backToPosts}
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[1.6] sm:hidden" />
              <span className="hidden sm:inline">{t.backToPosts}</span>
            </Link>
          </div>
        </div>
      </div>

      <main id="main-content" className="flex-1">
        {/* 文章扉页 */}
        <section
          className={`${isFullscreen ? "pt-14 pb-10 border-b border-[var(--yh-border)]/60" : "pt-12 pb-8 md:pt-16 md:pb-10"}`}
        >
          <div className="w-full max-w-[min(92%,1180px)] 2xl:max-w-[min(70%,1600px)] mx-auto px-6">
            <div className={`${isFullscreen ? "max-w-3xl mx-auto" : "max-w-3xl"}`}>
              <div className="flex items-center gap-x-2.5 gap-y-1 mb-5 flex-wrap mono text-[11px] text-[var(--yh-muted)]">
                <CategoryBadge category={post.category} />
                <span className="opacity-35">·</span>
                <span>{post.author}</span>
                <span className="opacity-35">·</span>
                <span>{relative}</span>
                <span className="opacity-35">·</span>
                <span>{post.readTime}</span>
                {repoUrl && (
                  <>
                    <span className="opacity-35">·</span>
                    <a
                      href={repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[var(--yh-accent)] transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {t.viewRepo || "Repository"}
                    </a>
                  </>
                )}
                <span className="hidden sm:inline-flex items-center gap-1.5" data-reading-meta>
                  <span className="opacity-35">·</span>
                  <span data-remaining suppressHydrationWarning />
                </span>
              </div>

              <h1
                ref={titleRef}
                className={`serif text-[32px] md:text-[40px] font-semibold leading-[1.2] tracking-[-0.02em] mb-6 text-balance ${
                  pageConfig?.fontFamily === "serif" ? "font-serif" : ""
                }`}
                style={{ color: isDark ? "var(--yh-text)" : pageConfig?.primaryColor || undefined }}
              >
                {post.title}
              </h1>

              {post.excerpt && (
                <div
                  className="border-l-[2px] pl-5 py-0.5 mt-2"
                  style={{
                    borderColor: isDark
                      ? "rgba(255,255,255,0.16)"
                      : "color-mix(in oklab, var(--yh-accent) 28%, transparent)",
                  }}
                >
                  <p className="text-[16px] leading-[1.85] text-[var(--yh-muted)] italic">{post.excerpt}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 正文 + 无框目录侧栏 */}
        <section className={`pb-20 ${isDark ? "bg-[var(--yh-bg)]" : ""}`}>
          <div className="w-full max-w-[min(92%,1180px)] 2xl:max-w-[min(70%,1600px)] mx-auto px-6">
            <div
              className={`${
                isFullscreen ? "flex gap-10 max-w-6xl mx-auto" : "grid lg:grid-cols-[1fr_240px] gap-12 xl:gap-16"
              }`}
            >
              <article
                ref={articleRef}
                data-reader-font={readerPrefs.fontFamily}
                style={readerPrefsStyle(readerPrefs)}
                className={`reader-prose min-w-0 ${
                  isFullscreen
                    ? "max-w-3xl mx-auto flex-1"
                    : pageConfig?.maxWidth === "narrow"
                    ? "max-w-2xl"
                    : pageConfig?.maxWidth === "wide"
                    ? "max-w-4xl"
                    : "max-w-3xl"
                } ${isFullscreen ? "pt-8" : ""}`}
              >
                {content ? (
                  <PostRenderer content={content} pageConfig={pageConfig} isDark={isDark || pageConfig?.theme === "dark"} />
                ) : (
                  <p className="text-[15px] text-[var(--yh-muted)] py-8">{t.contentMissing}</p>
                )}

                {/* 书尾标签与分享 */}
                <div className="flex flex-wrap items-center justify-between gap-4 mt-14 pt-6 border-t border-[var(--yh-border)]/70">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {post.tags?.map((tag) => (
                      <Link
                        key={tag}
                        href={`/tag/${encodeURIComponent(tag)}`}
                        className="mono text-[12px] inline-flex items-center min-h-[48px] text-[var(--yh-muted)] hover:text-[var(--yh-accent)] transition-colors"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={copyPostLink}
                    className="mono text-[11px] tracking-[0.14em] uppercase inline-flex items-center gap-1.5 min-h-[48px] text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors shrink-0"
                  >
                    {linkCopied ? (
                      <Check className="w-3.5 h-3.5 text-[var(--yh-accent)]" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5 stroke-[1.6]" />
                    )}
                    <span>{linkCopied ? (zh ? "已复制链接" : "Link copied") : zh ? "复制链接" : "Copy link"}</span>
                  </button>
                </div>

                {/* 书尾版权注脚 */}
                <p className="mt-4 pt-5 border-t border-[var(--yh-border)]/50 text-[12.5px] leading-[1.8] text-[var(--yh-muted)]/85">
                  {zh ? t.copyright(post.author, new Date().getFullYear()) : t.copyrightEn(post.author, new Date().getFullYear())}
                </p>
              </article>

              {showTOC && (
                <div className="focus-dim">
                  <TableOfContents headings={post.headings} readMinutes={readMinutes} />
                </div>
              )}
            </div>

            {tocDrawer && showTOC && (
              <div className="lg:hidden focus-dim">
                <TocDrawer headings={post.headings || []} hideOnLg />
              </div>
            )}
          </div>
        </section>

        {/* 继续阅读 */}
        {relatedPosts.length > 0 && (
          <section className="w-full max-w-[min(92%,1180px)] 2xl:max-w-[min(70%,1600px)] mx-auto px-6 pb-20 focus-dim">
            <div className="border-t border-[var(--yh-border)]/70 pt-10">
              <h2 className="serif text-[20px] font-semibold tracking-tight text-[var(--yh-text)] mb-7">
                {zh ? "继续阅读" : "Keep Reading"}
              </h2>
              <div className="grid sm:grid-cols-3 gap-8 stagger">
                {relatedPosts.map((rp) => (
                  <Link
                    key={rp.id}
                    href={`${treePrefix}/posts/${rp.id}`}
                    className="group block pt-4 border-t border-[var(--yh-border)]/60 hover:border-[var(--yh-text)]/50 transition-colors duration-[var(--duration-normal)]"
                  >
                    <div className="flex items-center gap-2 mono text-[10px] tracking-[0.14em] uppercase text-[var(--yh-muted)] mb-2">
                      <span>{zh ? (rp as any).categoryNameZh || catLabel(rp.category, t) : catLabel(rp.category, t)}</span>
                      <span className="opacity-40">·</span>
                      <span className="tabular-nums normal-case tracking-normal">{formatDisplayDate(rp.date, lang)}</span>
                    </div>
                    <p className="serif text-[16px] font-semibold leading-[1.45] text-[var(--yh-text)] group-hover:text-[var(--yh-accent)] transition-colors line-clamp-2">
                      {zh ? rp.titleZh || rp.title : rp.title}
                    </p>
                    <p className="text-[12.5px] text-[var(--yh-muted)] leading-[1.7] line-clamp-2 mt-2">
                      {zh ? rp.excerptZh || rp.excerpt : rp.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <div className="focus-dim">
        <Footer backToTopBottom={tocDrawer ? 80 : 24} />
      </div>
    </div>
  )
}
