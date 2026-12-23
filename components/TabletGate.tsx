"use client";

/**
 * 平板访客一次性引导（桌面树挂载）：
 * 视口 768–1366 且粗指针（触屏）、无 view 偏好 cookie → 种 view=tablet 并转 /t。
 * sessionStorage 防循环（cookie 写入失败的私有模式兜底）；/m、/t、后台不干预。
 */
import { useEffect } from "react";

export function TabletGate() {
  useEffect(() => {
    try {
      const p = window.location.pathname;
      if (p.startsWith("/m") || p.startsWith("/t") || p.startsWith("/api") || p.startsWith("/dashboard")) return;
      // 仅对存在 /t 对应路由的页面生效（避免把 /login、/tag/*、/privacy 重定向到不存在的 /t/* 导致 404）
      const supported = p === "/" || p === "/archive" || p.startsWith("/posts/");
      if (!supported) return;
      if (document.cookie.includes("view=")) return;
      if (window.sessionStorage.getItem("tl-gated")) return;
      if (!window.matchMedia("(min-width: 768px) and (max-width: 1366px) and (pointer: coarse)").matches) return;
      document.cookie = "view=tablet; path=/; max-age=31536000; samesite=lax";
      window.sessionStorage.setItem("tl-gated", "1");
      const target = (p === "/" ? "/t" : "/t" + p) + window.location.search + window.location.hash;
      window.location.replace(target);
    } catch {}
  }, []);
  return null;
}
