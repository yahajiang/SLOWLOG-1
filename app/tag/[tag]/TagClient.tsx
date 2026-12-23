"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteBrand } from "@/components/SiteBrand";
import { Footer } from "@/components/Footer";
import { Pagination } from "@/components/Pagination";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SearchButton } from "@/components/SearchButton";
import { useLang } from "@/lib/lang-context";
import { catLabel } from "@/components/HomeClient";
import { mdInSiteTz } from "@/lib/relative-time";

export type TagItem = {
  id: string;
  title: string;
  titleZh: string | null;
  category: string;
  readTime: string | null;
  date: string;
};

export function TagClient({
  tagName,
  items,
  related,
  page = 1,
  totalPages = 1,
  total,
}: {
  tagName: string;
  items: TagItem[];
  related: string[];
  page?: number;
  totalPages?: number;
  total?: number;
}) {
  const { t, lang } = useLang();
  const zh = lang === "zh";

  return (
    <div className="min-h-screen flex flex-col bg-[var(--yh-bg)]">
      <div className="sticky top-0 z-40 h-[56px] glass-bar border-b">
        <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 h-full flex items-center justify-between">
          <SiteBrand className="inline-flex items-center gap-2.5 min-h-[48px] hover:opacity-65 transition-opacity" />
          <div className="flex items-center gap-1">
            <SearchButton />
            <ThemeToggle />
            <LanguageSwitcher ghost />
            <span aria-hidden className="w-px h-4 bg-[var(--yh-border)]/80 mx-1" />
            <Link
              href="/archive"
              className="mono inline-flex items-center gap-1.5 min-h-[48px] px-2 text-[11px] tracking-[0.14em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[1.6]" />
              <span className="hidden sm:inline">{zh ? "归档" : "Archive"}</span>
            </Link>
          </div>
        </div>
      </div>

      <main id="main-content" className="flex-1">
        <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 pt-12 pb-8">
          <p className="mono text-[10px] tracking-[0.22em] uppercase text-[var(--yh-muted)]/80">
            Tag · {zh ? "标签索引" : "Collection"}
          </p>
          <h1 className="serif text-[36px] md:text-[42px] font-semibold tracking-tight mt-2.5 leading-tight">
            <span className="text-[var(--yh-accent)] mr-1">#</span>
            {tagName}
          </h1>
          <p className="mono text-[11px] tracking-wide text-[var(--yh-muted)] mt-3">
            {zh ? `${total} 篇文章` : `${total} ${total === 1 ? "post" : "posts"}`}
            {totalPages > 1 && ` · ${t.pageStatus(page, totalPages)}`}
          </p>

          {related.length > 0 && (
            <div className="flex items-center flex-wrap gap-x-4 gap-y-0 mt-5 pt-4 border-t border-[var(--yh-border)]/60">
              <span className="mono text-[10px] tracking-[0.2em] uppercase text-[var(--yh-muted)]/75">
                {zh ? "相关" : "Related"}
              </span>
              {related.map((tg) => (
                <Link
                  key={tg}
                  href={`/tag/${encodeURIComponent(tg)}`}
                  className="mono text-[11px] min-h-[48px] px-1 inline-flex items-center text-[var(--yh-muted)] hover:text-[var(--yh-accent)] transition-colors"
                >
                  #{tg}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 pb-20 flex-1">
          <div className="divide-y divide-[var(--yh-border)]/50 border-t border-b border-[var(--yh-border)]/50 stagger">
            {items.map((p) => {
              const md = mdInSiteTz(p.date);
              const title = zh ? (p.titleZh || p.title) : p.title;
              return (
                <Link
                  key={p.id}
                  href={`/posts/${p.id}`}
                  className="group flex items-center gap-4 min-h-[48px] py-3"
                >
                  <span className="mono text-[11px] tabular-nums text-[var(--yh-muted)] w-12 shrink-0">{md}</span>
                  <span className="text-[14.5px] text-[var(--yh-text)] truncate flex-1 group-hover:text-[var(--yh-accent)] transition-colors">
                    {title}
                  </span>
                  <span className="hidden sm:block mono text-[10px] tracking-[0.14em] uppercase text-[var(--yh-muted)]/75 shrink-0">
                    {catLabel(p.category, t)}
                  </span>
                  <span className="mono text-[10px] tabular-nums text-[var(--yh-muted)]/65 hidden md:block shrink-0 w-12 text-right">
                    {p.readTime || ""}
                  </span>
                </Link>
              );
            })}
          </div>

          <Pagination
            page={page}
            totalPages={totalPages}
            hrefFor={(p) => `/tag/${encodeURIComponent(tagName)}?page=${p}`}
            className="mt-8"
          />
        </div>
      </main>
      <Footer />
    </div>
  );
}
