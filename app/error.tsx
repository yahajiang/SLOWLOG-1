"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { pickTagline } from "@/lib/taglines";

// 出错边界：断线母题 + 歪印 + 错误摘要；纸纹/装订线与过场页同语言。
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t, lang } = useLang();
  const zh = lang === "zh";
  const [tagline, setTagline] = useState(t.footerTagline);
  useEffect(() => {
    setTagline(pickTagline(lang));
  }, [lang]);
  useEffect(() => {
    console.error("App error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[var(--yh-bg)] flex items-center justify-center p-6 relative overflow-hidden">
      <div className="paper-grain" aria-hidden />
      <span aria-hidden className="tick tick-tl" />
      <span aria-hidden className="tick tick-tr" />
      <span aria-hidden className="tick tick-bl" />
      <span aria-hidden className="tick tick-br" />

      <div className="relative w-full max-w-lg text-center flex flex-col items-center animate-[fadeInUp_0.5s_var(--ease-out)_both]">
        <div className="flex items-center gap-3 w-full max-w-xs mb-8" aria-hidden>
          <span className="flex-1 h-px bg-[var(--yh-border)]" />
          <span className="w-2 h-2 rotate-45 border border-[var(--dash-danger)] bg-[var(--dash-danger-soft)]" />
          <span className="flex-1 h-px bg-[var(--yh-border)]" />
        </div>

        <h1 className="serif text-[30px] font-semibold tracking-tight">{t.errorTitle}</h1>
        <p className="text-[14px] text-[var(--yh-muted)] mt-3 leading-[1.8] max-w-sm">
          {error.message || (zh ? "发生了未知错误，请稍后重试。" : "An unknown error occurred. Please try again in a moment.")}
        </p>
        {error.digest && (
          <p className="mono text-[10px] tracking-[0.22em] uppercase text-[var(--yh-muted)]/60 mt-3">ERR · {error.digest}</p>
        )}

        <div className="flex items-center gap-6 flex-wrap justify-center mt-9">
          <button
            type="button"
            onClick={reset}
            className="px-6 py-2.5 bg-[var(--yh-text)] text-[var(--yh-bg)] mono text-[11px] tracking-[0.16em] uppercase hover:bg-[var(--yh-accent)] transition-colors min-h-[48px]"
          >
            {t.errorRetry}
          </button>
          <Link
            href="/"
            className="mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] underline underline-offset-4 decoration-[var(--yh-border)] hover:decoration-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center"
          >
            {t.notFoundBack}
          </Link>
        </div>

        <p className="serif italic text-[14px] text-[var(--yh-muted)]/60 mt-12">{tagline}</p>
      </div>
    </div>
  );
}
