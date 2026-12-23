"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroCover } from "@/components/HeroCover";
import { CategoryBadge } from "@/components/CategoryBadge";
import { useLang } from "@/lib/lang-context";
import { getReadProgress } from "@/lib/read-progress";
import { formatDisplayDate, mdInSiteTz } from "@/lib/relative-time";
import { MHeader } from "./MHeader";
import { MFooter } from "./MFooter";
import { MArticleCard } from "./MArticleCard";
import { mCatLabel, catDescription } from "@/lib/adapt";

/** P2-10：日期非法时返回空串，避免把 "Invalid Date" 渲染给用户 */
function formatShortDate(v: unknown, lang: string): string {
  const d = new Date(v as any);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang === "zh" ? "zh-CN" : "en-US", { month: "short", day: "numeric" });
}

function MThoughts() {
  const { t, lang } = useLang();
  const [thoughts, setThoughts] = useState<any[]>([]);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/thoughts", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => setThoughts(Array.isArray(d) ? d : []))
      .catch((e: any) => {
        if (e?.name !== "AbortError") setThoughts([]);
      });
    return () => ctrl.abort();
  }, []);
  if (thoughts.length === 0) return null;
  const VISIBLE = 4;
  const hidden = thoughts.length - VISIBLE;
  const shown = expanded ? thoughts : thoughts.slice(0, VISIBLE);
  return (
    <section id="thoughts" className="w-full mx-auto px-5 py-10 border-t border-[var(--yh-border)]/60 scroll-mt-16">
      <div className="mb-6">
        <h2 className="serif text-[20px] font-semibold tracking-tight text-[var(--yh-text)]">
          {t.thinking}
        </h2>
        <p className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]/75 mt-1">
          MARGINALIA · {thoughts.length}
        </p>
      </div>
      <div className="divide-y divide-[var(--yh-border)]/50 border-t border-[var(--yh-border)]/50">
        {shown.map((th, i) => (
          <div key={th.id} className={`py-4 ${expanded && i >= 4 ? "animate-[fadeIn_0.28s_var(--ease-out)_both]" : ""}`}>
            <p className="text-[14.5px] text-[var(--yh-text)]/90 leading-[1.85]">
              {lang === "zh" ? th.contentZh || th.content : th.content}
            </p>
            <p className="mono text-[10px] text-[var(--yh-muted)]/75 mt-2">
              {formatShortDate(th.createdAt, lang)}
            </p>
          </div>
        ))}
      </div>
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="mt-3 mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] underline underline-offset-4 decoration-[var(--yh-border)] active:opacity-60 transition-colors min-h-[48px] inline-flex items-center"
        >
          {expanded
            ? (lang === "zh" ? "收起" : "Collapse")
            : (lang === "zh" ? `展开其余 ${hidden} 条` : `Show ${hidden} more`)}
        </button>
      )}
    </section>
  );
}

