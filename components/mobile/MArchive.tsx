"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useLang } from "@/lib/lang-context";
import { mdInSiteTz } from "@/lib/relative-time";
import { MHeader } from "./MHeader";
import { MFooter } from "./MFooter";
import { mCatLabel } from "@/lib/adapt";
import { EmptyState } from "@/components/EmptyState";
import { countYears, filterYearsByQuery } from "@/lib/archive-match";

export function MArchive({ posts, years }: { posts: any[]; years: [number, any[]][] }) {
  const { t, lang } = useLang();
  const [q, setQ] = useState("");
  const [armed, setArmed] = useState(false);
  const [grow, setGrow] = useState(0);
  const tlRef = useRef<HTMLDivElement>(null);
  const filteredYears = filterYearsByQuery(years, q);
  const tlKey = filteredYears.map(([y, arr]) => `${y}:${arr.length}`).join("|");

  useEffect(() => {
    const root = tlRef.current;
    if (!root) return;
    const items = root.querySelectorAll<HTMLElement>(".tl-item");
    const vhNow = window.innerHeight || 900;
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
    <div data-m="1" className="min-h-screen bg-[var(--yh-bg)] flex flex-col">
      <MHeader />
      <main id="main-content" className="flex-1">
        <div className="w-full mx-auto px-5 pt-8 pb-6">
          <p className="mono text-[10px] tracking-[0.22em] uppercase text-[var(--yh-muted)]/80">
            Index · {t.archiveKicker}
          </p>
          <h1 className="serif text-[30px] font-semibold tracking-tight mt-2">{t.archiveTitle}</h1>
          <p className="mono text-[11px] tracking-wide text-[var(--yh-muted)] mt-2">
            {t.archiveDesc(posts.length, years.length)}
            {q && ` · ${t.filteredCount(countYears(filteredYears))}`}
          </p>
          <div className="relative mt-6">
            <Search className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--yh-muted)]/70 stroke-[1.6]" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[48px] pl-7 pr-2 bg-transparent border-0 border-b border-[var(--yh-border)] focus:border-[var(--yh-text)] focus:outline-none text-[15px] text-[var(--yh-text)] placeholder:text-[var(--yh-muted)]/75 transition-colors rounded-none"
            />
          </div>
        </div>

        <div className="w-full mx-auto px-5 pb-14 flex-1">
          <div ref={tlRef} className={`tl relative ml-1 pl-6 ${armed ? "tl-armed" : ""}`}>
            <span aria-hidden className="absolute left-[4px] top-1.5 h-[calc(100%-10px)] w-px bg-[var(--yh-border)]/75" />
            <span
              aria-hidden
              className="absolute left-[4px] top-1.5 h-[calc(100%-10px)] w-px bg-[var(--yh-accent)] origin-top will-change-transform"
              style={{ transform: `scaleY(${grow})`, transition: "transform 120ms linear" }}
            />

            {filteredYears.map(([year, arr]) => (
              <section key={year} className="mb-10">
                <div className="tl-item relative flex items-baseline gap-2.5 mb-4">
                  <span aria-hidden className="tl-dot absolute -left-6 top-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full border border-[var(--yh-accent)] bg-[var(--yh-bg)]" />
                  <h2 className="serif text-[24px] font-semibold tracking-tight leading-none">{year}</h2>
                  <span className="mono text-[10px] tracking-[0.16em] uppercase text-[var(--yh-muted)]/75">
                    {t.postsCount2(arr.length)}
                  </span>
                </div>
                <div className="divide-y divide-[var(--yh-border)]/45 border-t border-[var(--yh-border)]/45">
                  {arr.map((p: any, i: number) => {
                    const md = mdInSiteTz(p.publishedAt || p.createdAt);
                    const title = lang === "zh" ? p.titleZh || p.title : p.title;
                    const catName = typeof p.category === "string" ? p.category : p.category?.name || "";
                    return (
                      <Link
                        key={p.id}
                        href={`/m/posts/${p.id}`}
                        className="tl-item group relative flex items-center gap-3 min-h-[48px] py-2.5 transition-opacity active:opacity-60"
                        style={{ transitionDelay: `${(i % 8) * 45}ms` }}
                      >
                        <span aria-hidden className="tl-dot absolute -left-[22px] top-1/2 -translate-y-1/2 w-[5px] h-[5px] rounded-full" />
                        <span className="mono text-[11px] tabular-nums text-[var(--yh-muted)] w-11 shrink-0">{md}</span>
                        <span className="text-[14px] text-[var(--yh-text)] truncate flex-1">{title}</span>
                        {catName && (
                          <span className="mono text-[10px] tracking-[0.12em] uppercase text-[var(--yh-muted)]/75 shrink-0">
                            {mCatLabel(catName, t)}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}

            {filteredYears.length === 0 && (
              <div className="py-4">
                <EmptyState
                  title={t.emptyFiltered}
                  hint={t.emptyFilteredHint}
                  action={
                    q ? (
                      <button
                        type="button"
                        onClick={() => setQ("")}
                        className="min-h-[48px] px-4 mono text-xs tracking-[0.14em] uppercase text-[var(--yh-muted)] underline underline-offset-4 active:opacity-60 transition-colors"
                      >
                        {t.clearFilters}
                      </button>
                    ) : undefined
                  }
                />
              </div>
            )}
          </div>
        </div>
      </main>
      <MFooter desktopHref="/archive" />
    </div>
  );
}
