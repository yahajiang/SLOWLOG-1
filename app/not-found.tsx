"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { pickTagline } from "@/lib/taglines";

// 404：幽灵数字 + 歪印 + 双语；「随机一篇」给一条探索出口。
export default function NotFound() {
  const { t, lang } = useLang();
  const router = useRouter();
  const path = usePathname();
  const [tagline, setTagline] = useState(t.footerTagline);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTagline(pickTagline(lang));
  }, [lang]);

  async function goRandom() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch("/api/posts?status=published");
      const j = await r.json();
      const list = Array.isArray(j) ? j : j.posts || [];
      if (!list.length) throw new Error("empty");
      const p = list[Math.floor(Math.random() * list.length)];
      router.push(`/posts/${p.id}`);
    } catch {
      router.push("/archive");
    }
  }

  return (
    <div className="min-h-screen bg-[var(--yh-bg)] flex items-center justify-center p-6 relative overflow-hidden">
      {/* 纸纹 + 装订线：与加载/错误/登录同语言 */}
      <div className="paper-grain" aria-hidden />
      <span aria-hidden className="tick tick-tl" />
      <span aria-hidden className="tick tick-tr" />
      <span aria-hidden className="tick tick-bl" />
      <span aria-hidden className="tick tick-br" />

      <div className="relative w-full max-w-md text-center flex flex-col items-center animate-[fadeInUp_0.5s_var(--ease-out)_both]">
        {/* 静态压印页码 404 */}
        <div className="relative select-none" aria-hidden>
          <p className="serif text-[104px] sm:text-[124px] leading-none font-normal tracking-[0.06em] text-[var(--yh-muted)]/28">
            404
          </p>
        </div>

        <h1 className="serif text-[28px] font-semibold tracking-tight mt-4">{t.nfHeadline}</h1>
        <p className="text-[14px] text-[var(--yh-muted)] mt-3 leading-[1.8] max-w-xs">{t.nfHint}</p>
        {path && path !== "/" && (
          <p className="mono text-[11px] text-[var(--yh-muted)]/75 mt-2.5 max-w-xs break-all">
            {t.nfLookedFor(
              (() => {
                try { return decodeURIComponent(path); } catch { return path; }
              })()
            )}
          </p>
        )}

        <div className="flex items-center gap-6 flex-wrap justify-center mt-9">
          <Link
            href="/"
            className="px-6 py-2.5 bg-[var(--yh-text)] text-[var(--yh-bg)] mono text-[11px] tracking-[0.16em] uppercase hover:bg-[var(--yh-accent)] transition-colors min-h-[48px] inline-flex items-center"
          >
            {t.notFoundBack}
          </Link>
          <Link
            href="/archive"
            className="mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] underline underline-offset-4 decoration-[var(--yh-border)] hover:decoration-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center"
          >
            {t.nfArchive}
          </Link>
        </div>

        <button
          type="button"
          onClick={goRandom}
          disabled={busy}
          className="mt-4 mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-accent)] transition-colors disabled:opacity-50 min-h-[48px] inline-flex items-center"
        >
          ↻ {t.nfRandom}
        </button>

        <p className="serif italic text-[14px] text-[var(--yh-muted)]/60 mt-10">{tagline}</p>
      </div>
    </div>
  );
}
