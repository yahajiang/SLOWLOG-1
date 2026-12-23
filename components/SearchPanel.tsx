"use client";

import { Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useLang } from "@/lib/lang-context";
import { mdInSiteTz } from "@/lib/relative-time";

// 全局搜索面板（v0.3 蓝图 Chapter 01 实现）：
// `/` 或 ⌘K 唤起，Esc/遮罩/路由跳转关闭；结果按 文章/分类/随想 分组，
// 命中片段 mark 高亮，↑↓ 循环导航（左侧品牌色边线），Enter 打开。
// 索引来自 /api/search-index（运行时生成 + CDN 缓存），内存检索零依赖。
type IndexPost = { id: string; title: string; titleEn: string; excerpt: string; category: string; tags: string[]; date: string; readTime: string; body: string; py?: string; abbr?: string };
type IndexThought = { id: string; text: string; date: string; py?: string; abbr?: string };
type IndexCat = { name: string; count: number; py?: string; abbr?: string };
type IndexData = { v: number; posts: IndexPost[]; thoughts: IndexThought[]; categories: IndexCat[]; offline?: boolean };
type Row = { key: string; group: string; title: string; meta: string; kind: "post" | "cat" | "thought"; href: string; matchText: string };

export function SearchPanel() {
  const { t, lang } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<IndexData | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef<IndexData | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const openPanel = useCallback(() => {
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);

  // P2-11：关闭动画定时器需可清理，避免卸载后仍 setState
  const closeTimerRef = useRef<number | null>(null);
  const requestClose = useCallback(() => {
    setClosing(true);
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      setClosing(false);
      setQuery("");
      closeTimerRef.current = null;
      prevFocusRef.current?.focus?.();
      prevFocusRef.current = null;
    }, 200);
  }, []);
  useEffect(
    () => () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    },
    []
  );

  // 打开时懒加载索引（只取一次，之后用内存）
  useEffect(() => {
    if (!open || indexRef.current) return;
    // P2-10：补 res.ok 判定与 AbortController。旧实现只靠 catch 兜底：
    // 接口返回 5xx/HTML 时 r.json() 抛错被静默吞掉，面板停在"无结果"而非报错；
    // 且组件卸载后仍会 setIndex/setLoading。
    const ctrl = new AbortController();
    setLoading(true);
    fetch("/api/search-index", { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: IndexData) => { indexRef.current = d; setIndex(d); })
      .catch((e: any) => {
        if (e?.name === "AbortError") return;
        setIndex({ v: 1, posts: [], thoughts: [], categories: [], offline: true });
      })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [open]);

  // 全局快捷键：/ 与 ⌘K 唤起（输入框聚焦时 / 不触发），Esc 关闭
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable;
      if (e.key === "Escape") { if (open) requestClose(); return; }
      if (typing) return;
      if (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        openPanel();
      }
    }
    const onOpen = () => openPanel();
    window.addEventListener("keydown", onKey);
    window.addEventListener("sl-open-search", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("sl-open-search", onOpen); };
  }, [open, openPanel, requestClose]);

  // 打开时锁定背景滚动，防止底层页面随滚轮滑动
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // 键盘上下移动时自动将当前选中项滚进可视区
  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  // 路由跳转立即收起（已在导航中，无需退场）
  useEffect(() => { setOpen(false); setClosing(false); setQuery(""); }, [pathname]);

  const isMobileTree = pathname.startsWith("/m");
  const isTabletTree = pathname.startsWith("/t");
  const treePrefix = isMobileTree ? "/m" : isTabletTree ? "/t" : "";

  // 检索：子串 + 简单评分（标题 3 > 标签 2.5 > 摘要 1.5 > 正文 0.5），零依赖
  // 拼音支持：query 为纯英文字母时，同时匹配索引里的全拼（sheji）与首字母（sj）
  const rows = useMemo<Row[]>(() => {
    if (!index) return [];
    const q = query.trim().toLowerCase();
    const out: Row[] = [];
    const zh = lang === "zh";
    const isAlphaQ = /^[a-z]+$/.test(q);
    const pyHit = (py: string | undefined, abbr: string | undefined) =>
      isAlphaQ && !!q && ((py || "").includes(q) || (abbr || "").startsWith(q));
    if (!q) {
      for (const p of index.posts.slice(0, 6)) {
        out.push({
          key: "p" + p.id,
          group: zh ? "近期" : "Recent",
          title: zh ? p.title : p.titleEn || p.title,
          meta: p.date,
          kind: "post",
          href: `${treePrefix}/posts/${p.id}`,
          matchText: p.title,
        });
      }
      return out;
    }
    const scored: { r: Row; s: number }[] = [];
    for (const p of index.posts) {
      const title = zh ? p.title : p.titleEn || p.title;
      const ex = p.excerpt, body = p.body;
      let s = -1;
      if (p.title.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q)) s = 30;
      else if (pyHit(p.py, p.abbr)) s = 28;
      else if (p.tags.some((x) => x.toLowerCase().includes(q))) s = 25;
      else if (p.category.toLowerCase().includes(q) || pyHit((p.py || "").split(" ")[1], (p.abbr || "").split(" ")[1])) s = 20;
      else if (ex.toLowerCase().includes(q)) s = 15;
      else if (body.toLowerCase().includes(q)) s = 10;
      if (s < 0) continue;
      if (body.toLowerCase().indexOf(q) >= 0 && s === 10) s += Math.max(0, 6 - body.toLowerCase().indexOf(q) / 4000);
      scored.push({ s, r: { key: "p" + p.id, group: zh ? "文章" : "Posts", title, meta: p.date + (p.readTime ? " · " + p.readTime : ""), kind: "post", href: `${treePrefix}/posts/${p.id}`, matchText: title } });
    }
    // 分类中文标签 + 硬编码拼音（映射固定 5 条，零运行时成本）
    const CAT_ZH: Record<string, string> = { Design: "设计", Build: "开发", Lab: "实验", Found: "发现", Log: "记录" };
    const CAT_PY: Record<string, string> = { Design: "sheji", Build: "kaifa", Lab: "shiyan", Found: "faxian", Log: "jilu" };
    const CAT_ABBR: Record<string, string> = { Design: "sj", Build: "kf", Lab: "sy", Found: "fx", Log: "jl" };
    for (const c of index.categories) {
      const zhLabel = CAT_ZH[c.name] || "";
      const zhHit = zhLabel.includes(q) || (CAT_PY[c.name] || "").includes(q) || (CAT_ABBR[c.name] || "").startsWith(q);
      if (c.name.toLowerCase().includes(q) || zhHit || pyHit(c.py, c.abbr)) {
        const catHref = isMobileTree ? "/m/archive" : `${treePrefix}/archive?category=${encodeURIComponent(c.name)}`;
        scored.push({ s: 18, r: { key: "c" + c.name, group: zh ? "分类" : "Categories", title: zhLabel ? `${zhLabel} · ${c.name}` : c.name, meta: c.count + (zh ? " 篇" : " posts"), kind: "cat", href: catHref, matchText: c.name } });
      }
    }
    for (const n of index.thoughts) {
      if (n.text.toLowerCase().includes(q) || pyHit(n.py, n.abbr)) {
        scored.push({ s: 8, r: { key: "t" + n.id, group: zh ? "随想" : "Thoughts", title: n.text, meta: mdInSiteTz(n.date), kind: "thought", href: `${treePrefix || ""}/#thoughts`, matchText: n.text } });
      }
    }
    scored.sort((a, b) => b.s - a.s);
    for (const { r } of scored.slice(0, 14)) out.push(r);
    return out;
  }, [index, query, lang, treePrefix, isMobileTree]);

  // 分组渲染辅助：相邻同组插入组标
  useEffect(() => { setActive(0); }, [query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (rows.length ? (i + 1) % rows.length : 0)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (rows.length ? (i - 1 + rows.length) % rows.length : 0)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      const r = rows[active];
      if (r) { setOpen(false); router.push(r.href); }
    }
  };

  function highlight(text: string, q: string) {
    if (!q) return text;
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return text;
    return (<>
      {text.slice(0, i)}
      <mark style={{ background: "color-mix(in oklab, var(--yh-accent) 18%, transparent)", color: "var(--yh-text)", padding: "0 2px" }}>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>);
  }

  if (!open) return null;

  let lastGroup = "";
  const rendered: React.ReactNode[] = [];
  rows.forEach((r, i) => {
    if (r.group !== lastGroup) {
      lastGroup = r.group;
      rendered.push(<div key={"g" + i} className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]/75 px-5 pt-4 pb-1.5">{r.group}</div>);
    }
    rendered.push(
      <div
        key={r.key}
        id={`sp-opt-${i}`}
        role="option"
        aria-selected={i === active}
        data-active={i === active || undefined}
        onClick={() => { setOpen(false); router.push(r.href); }}
        onMouseEnter={() => setActive(i)}
        className="sp-item min-h-[48px] flex items-center gap-3 px-5 py-2.5 cursor-pointer transition-colors duration-[var(--duration-fast)]"
        style={{
          borderLeft: i === active ? "2px solid var(--yh-accent)" : "2px solid transparent",
          background: i === active ? "color-mix(in oklab, var(--yh-border) 32%, transparent)" : "transparent",
        }}
      >
        <span className="text-[14px] text-[var(--yh-text)] truncate">{highlight(r.title, query.trim())}</span>
        <span className="ml-auto mono text-[10px] tabular-nums text-[var(--yh-muted)]/80 whitespace-nowrap">{r.meta}</span>
      </div>
    );
  });

  const qEmpty = query.trim() !== "" && rows.length === 0;

  return (
    <div
      className={closing ? "mask-out" : "mask-in"}
      onClick={requestClose}
      style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(20,17,13,.30)", WebkitBackdropFilter: "blur(10px)", backdropFilter: "blur(10px)", display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: "12vh" }}
      role="dialog"
      aria-modal="true"
      aria-label={t.searchGlobalAria}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`glass-dialog border ${closing ? "panel-out" : "panel-in"}`}
        style={{ width: 560, maxWidth: "92%", overflow: "hidden" }}
      >
        <div className="flex items-center gap-3 pl-5 pr-2 py-2 border-b border-[var(--yh-border)]/80">
          <Search className="w-4 h-4 text-[var(--yh-muted)] shrink-0 stroke-[1.6]" aria-hidden />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            role="combobox"
            aria-expanded={rows.length > 0}
            aria-controls="sp-listbox"
            aria-activedescendant={rows[active] ? `sp-opt-${active}` : undefined}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={lang === "zh" ? "搜索文章、分类、随想…" : "Search posts, categories, thoughts…"}
            spellCheck={false}
            className="flex-1 min-h-[44px] border-none outline-none bg-transparent text-[15px] text-[var(--yh-text)] caret-[var(--yh-accent)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); inputRef.current?.focus(); }}
              className="w-10 h-10 inline-flex items-center justify-center text-[var(--yh-muted)] hover:text-[var(--yh-text)] transition-colors"
              aria-label={lang === "zh" ? "清空关键词" : "Clear search"}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={requestClose}
            className="mono text-[10px] tracking-[0.12em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] px-3 min-h-[44px] inline-flex items-center transition-colors"
            aria-label={lang === "zh" ? "关闭搜索" : "Close search"}
          >
            Esc
          </button>
        </div>
        <div ref={listRef} id="sp-listbox" role="listbox" style={{ maxHeight: 360, overflowY: "auto", minHeight: 120 }} className="pb-2">
          {loading && <div className="px-5 py-8 text-center text-[12px] text-[var(--yh-muted)]">{lang === "zh" ? "索引加载中…" : "Loading index…"}</div>}
          {!loading && index?.offline && <div className="px-5 py-8 text-center text-[12px] text-[var(--yh-muted)]">{lang === "zh" ? "索引暂不可用，稍后再试" : "Index unavailable, try later"}</div>}
          {!loading && rendered}
          {!loading && qEmpty && (
            <div className="px-6 py-10 text-center">
              <p className="text-[13px] text-[var(--yh-text)]">
                {lang === "zh" ? `没有找到「${query.trim()}」相关内容` : `Nothing found for “${query.trim()}”`}
              </p>
              <p className="text-[12px] text-[var(--yh-muted)] mt-1.5">
                {lang === "zh" ? "换一个更短的关键词试试" : "Try a shorter keyword"}
              </p>
            </div>
          )}
        </div>
        <div className="hidden sm:flex mono items-center gap-4 px-5 py-2.5 border-t border-[var(--yh-border)]/70 text-[10px] text-[var(--yh-muted)]/80">
          <span>↑↓ {lang === "zh" ? "选择" : "Navigate"}</span>
          <span>Enter {lang === "zh" ? "打开" : "Open"}</span>
          <span>Esc {lang === "zh" ? "关闭" : "Close"}</span>
        </div>
      </div>
    </div>
  );
}