function MTimeline({ posts }: { posts: any[] }) {
  const { t, lang } = useLang();
  const recent = useMemo(() => {
    return [...posts]
      .sort(
        (a, b) =>
          new Date((b as any).publishedAt || (b as any).createdAt || (b as any).date).getTime() -
          new Date((a as any).publishedAt || (a as any).createdAt || (a as any).date).getTime()
      )
      .slice(0, 8);
  }, [posts]);
  const [reading, setReading] = useState<Record<string, number>>({});
  useEffect(() => {
    try {
      const m: Record<string, number> = {};
      for (const p of recent) {
        const v = getReadProgress(p.id);
        if (v && v >= 5 && v < 95) m[p.id] = v;
      }
      setReading(m);
    } catch {}
  }, [recent]);
  if (recent.length === 0) return null;
  const byYear = new Map<number, any[]>();
  for (const p of recent) {
    const ts = new Date((p as any).publishedAt || (p as any).createdAt || (p as any).date).getTime();
    const y = new Date(ts + 8 * 3600_000).getUTCFullYear();
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y)!.push(p);
  }
  const yearGroups = [...byYear.entries()].sort((a, b) => b[0] - a[0]);
  return (
    <section className="w-full mx-auto px-5 py-10 border-t border-[var(--yh-border)]/60">
      <div className="flex items-baseline justify-between mb-5">
        <div>
          <h2 className="serif text-[20px] font-semibold tracking-tight text-[var(--yh-text)]">{t.browseTimeline}</h2>
          <p className="text-xs text-[var(--yh-muted)] mt-1">{t.timelineDesc(posts.length)}</p>
        </div>
        <Link
          href="/m/archive"
          className="mono text-[11px] tracking-[0.14em] uppercase min-h-[48px] inline-flex items-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] active:opacity-60 transition-colors shrink-0"
        >
          {t.viewAll} →
        </Link>
      </div>
      <div className="space-y-6">
        {yearGroups.map(([yr, arr]) => (
          <div key={yr}>
            <p className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--yh-muted)]/80 mb-2">
              {yr} · {t.postsCount2(arr.length)}
            </p>
            <div className="divide-y divide-[var(--yh-border)]/50 border-t border-[var(--yh-border)]/50">
              {arr.map((p: any) => {
                const md = mdInSiteTz(p.publishedAt || p.createdAt || p.date);
                return (
                  <Link key={p.id} href={`/m/posts/${p.id}`} className="group flex items-center gap-3 text-[14px] min-h-[48px] py-2 active:opacity-60 transition-opacity">
                    <span className="mono text-[11px] tabular-nums text-[var(--yh-muted)] w-11 shrink-0">{md}</span>
                    {reading[p.id] != null && <span className="mono text-[10px] text-[var(--yh-accent)] shrink-0">{reading[p.id]}%</span>}
                    <span className="truncate text-[var(--yh-text)]">{lang === "zh" ? p.titleZh || p.title : p.title}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** 移动端首页：统一搜索顶栏 + 细线分类条 + 卷首推荐 + 纸面单列流 + 随想 + 年表 */
export function MHome({ posts, categories: dbCategories }: { posts: any[]; categories?: any[] }) {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const { t, lang } = useLang();

  const allCats: string[] = dbCategories?.length
    ? ["All", ...dbCategories.map((c: any) => c.name as string).filter((c) => c !== "All")]
    : ["All", "Design", "Build", "Lab", "Found", "Log"];

  const filtered = useMemo(() => {
    return posts.filter((post) => activeCategory === "All" || post.category === activeCategory);
  }, [posts, activeCategory]);

  const featured = useMemo(() => {
    if (activeCategory === "All") return posts.find((p) => p.featured) || posts[0] || null;
    const inCat = posts.filter((p: any) => p.category === activeCategory);
    return inCat.find((p: any) => p.featured) || inCat[0] || null;
  }, [posts, activeCategory]);
  const showHero = !!featured;

  const catBarRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = catBarRef.current;
    if (!bar) return;
    const active = bar.querySelector<HTMLElement>('[data-active="true"]');
    if (!active) return;
    const barRect = bar.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    const delta = activeRect.left - barRect.left - bar.clientWidth / 2 + activeRect.width / 2;
    bar.scrollTo({ left: bar.scrollLeft + delta, behavior: "smooth" });
  }, [activeCategory]);
  const heroTitle = featured ? (lang === "zh" ? featured.titleZh || featured.title : featured.title) : "";
  const heroExcerpt = featured ? (lang === "zh" ? featured.excerptZh || featured.excerpt : featured.excerpt) : "";
  const heroDate = featured ? formatDisplayDate(featured.date, lang) : "";

  return (
    <div data-m="1" className="min-h-screen flex flex-col bg-[var(--yh-bg)]">
      <MHeader showAdmin />
      <main id="main-content" className="flex-1">
        <div className="sticky top-14 z-30 glass-bar border-b">
          <div className="flex items-center">
            <div className="relative flex-1 min-w-0">
              <div ref={catBarRef} className="flex items-center gap-2 overflow-x-auto px-5 h-12" style={{ scrollbarWidth: "none" }}>
                {allCats.map((cat) => {
                  const dbCat = dbCategories?.find((c: any) => c.name === cat);
                  const label = dbCat ? (lang === "zh" ? dbCat.nameZh || cat : cat) : mCatLabel(cat, t);
                  return (
                    <button
                      key={cat}
                      type="button"
                      data-active={activeCategory === cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-2 py-3 mono text-[11px] tracking-[0.16em] uppercase whitespace-nowrap border-b-[1.5px] transition-colors min-h-[48px] ${
                        activeCategory === cat
                          ? "border-[var(--yh-text)] text-[var(--yh-text)] font-medium"
                          : "border-transparent text-[var(--yh-muted)]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[var(--yh-bg)] to-transparent" />
            </div>
            <Link
              href="/m/archive"
              className="shrink-0 mr-4 px-2 min-h-[48px] inline-flex items-center mono text-[11px] tracking-[0.14em] uppercase whitespace-nowrap text-[var(--yh-muted)] active:opacity-60"
            >
              {t.archiveTitle} →
            </Link>
          </div>
        </div>

        {showHero && (
          <section className="border-b border-[var(--yh-border)]/70">
            <div className="px-5 py-10">
              <Link href={`/m/posts/${featured.id}`} className="block active:opacity-85 transition-opacity">
                <div className="border border-[var(--yh-border)]/80 overflow-hidden rounded-none mb-5">
                  <HeroCover post={featured} noBorder />
                </div>
              </Link>
              <div className="flex items-center gap-2.5 mb-3">
                <CategoryBadge category={featured.category} />
                {featured.featured && (
                  <span className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]">{t.featured}</span>
                )}
              </div>
              <Link href={`/m/posts/${featured.id}`} className="block active:opacity-70 transition-opacity">
                <h1 className="serif text-[26px] font-semibold leading-[1.25] tracking-[-0.02em] text-[var(--yh-text)] mb-3 break-words">
                  {heroTitle}
                </h1>
              </Link>
              <p className="text-[14.5px] text-[var(--yh-muted)] leading-[1.8] mb-5 line-clamp-3">{heroExcerpt}</p>
              <div className="flex items-center justify-between gap-4">
                <p className="mono text-[11px] text-[var(--yh-muted)] truncate">
                  {heroDate} · {featured.readTime}
                </p>
                <Link
                  href={`/m/posts/${featured.id}`}
                  className="inline-flex items-center gap-1.5 min-h-[48px] mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-text)] active:opacity-60 shrink-0"
                >
                  <span className="border-b border-[var(--yh-text)]/40 pb-0.5">{t.readArticle}</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.6]" />
                </Link>
              </div>
            </div>
          </section>
        )}

        <section id="posts" className="w-full mx-auto px-5 py-10">
          <div className="flex items-baseline gap-2.5 mb-7">
            <h2 className="mono text-[11px] uppercase tracking-[0.2em] text-[var(--yh-muted)] font-medium">
              {activeCategory !== "All"
                ? lang === "zh"
                  ? dbCategories?.find((c: any) => c.name === activeCategory)?.nameZh || mCatLabel(activeCategory, t)
                  : mCatLabel(activeCategory, t)
                : showHero
                  ? t.latestArticles
                  : t.allArticles}
            </h2>
            <span className="mono text-[11px] tabular-nums text-[var(--yh-muted)]/60">{filtered.length}</span>
          </div>
          {(() => {
            const dbCat = activeCategory === "All" ? null : dbCategories?.find((c: any) => c.name === activeCategory);
            const desc = catDescription(dbCat, lang);
            return desc ? <p className="text-[13px] leading-[1.75] text-[var(--yh-muted)] -mt-3 mb-7">{desc}</p> : null;
          })()}

          {filtered.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-[var(--yh-border)] rounded-none">
              <p className="serif text-lg text-[var(--yh-text)] mb-1.5">{t.noArticles}</p>
              <p className="text-xs text-[var(--yh-muted)]">{t.noArticlesHint}</p>
              <button
                type="button"
                onClick={() => setActiveCategory("All")}
                className="mt-5 mono text-xs tracking-[0.14em] uppercase text-[var(--yh-muted)] underline underline-offset-4 min-h-[48px] px-4 active:opacity-60"
              >
                {t.clearFilters}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-7 category-enter" key={activeCategory}>
              {filtered.map((post) => (
                <MArticleCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </section>

        {showHero && activeCategory === "All" && <MThoughts />}
        {showHero && activeCategory === "All" && <MTimeline posts={posts} />}
      </main>
      <MFooter desktopHref="/" />
    </div>
  );
}
