"use client";

import { useEffect, useRef, useState } from "react";
import { SiteBrand } from "@/components/SiteBrand";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";
import { Footer } from "@/components/Footer";
import { EmptyState } from "@/components/EmptyState";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SearchButton } from "@/components/SearchButton";
import { Pagination } from "@/components/Pagination";
import { catLabel } from "@/components/HomeClient";
import { useLang } from "@/lib/lang-context";
import { mdInSiteTz } from "@/lib/relative-time";
import { countYears, filterYearsByQuery } from "@/lib/archive-match";
import type { getArchiveStats } from "@/lib/posts";

export default function ArchiveClient({
  years,
  total,
  stats,
  page,
  totalPages,
  initialQ = "",
  category = "",
}: {
  years: [number, any[]][];
  total: number;
  stats: Awaited<ReturnType<typeof getArchiveStats>>;
  page: number;
  totalPages: number;
  initialQ?: string;
  category?: string;
}) {
  const { t, lang } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const prefix = pathname.startsWith("/t") ? "/t" : "";
  const archiveBase = `${prefix}/archive`;
  const [q, setQ] = useState(initialQ);
  const [armed, setArmed] = useState(false);
  const [grow, setGrow] = useState(0);
  const tlRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q === initialQ) return;
    const id = setTimeout(() => {
      const qs = q.trim();
      const params = new URLSearchParams();
      if (qs) params.set("q", qs);
      if (category) params.set("category", category);
      const query = params.toString();
      router.replace(query ? `${archiveBase}?${query}` : archiveBase, { scroll: false });
    }, 320);
    return () => clearTimeout(id);
  }, [q, initialQ, category, router, archiveBase]);

  const filteredYears = filterYearsByQuery(years, q);
  const matchedCount = q.trim() === initialQ.trim() && filteredYears.length > 0 ? total : countYears(filteredYears);
  const tlKey = filteredYears.map(([y, arr]) => `${y}:${arr.length}`).join("|");

  useEffect(() => {
    const root = tlRef.current;
    if (!root) return;
    const items = root.querySelectorAll<HTMLElement>(".tl-item");
    const vhNow = window.innerHeight || 900;
    // 先把首屏可见项直接标记 is-in，再挂载 tl-armed，彻底消除水合闪白
    items.forEach((el) => {
      if (el.getBoundingClientRect().top < vhNow * 0.98) {
        el.classList.add("is-in");
      }
    });
    setArmed(true);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
    items.forEach((el) => {
      if (!el.classList.contains("is-in")) io.observe(el);
    });

    function onScroll() {
      const r = root!.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const p = Math.min(1, Math.max(0, (vh * 0.72 - r.top) / (r.height || 1)));
      setGrow((prev) => (Math.abs(prev - p) < 0.004 ? prev : p));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [tlKey]);

  return (
    <>
      <div className="sticky top-0 z-40 h-[56px] glass-bar border-b">
        <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 h-full flex items-center justify-between">
          <SiteBrand className="inline-flex items-center gap-2.5 min-h-[48px] hover:opacity-65 transition-opacity" />
          <div className="flex items-center gap-1">
            <SearchButton />
            <ThemeToggle />
            <LanguageSwitcher ghost />
            <span aria-hidden className="w-px h-4 bg-[var(--yh-border)]/80 mx-1" />
            <Link
              href={prefix || "/"}
              className="mono inline-flex items-center gap-1.5 whitespace-nowrap min-h-[48px] px-2 text-[11px] tracking-[0.14em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
              aria-label={t.backToHome}
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[1.6] sm:hidden" />
              <span className="hidden sm:inline">{t.backToHome}</span>
            </Link>
          </div>
        </div>
      </div>

      <main id="main-content" className="flex-1 flex flex-col">
        <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 pt-12 pb-10">
          <p className="mono text-[10px] tracking-[0.22em] uppercase text-[var(--yh-muted)]/80">
            Index · {t.archiveKicker}
          </p>
          <h1 className="serif text-[36px] md:text-[42px] font-semibold tracking-tight leading-[1.15] mt-2.5">
            {t.archiveTitle}
          </h1>
          <p className="mono text-[11px] tracking-wide text-[var(--yh-muted)] mt-3">
            {t.archiveDesc(stats.postCount, stats.yearCount)}
            {category && ` · ${t.filterCategory}: ${category}`}
            {q && ` · ${t.filterQuery}: “${q}”`}
            {q ? ` · ${t.filteredCount(matchedCount)}` : ""}
            {(category || q) && filteredYears.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  router.replace(archiveBase, { scroll: false });
                }}
                className="ml-3 underline underline-offset-4 hover:text-[var(--yh-text)] transition-colors"
              >
                {t.clearFilters}
              </button>
            )}
          </p>

          {/* 笔记横线式筛选框：轻盈不压画面 */}
          <div className="relative mt-8 max-w-md">
            <Search className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--yh-muted)]/70 stroke-[1.6]" aria-hidden />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.archiveSearchPh}
              className="w-full min-h-[48px] pl-7 pr-2 bg-transparent border-0 border-b border-[var(--yh-border)] focus:border-[var(--yh-text)] focus:outline-none text-[14px] text-[var(--yh-text)] placeholder:text-[var(--yh-muted)]/75 transition-colors rounded-none"
            />
          </div>
        </div>

        {/* 真时间线：细发丝轴线 + 衬线年份 + 纸面条目 */}
        <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 pb-20 flex-1">
          <div ref={tlRef} className={`tl relative ml-1.5 pl-8 ${armed ? "tl-armed" : ""}`}>
            <span aria-hidden className="absolute left-[4px] top-2 h-[calc(100%-12px)] w-px bg-[var(--yh-border)]/75" />
            <span
              aria-hidden
              className="absolute left-[4px] top-2 h-[calc(100%-12px)] w-px bg-[var(--yh-accent)] origin-top will-change-transform"
              style={{ transform: `scaleY(${grow})`, transition: "transform 120ms linear" }}
            />

            {filteredYears.map(([year, arr]) => (
              <section key={year} className="mb-14">
                <div className="tl-item relative flex items-baseline gap-3 mb-5">
                  <span aria-hidden className="tl-dot absolute -left-8 top-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full border border-[var(--yh-accent)] bg-[var(--yh-bg)]" />
                  <h2 className="serif text-[28px] font-semibold tracking-tight leading-none">{year}</h2>
                  <span className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]/75">
                    {t.postsCount2(arr.length)}
                  </span>
                </div>
                <div className="divide-y divide-[var(--yh-border)]/45 border-t border-[var(--yh-border)]/45">
                  {arr.map((p: any, i: number) => {
                    const md = mdInSiteTz(p.publishedAt || p.createdAt);
                    const title = lang === "zh" ? (p.titleZh || p.title) : p.title;
                    const catName = typeof p.category === "string" ? p.category : p.category?.name || "";
                    return (
                      <Link
                        key={p.id}
                        href={`${prefix}/posts/${p.id}`}
                        className="tl-item group relative flex items-center gap-4 min-h-[48px] py-2.5"
                        style={{ transitionDelay: `${(i % 8) * 45}ms` }}
                      >
                        <span aria-hidden className="tl-dot absolute -left-[30px] top-1/2 -translate-y-1/2 w-[5px] h-[5px] rounded-full" />
                        <span className="mono text-[11px] tabular-nums text-[var(--yh-muted)] w-12 shrink-0">{md}</span>
                        <span className="text-[14.5px] text-[var(--yh-text)] truncate flex-1 group-hover:text-[var(--yh-accent)] transition-colors">
                          {title}
                        </span>
                        {catName && (
                          <span className="hidden sm:block mono text-[10px] tracking-[0.14em] uppercase text-[var(--yh-muted)]/75 shrink-0">
                            {catLabel(catName, t)}
                          </span>
                        )}
                        <span className="mono text-[10px] tabular-nums text-[var(--yh-muted)]/65 hidden md:block shrink-0 w-12 text-right">
                          {p.readTime || ""}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}

            {filteredYears.length === 0 && (
              <EmptyState
                title={t.emptyFiltered}
                hint={t.emptyFilteredHint}
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setQ("");
                      router.replace(category ? `${archiveBase}?category=${encodeURIComponent(category)}` : archiveBase, { scroll: false });
                    }}
                    className="min-h-[48px] px-4 mono text-xs tracking-[0.14em] uppercase text-[var(--yh-muted)] underline underline-offset-4 hover:text-[var(--yh-text)] active:opacity-70 transition-colors"
                  >
                    {t.clearFilters}
                  </button>
                }
              />
            )}
          </div>
        </div>

        {filteredYears.length > 0 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            hrefFor={(p) => {
              const params = new URLSearchParams();
              if (q.trim()) params.set("q", q.trim());
              if (category) params.set("category", category);
              params.set("page", String(p));
              const qs = params.toString();
              return `${archiveBase}${qs ? `?${qs}` : ""}`;
            }}
            className="mt-2 mb-12"
          />
        )}
      </main>
      <Footer />
    </>
  );
}
