"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Download, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";

type LightboxItem = { src: string; alt: string };

const BTN =
  "min-h-[48px] min-w-[44px] px-2.5 inline-flex items-center justify-center rounded-none transition-colors duration-[var(--duration-fast)] hover:bg-white/10 active:opacity-60";

export function Lightbox() {
  const [items, setItems] = useState<LightboxItem[]>([]);
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [closing, setClosing] = useState(false);

  const closeTimerRef = useRef<number | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const current = items[index] ?? null;
  const open = items.length > 0 && !!current;

  const close = useCallback(() => {
    setClosing(true);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setItems([]);
      setIndex(0);
      setScale(1);
      setRotation(0);
      setClosing(false);
      closeTimerRef.current = null;
      prevFocusRef.current?.focus?.();
      prevFocusRef.current = null;
    }, 200);
  }, []);

  const step = useCallback((dir: number) => {
    setIndex((i) => (items.length ? (i + dir + items.length) % items.length : 0));
    setScale(1);
    setRotation(0);
  }, [items.length]);

  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    },
    []
  );

  // 点击正文图片打开画廊灯箱，自动收集同篇所有图片支持 ←/→ 翻阅
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      const article = target.closest("article");
      if (target.tagName === "IMG" && article) {
        const clicked = target as HTMLImageElement;
        const allImgs = Array.from(article.querySelectorAll<HTMLImageElement>("img")).filter((im) => !!im.src);
        const list = allImgs.map((im) => ({ src: im.src, alt: im.alt || im.title || "" }));
        const idx = Math.max(0, allImgs.indexOf(clicked));
        prevFocusRef.current = document.activeElement as HTMLElement | null;
        setItems(list.length ? list : [{ src: clicked.src, alt: clicked.alt || "" }]);
        setIndex(idx);
        setScale(1);
        setRotation(0);
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  // 打开期间锁定背景滚动
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // 键盘控制仅在灯箱打开时注册
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft" && items.length > 1) { e.preventDefault(); step(-1); }
      else if (e.key === "ArrowRight" && items.length > 1) { e.preventDefault(); step(1); }
      else if (e.key === "+" || e.key === "=") setScale((s) => Math.min(s + 0.25, 3));
      else if (e.key === "-") setScale((s) => Math.max(s - 0.25, 0.5));
      else if (e.key === "r" || e.key === "R") setRotation((r) => r + 90);
      else if (e.key === "0") { setScale(1); setRotation(0); }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, items.length, close, step]);

  if (!open || !current) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.alt || "Image viewer"}
      className={`fixed inset-0 z-[100] flex flex-col ${closing ? "lightbox-out" : "lightbox-in"}`}
      style={{ backgroundColor: "rgba(15, 13, 10, 0.86)", WebkitBackdropFilter: "blur(24px) saturate(130%)", backdropFilter: "blur(24px) saturate(130%)" }}
      onClick={close}
    >
      {/* 顶部极简深墨工具栏 */}
      <div
        className="flex items-center justify-between px-4 sm:px-6 h-14 border-b shrink-0"
        style={{ borderColor: "rgba(255,255,255,0.08)", color: "#e8e4dc" }}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="mono text-[11px] tracking-[0.16em] tabular-nums opacity-75">
          {items.length > 1
            ? `${String(index + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`
            : `${Math.round(scale * 100)}%`}
        </span>

        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(s - 0.25, 0.5))}
            className={BTN}
            title="Zoom out (-)"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4 stroke-[1.6]" />
          </button>
          <button
            type="button"
            onClick={() => { setScale(1); setRotation(0); }}
            className={`${BTN} mono text-[11px] tracking-[0.1em]`}
            title="Reset (0)"
            aria-label="Reset zoom"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(s + 0.25, 3))}
            className={BTN}
            title="Zoom in (+)"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4 stroke-[1.6]" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => r + 90)}
            className={BTN}
            title="Rotate (R)"
            aria-label="Rotate"
          >
            <RotateCw className="w-4 h-4 stroke-[1.6]" />
          </button>
          <a
            href={current.src}
            download
            className={BTN}
            title="Download"
            aria-label="Download image"
          >
            <Download className="w-4 h-4 stroke-[1.6]" />
          </a>
          <span aria-hidden className="w-px h-4 mx-1" style={{ backgroundColor: "rgba(255,255,255,0.12)" }} />
          <button
            type="button"
            onClick={close}
            className={BTN}
            title="Close (Esc)"
            aria-label="Close"
          >
            <X className="w-4 h-4 stroke-[1.6]" />
          </button>
        </div>
      </div>

      {/* 主画布区 */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center p-4 sm:p-10">
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); step(-1); }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center rounded-none hover:bg-white/10 active:opacity-60 transition-colors z-10"
              style={{ color: "#e8e4dc" }}
              aria-label="Previous image"
            >
              <ChevronLeft className="w-5 h-5 stroke-[1.6]" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); step(1); }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center rounded-none hover:bg-white/10 active:opacity-60 transition-colors z-10"
              style={{ color: "#e8e4dc" }}
              aria-label="Next image"
            >
              <ChevronRight className="w-5 h-5 stroke-[1.6]" />
            </button>
          </>
        )}

        <img
          src={current.src}
          alt={current.alt}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setScale((s) => (s > 1 ? 1 : 1.8));
          }}
          className={`max-w-full max-h-full object-contain rounded-none select-none transition-transform duration-[var(--duration-normal)] ease-[var(--ease-out)] ${scale > 1 ? "cursor-zoom-out" : "cursor-zoom-in"}`}
          style={{ transform: `scale(${scale}) rotate(${rotation}deg)` }}
        />
      </div>

      {/* 底部图注 */}
      {current.alt && (
        <div
          className="px-6 py-4 text-center shrink-0 border-t"
          style={{ borderColor: "rgba(255,255,255,0.08)" }}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="serif italic text-[13.5px] max-w-2xl mx-auto" style={{ color: "#b6afa5" }}>
            {current.alt}
          </p>
        </div>
      )}
    </div>,
    document.body
  );
}
