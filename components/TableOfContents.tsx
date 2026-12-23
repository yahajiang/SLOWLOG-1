"use client";

import React, { useEffect, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { useScrollSpy } from "@/lib/hooks/use-scroll-spy";

export function TableOfContents({
  headings,
  readMinutes: _readMinutes,
}: {
  headings: { id: string; text: string }[];
  readMinutes?: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const [isLg, setIsLg] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLg(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const { t } = useLang();
  const { activeId, progress, railProgress, scrollToHeading } = useScrollSpy(headings, { enabled: isLg });

  if (headings.length === 0) return null;
  const pct = Math.round(progress * 100);

  return (
    <aside className="hidden lg:block w-[240px] shrink-0">
      <div className="sticky top-[92px] py-1">
        {/* 无框轻排印标题行 */}
        <div className="flex items-baseline justify-between mb-4">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mono text-[10px] font-medium tracking-[0.2em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] flex items-center gap-1.5"
          >
            {t.onThisPage}
            <span
              aria-hidden
              className="inline-block transition-transform duration-[250ms] ease-[var(--ease-out)]"
              style={{ transform: expanded ? "rotate(0deg)" : "rotate(-90deg)" }}
            >
              ▾
            </span>
          </button>
          <span className="mono text-[10px] tabular-nums text-[var(--yh-muted)]/65">
            {pct}%
          </span>
        </div>

        {/* 轻细竖轨目录列表：CSS Grid 丝滑折展，消除 max-height 与位移冲突 */}
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-[220ms] ease-[var(--ease-out)] ${
            expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <nav className="relative pl-4 max-h-[65vh] overflow-y-auto">
              <span aria-hidden className="absolute left-0 top-1 bottom-1 w-px bg-[var(--yh-border)]/75" />
              <span
                aria-hidden
                className="absolute left-0 top-1 bottom-1 w-px bg-[var(--yh-accent)] origin-top"
                style={{ transform: `scaleY(${railProgress})`, transition: "transform var(--duration-exit) var(--ease-out)" }}
              />
              <ul className="space-y-0.5" role="list">
                {headings.map((h, idx) => {
                  const isActive = activeId === h.id;
                  return (
                    <li key={h.id || `heading-${idx}`}>
                      <a
                        href={`#${h.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToHeading(h.id);
                        }}
                        aria-current={isActive ? "true" : undefined}
                        className={`block py-1.5 text-[12.5px] leading-[1.55] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-out)] ${
                          isActive
                            ? "text-[var(--yh-text)] font-medium"
                            : "text-[var(--yh-muted)]/80 hover:text-[var(--yh-text)]"
                        }`}
                      >
                        <span className="line-clamp-2">{h.text}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </aside>
  );
}
