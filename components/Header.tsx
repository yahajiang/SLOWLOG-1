"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/ui/Panel";
import { useEffect, useState } from "react";
import { PenLine } from "lucide-react";
import { useLang } from "@/lib/lang-context";
import { useSiteSettings } from "@/lib/settings-context";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { SearchButton } from "./SearchButton";

interface HeaderProps {
  searchQuery?: string;
  onSearchChange?: (v: string) => void;
}

export function Header(_props: HeaderProps = {}) {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const { t, lang } = useLang();
  const settings = useSiteSettings();
  const siteName = settings.siteName || "慢日志";
  const siteNameEn = settings.siteNameEn || "SLOWLOG";
  const isTablet = pathname.startsWith("/t");
  const homeHref = isTablet ? "/t" : "/";
  const archiveHref = isTablet ? "/t/archive" : "/archive";
  const isHome = pathname === "/" || pathname === "/t";
  const isArchive = pathname.startsWith("/archive") || pathname.startsWith("/t/archive");

  useEffect(() => {
    // P2-14：包 rAF + 值变更判断，避免每个 scroll 事件都 setState 触发整页重渲染
    let raf = 0;
    function onScroll() {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const next = window.scrollY > 20;
        setScrolled((prev) => (prev === next ? prev : next));
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 h-[62px] border-b glass-bar transition-[border-color,box-shadow] duration-[var(--duration-normal)] ease-[var(--ease-out)] ${
        scrolled ? "border-[var(--yh-border)]/80 shadow-[var(--shadow-card)]" : "border-[var(--yh-border)]/40"
      }`}
    >
      <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6 h-full">
        <div className="flex items-center justify-between h-full">
          <Link href={homeHref} className="flex items-center gap-3 group shrink-0 min-h-[48px]">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="" className="w-[26px] h-[26px] rounded-full object-cover shrink-0" />
            ) : (
              <BrandMark />
            )}
            <span className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="font-semibold text-[15px] tracking-tight text-[var(--yh-text)] group-hover:opacity-65 transition-opacity">{siteName}</span>
              <span className="mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-muted)] hidden sm:inline">· {siteNameEn}</span>
            </span>
          </Link>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <nav className="hidden md:flex items-center gap-6 mr-2 mono text-[11px] tracking-[0.16em] uppercase">
              <Link
                href={homeHref}
                aria-current={isHome ? "page" : undefined}
                className={`whitespace-nowrap py-1.5 min-h-[48px] inline-flex items-center transition-colors ${
                  isHome
                    ? "text-[var(--yh-text)] font-medium"
                    : "text-[var(--yh-muted)] hover:text-[var(--yh-text)]"
                }`}
              >
                <span className={isHome ? "border-b border-[var(--yh-text)] pb-0.5" : "pb-0.5"}>
                  {t.navHome}
                </span>
              </Link>
              <Link
                href={archiveHref}
                aria-current={isArchive ? "page" : undefined}
                className={`whitespace-nowrap py-1.5 min-h-[48px] inline-flex items-center transition-colors ${
                  isArchive
                    ? "text-[var(--yh-text)] font-medium"
                    : "text-[var(--yh-muted)] hover:text-[var(--yh-text)]"
                }`}
              >
                <span className={isArchive ? "border-b border-[var(--yh-text)] pb-0.5" : "pb-0.5"}>
                  {t.archiveTitle}
                </span>
              </Link>
              <a
                href="/design/showcase.html"
                className="whitespace-nowrap py-1.5 min-h-[48px] inline-flex items-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
              >
                <span className="pb-0.5">{lang === "zh" ? "展板" : "Showcase"}</span>
              </a>
            </nav>

            <span aria-hidden className="hidden md:block w-px h-4 bg-[var(--yh-border)]/80 mr-1" />

            <SearchButton showHint />
            <ThemeToggle />
            <LanguageSwitcher ghost />

            <Link
              href="/dashboard"
              className="w-12 h-12 flex items-center justify-center text-[var(--yh-muted)]/75 hover:text-[var(--yh-text)] transition-colors rounded-none"
              aria-label={t.navAdmin}
              title={t.navAdmin}
            >
              <PenLine className="w-[15px] h-[15px] stroke-[1.6]" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
