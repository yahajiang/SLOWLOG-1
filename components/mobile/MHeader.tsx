"use client";

import Link from "next/link";
import { PenLine, Search } from "lucide-react";
import { useLang } from "@/lib/lang-context";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useSiteSettings } from "@/lib/settings-context";

interface MHeaderProps {
  searchQuery?: string;
  onSearchChange?: (v: string) => void;
  showAdmin?: boolean;
  showSearch?: boolean;
}

/** 移动端顶栏：S 圆标 + 品牌 + 无框幽灵图标组（搜索统一唤起全局 SearchPanel） */
export function MHeader({ showAdmin = false, showSearch = true }: MHeaderProps) {
  const { t } = useLang();
  const settings = useSiteSettings();

  return (
    <header className="sticky top-0 z-40 glass-bar border-b">
      <div className="w-full mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/m" className="flex items-center gap-2 min-w-0 min-h-[48px] active:opacity-60">
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt="" className="w-6 h-6 rounded-full object-cover shrink-0" />
          ) : (
            <span className="w-6 h-6 rounded-full bg-[var(--yh-text)] text-[var(--yh-bg)] flex items-center justify-center serif italic text-[11px] shrink-0">S</span>
          )}
          <span className="flex items-baseline gap-1 min-w-0">
            <span className="font-semibold text-[14px] tracking-tight text-[var(--yh-text)] truncate">{settings.siteName || "慢日志"}</span>
            <span className="mono text-[10px] tracking-[0.14em] uppercase text-[var(--yh-muted)] shrink-0">· {settings.siteNameEn || "SLOWLOG"}</span>
          </span>
        </Link>
        <div className="flex items-center gap-0.5 shrink-0">
          {showSearch && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("sl-open-search"))}
              className="w-12 h-12 flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] active:opacity-60 transition-colors rounded-none"
              aria-label={t.searchGlobalAria}
            >
              <Search className="w-[18px] h-[18px] stroke-[1.6]" />
            </button>
          )}
          <ThemeToggle size="sm" />
          <LanguageSwitcher size="sm" ghost />
          {showAdmin && (
            <Link
              href="/m/dashboard"
              aria-label={t.navAdmin}
              className="w-12 h-12 flex items-center justify-center text-[var(--yh-muted)]/80 hover:text-[var(--yh-text)] active:opacity-60 transition-colors rounded-none"
            >
              <PenLine className="w-[17px] h-[17px] stroke-[1.6]" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
