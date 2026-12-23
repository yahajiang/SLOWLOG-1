"use client";

import { Search } from "lucide-react";
import { useLang } from "@/lib/lang-context";

// 全局搜索入口按钮（client）：dispatch 事件由根布局的 SearchPanel 监听。
// 供 server 组件页面（如标签聚合页）使用——server 组件不能直接传 onClick。
export function SearchButton({ showHint = false }: { showHint?: boolean }) {
  const { t } = useLang();
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("sl-open-search"))}
      className={`${showHint ? "px-2.5 gap-2" : "w-12"} h-12 flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] active:opacity-60 transition-colors duration-[var(--duration-fast)] rounded-none`}
      aria-label={t.searchGlobalAria}
      title={t.searchGlobalTitle}
    >
      <Search className="w-[16px] h-[16px] stroke-[1.6]" />
      {showHint && (
        <span className="hidden lg:inline mono text-[10px] tracking-[0.1em] text-[var(--yh-muted)]/70">
          ⌘K
        </span>
      )}
    </button>
  );
}
