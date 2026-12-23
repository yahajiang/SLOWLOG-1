"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { useSiteSettings } from "@/lib/settings-context";
import { pickTagline } from "@/lib/taglines";

/**
 * 全站导航过场骨架（纸纹 + 装订线 + 暗色友好扫光骨架，与欢迎幕/错误页同语言）。
 * 仅允许挂载在永不 notFound 的列表组（(shell)）。
 */
export default function LoadingShell() {
  const { t, lang } = useLang();
  const settings = useSiteSettings();
  const [tagline, setTagline] = useState(t.footerTagline);
  useEffect(() => {
    setTagline(pickTagline(lang));
  }, [lang]);

  const sk =
    "overflow-hidden relative after:absolute after:inset-0 after:content-[''] after:animate-[shimmer_1.8s_var(--ease-in-out)_infinite] after:bg-[linear-gradient(90deg,transparent_0%,var(--shimmer-sheen)_50%,transparent_100%)] after:bg-[length:200%_100%]";
  const siteName = settings.siteName || "慢日志";
  const siteNameEn = settings.siteNameEn || "SLOWLOG";

  return (
    <div role="status" aria-label={t.loading} className="min-h-screen bg-[var(--yh-bg)] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="paper-grain" aria-hidden />
      <span aria-hidden className="tick tick-tl" />
      <span aria-hidden className="tick tick-tr" />
      <span aria-hidden className="tick tick-bl" />
      <span aria-hidden className="tick tick-br" />

      <div className="w-full max-w-md mx-auto flex flex-col items-center gap-10 relative">
        <div className="flex flex-col items-center gap-4 animate-[fadeIn_0.5s_var(--ease-out)_both]">
          <span className="w-10 h-10 rounded-full bg-[var(--yh-text)] text-[var(--yh-bg)] flex items-center justify-center serif italic text-[15px]">
            S
          </span>
          <span className="mono text-[11px] tracking-[0.2em] uppercase text-[var(--yh-muted)]">
            {siteName} · {siteNameEn}
          </span>
        </div>

        <div className="w-full border-t border-b border-[var(--yh-border)]/70 py-8 animate-[fadeInUp_0.55s_var(--ease-out)_both] [animation-delay:80ms]">
          <div className={`w-full aspect-[16/8] bg-[var(--yh-border)]/35 mb-6 ${sk}`} />
          <div className="space-y-4">
            <div className={`h-[10px] w-full bg-[var(--yh-border)]/50 ${sk}`} />
            <div className={`h-[10px] w-4/5 bg-[var(--yh-border)]/35 ${sk} after:[animation-delay:180ms]`} />
            <div className={`h-[10px] w-1/2 bg-[var(--yh-border)]/25 ${sk} after:[animation-delay:360ms]`} />
          </div>
          <div className="mt-8 flex items-center justify-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--yh-accent)] motion-breath" />
            <p className="mono text-[11px] tracking-[0.18em] uppercase text-[var(--yh-muted)]">{t.loading}</p>
          </div>
        </div>

        <p className="serif italic text-[14px] text-[var(--yh-muted)]/70 animate-[fadeIn_0.6s_var(--ease-out)_both] [animation-delay:200ms]">
          {tagline}
        </p>
      </div>
    </div>
  );
}
