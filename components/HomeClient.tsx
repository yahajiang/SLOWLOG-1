"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { CATEGORIES, CAT_ABBR } from "@/lib/categories";
import { catDescription } from "@/lib/adapt";
import { HOME_GROUP_LIMIT } from "@/lib/list-constants";
import type { Post } from "@/lib/types";
import { formatDisplayDate, mdInSiteTz } from "@/lib/relative-time";
import { useLang } from "@/lib/lang-context";
import { getReadProgress } from "@/lib/read-progress";
import { Header } from "@/components/Header";
import { ArticleCard } from "@/components/ArticleCard";
import { HeroCover } from "@/components/HeroCover";
import { CategoryBadge } from "@/components/CategoryBadge";
import { Thinking } from "@/components/Thinking";
import { Footer } from "@/components/Footer";

export function catLabel(cat: string, t: ReturnType<typeof useLang>["t"]): string {
  if (cat === "All") return t.catAll;
  if (cat === "Design") return t.catDesign;
  if (cat === "Build") return t.catBuild;
  if (cat === "Lab") return t.catLab;
  if (cat === "Found") return t.catFound;
  if (cat === "Log") return t.catLog;
  return cat;
}

export default function HomeClient({ posts, categories: dbCategories }: { posts: Post[]; categories?: any[] }) {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  // shownCategory 在淡出结束后才真正切换列表内容，避免「还没淡出内容先突变跳高」
  const [shownCategory, setShownCategory] = useState<string>("All");
  const [heroHovered, setHeroHovered] = useState(false);
  const { t, lang } = useLang();
  const pathname = usePathname();
  const treePrefix = pathname.startsWith("/t") ? "/t" : "";
  const displayCategories: string[] = dbCategories
    ? dbCategories.map((c: any) => c.name as string)
    : ([...CATEGORIES] as string[]);
  const allCats = displayCategories[0] === "All" ? displayCategories : ["All", ...displayCategories.filter((c) => c !== "All")];

  // 从 URL 读取初始分类（?cat=Design），便于刷新与分享分类视图
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const c = sp.get("cat");
      if (c && allCats.includes(c)) {
        setActiveCategory(c);
        setShownCategory(c);
      }
    } catch {}
  }, []);

  const selectCategory = (cat: string) => {
    setActiveCategory(cat);
    try {
      const url = new URL(window.location.href);
      if (cat === "All") url.searchParams.delete("cat");
      else url.searchParams.set("cat", cat);
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch {}
  };

  const filtered = useMemo(() => {
    return posts.filter((post) => shownCategory === "All" || post.category === shownCategory);
  }, [posts, shownCategory]);

  // P2-14：memo 化，避免击穿下游 useMemo 与 CoverArt 的 memo
  const localizedFiltered = useMemo(
    () =>
      filtered.map((p) =>
        lang === "zh"
          ? { ...p, title: p.titleZh || p.title, excerpt: p.excerptZh || p.excerpt }
          : p
      ),
    [filtered, lang]
  );

  // P2-14：时间线分组移出渲染路径（按 +08:00 固定时区取年，杜绝 SSR/客户端水合差）
  const timelineGroups = useMemo(() => {
    const tsOf = (p: any) => new Date(p.publishedAt || p.createdAt || p.date).getTime();
    const yearOf = (p: any) => new Date(tsOf(p) + 8 * 3600_000).getUTCFullYear();
    const byYear = new Map<number, typeof posts>();
    for (const p of [...posts].sort((a, b) => tsOf(b) - tsOf(a))) {
      const y = yearOf(p);
      if (!byYear.has(y)) byYear.set(y, []);
      byYear.get(y)!.push(p);
    }
    const recent = [...byYear.entries()]
      .sort((a, b) => b[0] - a[0])
      .slice(0, 2)
      .flatMap(([, arr]) => arr)
      .slice(0, 8);
    const grouped = new Map<number, typeof posts>();
    for (const p of recent) {
      const y = yearOf(p);
      if (!grouped.has(y)) grouped.set(y, []);
      grouped.get(y)!.push(p);
    }
    return [...grouped.entries()].sort((a, b) => b[0] - a[0]);
  }, [posts]);

  const featuredPosts = useMemo(() => posts.filter((p) => p.featured), [posts]);
  // Hero 候选池：全部 → 推荐文章；选中某分类 → 该分类的推荐，无推荐则取其最新一篇
  const heroPool = useMemo(() => {
    if (activeCategory === "All") return featuredPosts;
    const inCat = posts.filter((p) => p.category === activeCategory);
    const catFeatured = inCat.filter((p) => p.featured);
    return catFeatured.length > 0 ? catFeatured : inCat.slice(0, 1);
  }, [posts, featuredPosts, activeCategory]);
  const [heroIndex, setHeroIndex] = useState(0);
  const heroPaused = useRef(false);
  const [heroExiting, setHeroExiting] = useState<import("@/lib/types").Post | null>(null);
  const [heroHasSwitched, setHeroHasSwitched] = useState(false);
  const heroBoxRef = useRef<HTMLDivElement | null>(null);
  const [heroLockedH, setHeroLockedH] = useState<number | undefined>(undefined);
  const listWrapRef = useRef<HTMLDivElement | null>(null);
  const [listMinH, setListMinH] = useState<number | undefined>(undefined);
  const [listFadingOut, setListFadingOut] = useState(false);
  const catBarRef = useRef<HTMLDivElement | null>(null);
  const [inkRail, setInkRail] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  // 测量当前激活分类按钮的位置，驱动单根 1.5px 墨线在分类条底部丝滑滑动（零跳动）
  useEffect(() => {
    const measure = () => {
      const bar = catBarRef.current;
      if (!bar) return;
      const active = bar.querySelector<HTMLElement>(`[data-cat="${activeCategory}"]`);
      if (!active) return;
      setInkRail({ left: active.offsetLeft, width: active.offsetWidth, ready: true });
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [activeCategory, lang, allCats.length]);

  const showAllInCategory = (cat: string) => {
    selectCategory(cat);
    requestAnimationFrame(() => {
      const el = document.getElementById("posts");
      if (!el) return;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    });
  };

  useEffect(() => {
    const bar = catBarRef.current;
    if (!bar) return;
    const active = bar.querySelector<HTMLElement>(`[data-cat="${activeCategory}"]`);
    if (!active) return;
    const barRect = bar.getBoundingClientRect();
    const activeRect = active.getBoundingClientRect();
    if (activeRect.left < barRect.left || activeRect.right > barRect.right) {
      const delta = activeRect.left - barRect.left - bar.clientWidth / 2 + activeRect.width / 2;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bar.scrollTo({ left: bar.scrollLeft + delta, behavior: reduced ? "auto" : "smooth" });
    }
  }, [activeCategory]);

  const [readMarks, setReadMarks] = useState<Record<string, number>>({});
  useEffect(() => {
    const m: Record<string, number> = {};
    try {
      for (const p of posts) {
        const v = getReadProgress(p.id);
        if (v && v >= 5 && v < 95) m[p.id] = v;
      }
    } catch {}
    setReadMarks(m);
  }, [posts]);

  const featured = heroPool.length > 0 ? heroPool[heroIndex % heroPool.length] : null;
  const localizedFeatured = featured
    ? lang === "zh"
      ? { ...featured, title: featured.titleZh || featured.title, excerpt: featured.excerptZh || featured.excerpt }
      : featured
    : null;

  const prevHeroIdRef = useRef<string | null>(null);
  const lastHeroSnapRef = useRef<import("@/lib/types").Post | null>(null);
  useEffect(() => {
    const curId = localizedFeatured?.id ?? null;
    const prevId = prevHeroIdRef.current;
    prevHeroIdRef.current = curId;
    if (!curId) {
      lastHeroSnapRef.current = null;
      setHeroExiting(null);
      return;
    }
    if (prevId && prevId !== curId) {
      const prevPost = lastHeroSnapRef.current;
      if (prevPost && prevPost.id === prevId) {
        // 锁定切换瞬间的容器最小高度，防止 1 行标题与 2 行标题互切导致下方整页上下跳动
        const h = heroBoxRef.current?.offsetHeight;
        if (h && h > 0) setHeroLockedH((prev) => Math.max(prev ?? 0, h));
        setHeroHasSwitched(true);
        setHeroExiting(prevPost);
        const timer = setTimeout(() => setHeroExiting(null), 340);
        lastHeroSnapRef.current = localizedFeatured;
        return () => clearTimeout(timer);
      }
    }
    setHeroExiting(null);
    lastHeroSnapRef.current = localizedFeatured;
  }, [localizedFeatured?.id, heroPool, lang]);

  useEffect(() => {
    if (heroPool.length <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (!document.hidden && !heroPaused.current) {
        setHeroIndex((i) => (i + 1) % heroPool.length);
      }
    }, 6500);
    return () => clearInterval(id);
  }, [heroPool.length]);

  useEffect(() => {
    if (heroPool.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      if (el && el.closest('[role="dialog"]')) return;
      const dir = e.key === "ArrowLeft" ? -1 : 1;
      setHeroIndex((i) => (i + dir + heroPool.length) % heroPool.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [heroPool.length]);

  useEffect(() => {
    setHeroIndex(0);
  }, [activeCategory, heroPool.length]);

  const showHero = !!localizedFeatured;
  const showHomeExtras = showHero && shownCategory === "All";
  const gridPosts = localizedFiltered;

  useEffect(() => {
    if (activeCategory === shownCategory) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShownCategory(activeCategory);
      return;
    }
    const h = listWrapRef.current?.offsetHeight;
    if (h && h > 0) setListMinH(h);
    setListFadingOut(true);
    const t1 = setTimeout(() => {
      setShownCategory(activeCategory);
      setListFadingOut(false);
    }, 160);
    const t2 = setTimeout(() => setListMinH(undefined), 460);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [activeCategory, shownCategory]);

  const groupedByCategory = useMemo(() => {
    if (shownCategory !== "All") return null;
    const order = allCats.filter((c) => c !== "All");
    const groups = order
      .map((cat) => ({ cat, posts: localizedFiltered.filter((p) => p.category === cat) }))
      .filter((g) => g.posts.length > 0);
    const knownIds = new Set(groups.flatMap((g) => g.posts.map((p) => p.id)));
    const leftover = localizedFiltered.filter((p) => !knownIds.has(p.id));
    if (leftover.length) groups.push({ cat: "Other", posts: leftover });
    return groups;
  }, [localizedFiltered, shownCategory, allCats]);
  const isGrouped = !!groupedByCategory && groupedByCategory.length > 1;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main id="main-content" className="flex-1 flex flex-col">
        {/* 分类细线索引栏：底部单根墨线随点击丝滑滑动，达成一镜到底手感 */}
        <div className="sticky top-[62px] z-30 glass-bar border-b">
          <div className="relative">
            <div ref={catBarRef} className="relative w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 flex items-center gap-2 md:gap-4 overflow-x-auto scrollbar-none">
              {allCats.map((cat) => {
                const dbCat = dbCategories?.find((c: any) => c.name === cat);
                const label = dbCat ? (lang === "zh" ? dbCat.nameZh || cat : cat) : catLabel(cat, t);
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    data-cat={cat}
                    onClick={() => selectCategory(cat)}
                    className={`px-2 py-3 min-h-[48px] inline-flex items-center mono text-[11px] tracking-[0.16em] uppercase whitespace-nowrap transition-colors duration-[var(--duration-exit)] ease-[var(--ease-out)] ${
                      isActive
                        ? "text-[var(--yh-text)] font-medium"
                        : "text-[var(--yh-muted)] hover:text-[var(--yh-text)]"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
              {inkRail.ready && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] bg-[var(--yh-text)] transition-[transform,width] duration-[280ms] ease-[var(--ease-out)]"
                  style={{
                    width: inkRail.width,
                    transform: `translate3d(${inkRail.left}px, 0, 0)`,
                  }}
                />
              )}
            </div>
            <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-[var(--yh-bg)] to-transparent lg:hidden" />
          </div>
        </div>

        {/* 卷首推荐位：直接落在暖纸面上，大留白 + 衬线主标 + 静态装帧封面 */}
        {showHero && localizedFeatured && (
          <section
            className={`border-b border-[var(--yh-border)]/70 relative ${heroHovered ? "hero-paused" : ""}`}
            onMouseEnter={() => { heroPaused.current = true; setHeroHovered(true); }}
            onMouseLeave={() => { heroPaused.current = false; setHeroHovered(false); }}
          >
            <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 py-14 md:py-20">
              <div
                ref={heroBoxRef}
                className="relative flex items-center"
                style={heroLockedH ? { minHeight: heroLockedH } : undefined}
              >
                {heroExiting && heroExiting.id !== localizedFeatured.id && (
                  <div className="absolute inset-0 z-0 flex flex-col md:flex-row md:items-center gap-10 lg:gap-14 hero-flip-out" aria-hidden>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-4">
                        <CategoryBadge category={heroExiting.category} />
                        {heroExiting.featured && (
                          <span className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]">{t.featured}</span>
                        )}
                      </div>
                      <h2 className="serif text-[30px] md:text-[38px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--yh-text)] mb-4 line-clamp-2">
                        {heroExiting.title}
                      </h2>
                      <p className="text-[15px] text-[var(--yh-muted)] leading-[1.85] mb-7 line-clamp-2 max-w-2xl">{heroExiting.excerpt}</p>
                      <div className="mono text-[11px] text-[var(--yh-muted)]">
                        {heroExiting.author} · {formatDisplayDate(heroExiting.date, lang)} · {heroExiting.readTime}
                      </div>
                    </div>
                    <div className="hidden md:block w-56 lg:w-64 shrink-0">
                      <div className="border border-[var(--yh-border)]/80 overflow-hidden rounded-none">
                        <HeroCover post={heroExiting} noBorder />
                      </div>
                    </div>
                  </div>
                )}

                <div
                  className={`relative z-[1] w-full flex flex-col md:flex-row md:items-center gap-10 lg:gap-14 ${heroHasSwitched ? "hero-flip-in" : ""}`}
                  key={localizedFeatured.id}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-4 flex-wrap">
                      <CategoryBadge category={localizedFeatured.category} />
                      {localizedFeatured.featured && (
                        <span className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)] whitespace-nowrap shrink-0">{t.featured}</span>
                      )}
                      {heroPool.length > 1 && (
                        <div className="ml-auto md:ml-2 flex items-center gap-0.5 text-[var(--yh-muted)] shrink-0">
                          <button
                            type="button"
                            onClick={() => setHeroIndex((i) => (i - 1 + heroPool.length) % heroPool.length)}
                            className="w-10 h-12 -my-3 inline-flex items-center justify-center hover:text-[var(--yh-text)] transition-colors"
                            aria-label={t.heroPrev}
                          >
                            ‹
                          </button>
                          <span className="mono text-[10px] tracking-[0.14em] tabular-nums whitespace-nowrap" aria-live="polite">
                            {String(heroIndex + 1).padStart(2, "0")} / {String(heroPool.length).padStart(2, "0")}
                          </span>
                          <button
                            type="button"
                            onClick={() => setHeroIndex((i) => (i + 1) % heroPool.length)}
                            className="w-10 h-12 -my-3 inline-flex items-center justify-center hover:text-[var(--yh-text)] transition-colors"
                            aria-label={t.heroNext}
                          >
                            ›
                          </button>
                        </div>
                      )}
                    </div>

                    <Link href={`${treePrefix}/posts/${localizedFeatured.id}`} className="group block">
                      <h1 className="serif text-[30px] md:text-[38px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--yh-text)] group-hover:text-[var(--yh-accent)] transition-colors duration-[var(--duration-normal)] mb-4 line-clamp-2">
                        {localizedFeatured.title}
                      </h1>
                    </Link>

                    <p className="text-[15px] text-[var(--yh-muted)] leading-[1.85] mb-7 line-clamp-2 max-w-2xl">
                      {localizedFeatured.excerpt}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                      <p className="mono text-[11px] text-[var(--yh-muted)]">
                        {localizedFeatured.author} · {formatDisplayDate(localizedFeatured.date, lang)} · {localizedFeatured.readTime}
                      </p>
                      <Link
                        href={`${treePrefix}/posts/${localizedFeatured.id}`}
                        className="group inline-flex items-center gap-1.5 min-h-[48px] mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-text)] hover:text-[var(--yh-accent)] transition-colors duration-[var(--duration-normal)]"
                      >
                        <span className="border-b border-[var(--yh-text)]/40 group-hover:border-[var(--yh-accent)] pb-0.5 transition-colors">
                          {t.readArticle}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 stroke-[1.6] group-hover:translate-x-1 transition-transform duration-[var(--duration-normal)]" />
                      </Link>
                    </div>
                  </div>

                  <Link href={`${treePrefix}/posts/${localizedFeatured.id}`} className="hidden md:block w-56 lg:w-64 shrink-0 group">
                    <div className="border border-[var(--yh-border)]/80 group-hover:border-[var(--yh-muted)]/80 overflow-hidden rounded-none transition-colors duration-[var(--duration-normal)]">
                      <HeroCover post={localizedFeatured} noBorder />
                    </div>
                  </Link>
                </div>
              </div>
            </div>
            {heroPool.length > 1 && (
              <div className="absolute bottom-0 inset-x-0 h-px overflow-hidden pointer-events-none" aria-hidden>
                <div key={`${activeCategory}-${heroIndex}`} className="h-full w-full bg-[var(--yh-accent)]/45 hero-progress-bar" />
              </div>
            )}
          </section>
        )}

        {/* 文章主列表 */}
        <section id="posts" className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 py-14 scroll-mt-[120px]">
          <div className="flex items-baseline justify-between mb-10">
            <div className="flex items-baseline gap-3">
              <h2 className="mono text-[11px] uppercase tracking-[0.2em] text-[var(--yh-muted)] font-medium">
                {activeCategory !== "All"
                  ? lang === "zh"
                    ? dbCategories?.find((c: any) => c.name === activeCategory)?.nameZh || catLabel(activeCategory, t)
                    : catLabel(activeCategory, t)
                  : showHero
                    ? t.latestArticles
                    : t.allArticles}
              </h2>
              <span className="mono text-[11px] tabular-nums text-[var(--yh-muted)]/60">
                {localizedFiltered.length}
              </span>
            </div>
          </div>

          <div
            ref={listWrapRef}
            style={listMinH !== undefined ? { minHeight: listMinH } : undefined}
            className={`transition-opacity duration-[160ms] ease-[var(--ease-out)] ${listFadingOut ? "opacity-0" : "opacity-100"}`}
          >
            <div key={shownCategory} className={!listFadingOut ? "category-enter" : undefined}>
              {gridPosts.length === 0 ? (
                showHero && posts.length === 1 ? (
                  <div className="py-16 text-center border border-dashed border-[var(--yh-border)]">
                    <p className="text-sm text-[var(--yh-muted)]">{t.homeSoloTitle}</p>
                    <p className="text-xs text-[var(--yh-muted)] mt-1">{t.homeSoloHint}</p>
                  </div>
                ) : (
                  <div className="py-20 text-center border border-dashed border-[var(--yh-border)]">
                    <p className="serif text-xl text-[var(--yh-muted)] mb-2">{t.noArticles}</p>
                    <p className="text-sm text-[var(--yh-muted)]">{t.noArticlesHint}</p>
                    <button
                      type="button"
                      onClick={() => selectCategory("All")}
                      className="mt-6 min-h-[48px] px-4 mono text-xs tracking-[0.14em] uppercase text-[var(--yh-muted)] underline underline-offset-4 hover:text-[var(--yh-text)] transition-colors duration-[var(--duration-fast)]"
                    >
                      {t.clearFilters}
                    </button>
                  </div>
                )
              ) : isGrouped && groupedByCategory ? (
                <div className="space-y-16">
                  {groupedByCategory.map((group) => {
                    const abbr = (CAT_ABBR as any)[group.cat] || group.cat.slice(0, 3).toUpperCase();
                    const dbCat = dbCategories?.find((c: any) => c.name === group.cat);
                    const label = lang === "zh" ? (dbCat?.nameZh || catLabel(group.cat, t)) : catLabel(group.cat, t);
                    const desc = catDescription(dbCat, lang);
                    return (
                      <div key={group.cat}>
                        <div className="flex items-baseline gap-3 mb-2">
                          <h3 className="serif text-[22px] font-semibold tracking-tight text-[var(--yh-text)]">
                            {label}
                          </h3>
                          <span className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]/75">
                            {abbr} · {t.postsCount2(group.posts.length)}
                          </span>
                          <div className="flex-1 h-px bg-[var(--yh-border)]/70 ml-2 self-center hidden sm:block" />
                          <button
                            type="button"
                            onClick={() => showAllInCategory(group.cat)}
                            aria-label={`${label} ${t.viewAllGrouped}`}
                            className="ml-auto sm:ml-0 min-h-[48px] inline-flex items-center mono text-[11px] tracking-[0.14em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors whitespace-nowrap shrink-0"
                          >
                            {t.viewAllGrouped}
                          </button>
                        </div>
                        {desc && (
                          <p className="text-[13px] leading-[1.75] text-[var(--yh-muted)] max-w-2xl mb-6">
                            {desc}
                          </p>
                        )}
                        <div className={`grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12 ${desc ? "" : "mt-5"}`}>
                          {group.posts.slice(0, HOME_GROUP_LIMIT).map((post, idx) => (
                            <ArticleCard key={post.id} post={post} index={idx} readProgress={readMarks[post.id]} />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                  {gridPosts.map((post, idx) => (
                    <ArticleCard key={post.id} post={post} index={Math.min(idx, 8)} readProgress={readMarks[post.id]} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {showHomeExtras && <Thinking />}

        {/* 纸面年表索引：与主书脊同宽，去掉重边框盒子 */}
        {showHomeExtras && (
          <section className="py-14 border-t border-[var(--yh-border)]/60">
            <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6">
              <div className="grid lg:grid-cols-[200px_1fr] gap-8 lg:gap-12 items-start">
                <div>
                  <h2 className="serif text-[22px] font-semibold tracking-tight text-[var(--yh-text)]">
                    {t.browseTimeline}
                  </h2>
                  <p className="text-[12px] text-[var(--yh-muted)] mt-1.5 leading-relaxed">
                    {t.timelineDesc(posts.length)}
                  </p>
                  <Link
                    href={`${treePrefix}/archive`}
                    className="mt-3 inline-flex items-center gap-1.5 min-h-[48px] mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
                  >
                    <span className="border-b border-[var(--yh-border)] hover:border-[var(--yh-text)] pb-0.5 transition-colors">
                      {t.viewAll}
                    </span>
                    <span aria-hidden>→</span>
                  </Link>
                </div>

                <div className="space-y-8">
                  {timelineGroups.map(([year, arr]) => (
                    <div key={year}>
                      <p className="mono text-[11px] tracking-[0.18em] uppercase text-[var(--yh-muted)]/80 mb-3">
                        {year} · {t.postsCount2(arr.length)}
                      </p>
                      <div className="divide-y divide-[var(--yh-border)]/50 border-t border-[var(--yh-border)]/50">
                        {arr.map((p) => {
                          const md = mdInSiteTz((p as any).publishedAt || (p as any).createdAt || (p as any).date);
                          return (
                            <Link
                              key={p.id}
                              href={`${treePrefix}/posts/${p.id}`}
                              className="group flex items-center gap-4 min-h-[48px] py-2.5 text-[14px]"
                            >
                              <span className="mono text-[11px] tabular-nums text-[var(--yh-muted)] w-12 shrink-0">{md}</span>
                              {readMarks[p.id] && (
                                <span className="mono text-[10px] text-[var(--yh-accent)] shrink-0">{readMarks[p.id]}%</span>
                              )}
                              <span className="truncate text-[var(--yh-text)] group-hover:text-[var(--yh-accent)] transition-colors">
                                {lang === "zh" ? (p.titleZh || p.title) : p.title}
                              </span>
                              <span className="ml-auto mono text-[10px] tracking-[0.12em] uppercase text-[var(--yh-muted)]/75 hidden sm:block shrink-0">
                                {catLabel(p.category, t)}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  {posts.length > 8 && (
                    <Link
                      href={`${treePrefix}/archive`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] mono text-[11px] tracking-[0.12em] text-[var(--yh-muted)] hover:text-[var(--yh-accent)] transition-colors"
                    >
                      <span>{lang === "zh" ? `查看全部归档 · 还有 ${posts.length - 8} 篇 →` : `Browse full archive · ${posts.length - 8} more →`}</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
