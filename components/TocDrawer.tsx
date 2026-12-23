"use client";

/**
 * 目录抽屉（共享）：移动端 MPost 与平板树 /t 共用。
 * 自 MPost.MTOC 泛化——FAB（48×48 + 计数角标）+ 底部抽屉（sheet-in/out）
 * + 背景滚动锁 + 当前项滚入视野 + 48px 触控行 + 进度条。
 *
 * createPortal 到 body：页面根的入场动画（pageIn）会残留 transform，
 * 使祖先成为 position:fixed 的包含块——门户挂载让 FAB/抽屉永远相对视口。
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { List } from "lucide-react";
import { useLang } from "@/lib/lang-context";
import { useScrollSpy } from "@/lib/hooks/use-scroll-spy";

export function TocDrawer({
  headings,
  offsetPx = 64,
  hideOnLg = false,
}: {
  headings: { id: string; text: string }[];
  offsetPx?: number;
  /** ≥lg 时隐藏 FAB——与桌面侧栏目录互斥（portal 内容不受外层 CSS 影响，需自带断点） */
  hideOnLg?: boolean;
}) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [isLg, setIsLg] = useState(false);
  useEffect(() => {
    if (!hideOnLg) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsLg(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [hideOnLg]);
  const { t } = useLang();
  const { activeIdx, progress, scrollToHeading } = useScrollSpy(headings, {
    offsetPx,
    enabled: !hideOnLg || !isLg,
  });
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => setMounted(true), []);

  // P2-11：退场定时器需可清理，避免抽屉卸载后仍 setState
  const closeTimerRef = useRef<number | null>(null);
  const requestClose = useCallback(() => {
    setClosing(true);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      closeTimerRef.current = null;
    }, 200);
  }, []);
  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    },
    []
  );

  // 抽屉打开时锁背景滚动 + 把当前项滚进列表视野
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (!list) return;
    const item = list.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    item?.scrollIntoView({ block: "nearest" });
  }, [open, activeIdx]);

  if (!mounted || headings.length === 0) return null;

  return createPortal(
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${hideOnLg ? "lg:hidden " : ""}fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] right-4 z-40 w-12 h-12 glass-surface text-[var(--yh-text)] border rounded-none flex items-center justify-center active:opacity-60 transition-opacity`}
        aria-label="TOC"
        hidden={open}
      >
        <List className="w-[18px] h-[18px] stroke-[1.6]" />
      </button>
      {open && (
        <div className={`fixed inset-0 z-50 bg-black/30 backdrop-blur-md ${closing ? "mask-out" : "mask-in"}`} onClick={requestClose}>
          <div
            className={`absolute bottom-0 inset-x-0 glass-dialog rounded-none border-t max-h-[75vh] flex flex-col pb-[env(safe-area-inset-bottom)] ${closing ? "sheet-out" : "sheet-in"}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-[var(--yh-border)]/60">
              <p className="mono text-[11px] font-medium tracking-[0.18em] uppercase text-[var(--yh-muted)]">
                {t.onThisPage} · {Math.round(progress * 100)}%
              </p>
              <button
                type="button"
                onClick={requestClose}
                className="mono text-[11px] tracking-[0.14em] uppercase px-2 text-[var(--yh-muted)] hover:text-[var(--yh-text)] active:opacity-60 transition-colors min-h-[48px] inline-flex items-center"
              >
                {t.collapseThoughts}
              </button>
            </div>

            <div className="h-[2px] bg-[var(--yh-border)]/50 overflow-hidden">
              <div
                className="h-full origin-left bg-[var(--yh-accent)]"
                style={{
                  transform: `scaleX(${progress})`,
                  transition: "transform 160ms linear",
                }}
              />
            </div>

            <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 pb-6 space-y-0.5">
              {headings.map((h, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <a
                    key={h.id || `heading-${idx}`}
                    data-idx={idx}
                    href={`#${h.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      requestClose();
                      setTimeout(() => scrollToHeading(h.id), 220);
                    }}
                    className={`flex items-center gap-3 text-[14.5px] leading-snug py-3 px-2 rounded-none min-h-[48px] transition-colors active:opacity-60 ${
                      isActive
                        ? "text-[var(--yh-text)] font-medium border-l-2 border-[var(--yh-accent)] pl-3"
                        : "text-[var(--yh-muted)] hover:text-[var(--yh-text)] border-l-2 border-transparent pl-3"
                    }`}
                  >
                    {h.text}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
