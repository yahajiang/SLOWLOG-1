"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 视口入场：已在首屏视口内的卡片直接静默呈现（零闪烁/跳动）；
 * 仅下方滚动进入视口的新卡片播放极轻柔的 6px 浮入。
 */
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // 首帧默认为 instant（SSR/首屏直出不闪烁）；挂载后只对视口下方的元素延迟揭示
  const [state, setState] = useState<"instant" | "0" | "1">("instant");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rect = el.getBoundingClientRect();
    // 已经在首屏可见区域内：保持静止，不做重播跳动
    if (rect.top < window.innerHeight * 0.96) return;

    setState("0");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setState("1");
            io.disconnect();
            break;
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      data-reveal={state}
      style={state === "1" && delay ? { transitionDelay: `${Math.min(delay, 180)}ms` } : undefined}
    >
      {children}
    </div>
  );
}
