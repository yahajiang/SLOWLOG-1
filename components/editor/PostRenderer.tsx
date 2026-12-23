"use client";
import React from "react";
import { Check, Copy } from "lucide-react";
import type { PageConfig } from "@/lib/page-config";
import { slugifyHeading, dedupeHeadingId } from "@/lib/headings";
import { safeColor, safeHref, safeImgSrc } from "@/lib/page-config";
import { useLang } from "@/lib/lang-context";

function renderInline(node: any, idx: number): React.ReactNode {
  if (node.type === "text") {
    let el: React.ReactNode = node.text;
    const marks = node.marks || [];
    for (const m of marks) {
      if (m.type === "bold") el = <strong key={idx + "-b"} className="font-semibold text-[var(--yh-text)]">{el}</strong>;
      if (m.type === "italic") el = <em key={idx + "-i"}>{el}</em>;
      if (m.type === "code") {
        el = (
          <code
            key={idx + "-c"}
            className="mono text-[0.86em] px-[6px] py-[2px] mx-[1px] rounded-none bg-[var(--yh-border)]/45 text-[var(--yh-text)] align-baseline"
          >
            {el}
          </code>
        );
      }
      if (m.type === "underline") el = <u key={idx + "-u"} className="underline-offset-4 decoration-[var(--yh-border)]">{el}</u>;
      if (m.type === "strike") el = <s key={idx + "-s"} className="opacity-60">{el}</s>;
      if (m.type === "textStyle") {
        const c = safeColor(m.attrs?.color);
        if (c) el = <span key={idx + "-t"} style={{ color: c }}>{el}</span>;
      }
      if (m.type === "highlight") {
        const hc = safeColor(m.attrs?.color);
        el = hc ? (
          <mark key={idx + "-h"} style={{ backgroundColor: hc, padding: "0 2px" }}>{el}</mark>
        ) : (
          <mark key={idx + "-h"} style={{ backgroundColor: "color-mix(in oklab, var(--yh-accent) 18%, transparent)", color: "inherit", padding: "0 2px" }}>{el}</mark>
        );
      }
      if (m.type === "link") {
        const href = safeHref(m.attrs?.href) ?? "#";
        const target = m.attrs?.target || undefined;
        el = (
          <a
            key={idx + "-a"}
            href={href}
            target={target}
            rel={target === "_blank" ? "noopener noreferrer" : undefined}
            className="text-[var(--yh-text)] underline underline-offset-4 decoration-[var(--yh-accent)]/50 hover:text-[var(--yh-accent)] hover:decoration-[var(--yh-accent)] transition-colors"
          >
            {el}
          </a>
        );
      }
    }
    return <React.Fragment key={idx}>{el}</React.Fragment>;
  }
  if (node.type === "hardBreak") return <br key={idx} />;
  return null;
}

function HeadingAnchor({ id, label }: { id: string; label: string }) {
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<number | null>(null);
  React.useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    window.history.replaceState(null, "", `#${id}`);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1400);
    }).catch(() => {});
  };

  return (
    <a
      href={`#${id}`}
      onClick={onClick}
      aria-label={label || "¶"}
      className="hit opacity-40 group-hover:opacity-100 hover:opacity-100 -ml-5 pr-1 text-[var(--yh-muted)] hover:text-[var(--yh-accent)] transition-opacity mono text-[13px] shrink-0"
    >
      {copied ? "✓" : "#"}
    </a>
  );
}

function CopyBtn({ code }: { code: string }) {
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<number | null>(null);
  React.useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // 剪贴板不可用时静默忽略
    }
  };
  const { t } = useLang();
  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={copied ? t.codeCopied : t.codeCopy}
      className="hit inline-flex items-center gap-1.5 px-2 py-1 mono text-[10px] tracking-[0.12em] uppercase transition-colors"
      style={{ color: copied ? "var(--code-text)" : "var(--code-muted)" }}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? t.codeCopied : t.codeCopy}</span>
    </button>
  );
}

/** P3-23：渲染递归深度上限——防御畸形深嵌套 JSON 造成的栈溢出 */
const MAX_RENDER_DEPTH = 40;

function renderNode(
  node: any,
  idx: number,
  primaryColor?: string,
  inTable?: boolean,
  isFirstPara?: boolean,
  isDarkMode?: boolean,
  headingIds?: Map<any, string>,
  depth = 0
): React.ReactNode {
  if (depth > MAX_RENDER_DEPTH) return null;
  const content = node.content || [];
  const inline = content.map((c: any, i: number) => renderInline(c, i));

  switch (node.type) {
    case "heading": {
      const rawLevel = node.attrs?.level;
      const level = [1, 2, 3, 4].includes(rawLevel) ? rawLevel : 2;
      const headingText = content.map((c: any) => c.text || "").join("").trim();
      const id = headingIds?.get(node) || slugifyHeading(headingText, idx);
      const Tag = `h${level}` as any;
      const cls =
        level === 1
          ? "group serif text-[28px] md:text-[32px] font-semibold mt-14 mb-5 tracking-[-0.02em] leading-[1.25] scroll-mt-[80px] flex items-baseline gap-1"
          : level === 2
          ? "group serif text-[22px] md:text-[24px] font-semibold mt-12 mb-4 tracking-[-0.015em] leading-[1.3] scroll-mt-[80px] border-b border-[var(--yh-border)]/70 pb-2.5 flex items-baseline gap-1"
          : level === 3
          ? "group serif text-[18px] md:text-[19px] font-semibold mt-8 mb-3 leading-[1.4] scroll-mt-[80px] flex items-baseline gap-1"
          : "group text-[16px] font-semibold mt-6 mb-2 leading-[1.45] scroll-mt-[80px] flex items-baseline gap-1";
      const align = node.attrs?.textAlign;
      const alignStyle = align && align !== "left" ? { textAlign: align as React.CSSProperties["textAlign"] } : undefined;
      return (
        <Tag key={idx} id={id} className={cls} style={alignStyle}>
          {id && <HeadingAnchor id={id} label={headingText} />}
          <span className="flex-1">{inline}</span>
        </Tag>
      );
    }
    case "paragraph": {
      const pAlign = node.attrs?.textAlign;
      const pStyle = pAlign && pAlign !== "left" ? { textAlign: pAlign as React.CSSProperties["textAlign"] } : undefined;
      if (inTable) return <p key={idx} style={pStyle} className="text-[13.5px] leading-[1.6] text-[var(--yh-text)]/85 m-0">{inline.length ? inline : <br />}</p>;
      return (
        <p
          key={idx}
          data-paragraph
          style={pStyle}
          className={`text-[17px] leading-[1.9] text-[var(--yh-text)]/88 mb-6 font-normal transition-colors ${
            isFirstPara
              ? "first-letter:float-left first-letter:text-[3.3em] first-letter:font-serif first-letter:font-semibold first-letter:leading-[0.82] first-letter:mr-2.5 first-letter:mt-1.5 first-letter:text-[var(--yh-text)]"
              : ""
          }`}
        >
          {inline.length ? inline : <br />}
        </p>
      );
    }
    case "blockquote":
      return (
        <blockquote
          key={idx}
          className="border-l-[2px] border-[var(--yh-accent)]/45 pl-6 py-1 text-[var(--yh-muted)] italic my-8 text-[15.5px] leading-[1.85]"
        >
          {content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}
        </blockquote>
      );
    case "codeBlock": {
      const lang = node.attrs?.language || "";
      const code = content.map((c: any) => c.text || "").join("");
      const lines = code.replace(/\n$/, "").split("\n");
      return (
        <div
          key={idx}
          className="my-8 rounded-none overflow-hidden border"
          style={{ backgroundColor: "var(--code-bg)", borderColor: "var(--code-border)" }}
        >
          <div
            className="flex items-center justify-between px-4 py-2 border-b"
            style={{ backgroundColor: "var(--code-header)", borderColor: "var(--code-border)" }}
          >
            <span
              className="mono text-[10px] tracking-[0.16em] uppercase"
              style={{ color: "var(--code-muted)" }}
            >
              {lang || "TEXT"}
            </span>
            <CopyBtn code={code} />
          </div>
          <div className="overflow-x-auto">
            <pre data-language={lang} className="p-4 md:p-5 m-0 border-0 min-w-max" style={{ backgroundColor: "var(--code-bg)", color: "var(--code-text)" }}>
              <code
                className="text-[13.5px] leading-[1.7] font-mono !bg-transparent !border-0 !p-0 !rounded-none grid grid-cols-[auto_1fr] gap-x-5"
                style={{ background: "transparent", color: "var(--code-text)" }}
              >
                <span className="select-none text-right tabular-nums opacity-45" style={{ color: "var(--code-muted)" }} aria-hidden>
                  {lines.map((_: string, i: number) => `${i + 1}`).join("\n")}
                </span>
                <span>{code}</span>
              </code>
            </pre>
          </div>
        </div>
      );
    }
    case "bulletList":
      return (
        <ul key={idx} className="list-disc pl-6 my-5 marker:text-[var(--yh-muted)]/70 space-y-1.5">
          {content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={idx} className="list-decimal pl-6 my-5 marker:text-[var(--yh-muted)]/80 marker:mono marker:text-[13px] space-y-1.5">
          {content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}
        </ol>
      );
    case "listItem": {
      if (inTable) return <li key={idx} className="text-[13.5px] leading-[1.6] mb-0">{content.map((c: any, i: number) => renderNode(c, i, primaryColor, true, false, isDarkMode, headingIds, depth + 1))}</li>;
      return <li key={idx} className="text-[16.5px] leading-[1.85] text-[var(--yh-text)]/88 mb-1">{content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}</li>;
    }
    case "taskList":
      return (
        <ul key={idx} data-type="taskList" className="list-none pl-0 my-5 space-y-2">
          {content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}
        </ul>
      );
    case "taskItem": {
      const checked = node.attrs?.checked || false;
      return (
        <li key={idx} data-checked={checked} className="flex gap-2.5 items-start">
          <label className="mt-1.5">
            <input type="checkbox" checked={checked} readOnly className="w-4 h-4 accent-[var(--yh-accent)] border-[var(--yh-border)]" />
          </label>
          <div className={`flex-1 ${checked ? "line-through opacity-55" : ""}`}>
            {content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}
          </div>
        </li>
      );
    }
    case "image": {
      const src = safeImgSrc(node.attrs?.src) || "";
      const alt = (node.attrs?.alt || "").trim();
      const title = (node.attrs?.title || "").trim();
      const width = node.attrs?.width || null;
      if (!src) return null;
      const rawCaption = alt || title;
      const isGenericCaption = /^(img|image|photo|picture|screenshot|untitled)(\.\w+)?$/i.test(rawCaption);
      const caption = rawCaption && !isGenericCaption ? rawCaption : "";
      return (
        <figure key={idx} className="my-10 group/fig">
          <img
            src={src}
            alt={caption}
            title={title}
            loading="lazy"
            className="rounded-none border border-[var(--yh-border)]/80 group-hover/fig:border-[var(--yh-muted)] block mx-auto max-w-full h-auto cursor-zoom-in transition-colors duration-[var(--duration-normal)] ease-[var(--ease-out)]"
            style={{ ...(width ? { width } : {}) }}
          />
          {caption && (
            <figcaption className="text-center serif text-[13px] text-[var(--yh-muted)] mt-3 italic px-6">
              {caption}
            </figcaption>
          )}
        </figure>
      );
    }
    case "horizontalRule":
      return (
        <div key={idx} className="my-12 flex items-center justify-center gap-4 text-[var(--yh-muted)]/45 select-none" aria-hidden>
          <span className="h-px w-12 bg-[var(--yh-border)]/80" />
          <span className="mono text-[10px] tracking-[0.4em]">···</span>
          <span className="h-px w-12 bg-[var(--yh-border)]/80" />
        </div>
      );
    case "table": {
      const headerRows: any[] = [];
      const bodyRows: any[] = [];
      for (const child of content) {
        if (child.type === "tableRow") {
          const hasHeader = child.content?.some((c: any) => c.type === "tableHeader");
          if (hasHeader) headerRows.push(child);
          else bodyRows.push(child);
        }
      }
      return (
        <div key={idx} className="overflow-x-auto my-8 border-t border-b border-[var(--yh-border)]">
          <table className="w-full border-collapse text-[14px]">
            {headerRows.length > 0 && <thead>{headerRows.map((r, i) => renderNode(r, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}</thead>}
            <tbody>{bodyRows.map((r, i) => renderNode(r, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}</tbody>
          </table>
        </div>
      );
    }
    case "tableRow":
      return (
        <tr key={idx} className="border-b border-[var(--yh-border)]/60 last:border-0 hover:bg-[var(--yh-border)]/15 transition-colors">
          {content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}
        </tr>
      );
    case "tableHeader":
      return (
        <th
          key={idx}
          className="px-4 py-3 text-left font-semibold text-[12.5px] tracking-[0.04em] text-[var(--yh-text)] border-b border-[var(--yh-border)] bg-[var(--yh-border)]/20"
        >
          {content.map((c: any, i: number) => renderNode(c, i, primaryColor, true, false, isDarkMode, headingIds, depth + 1))}
        </th>
      );
    case "tableCell":
      return (
        <td key={idx} className="px-4 py-3 align-top text-[var(--yh-text)]/85">
          {content.map((c: any, i: number) => renderNode(c, i, primaryColor, true, false, isDarkMode, headingIds, depth + 1))}
        </td>
      );
    default:
      if (content.length) return <div key={idx}>{content.map((c: any, i: number) => renderNode(c, i, primaryColor, false, false, isDarkMode, headingIds, depth + 1))}</div>;
      return null;
  }
}

export function PostRenderer({ content, pageConfig, isDark: isDarkProp }: { content: unknown; pageConfig?: PageConfig | null; isDark?: boolean }) {
  if (!content || typeof content !== "object") return null;
  const doc = content as any;
  const nodes: any[] = doc.content || doc.root?.children || [];
  if (!Array.isArray(nodes) || nodes.length === 0) return <p className="text-sm text-[var(--yh-muted)]">—</p>;

  const headingIds = new Map<any, string>();
  {
    const seen = new Map<string, number>();
    let n = 0;
    const walk = (parent: any) => {
      const kids = Array.isArray(parent?.content) ? parent.content : [];
      for (const c of kids) {
        if (c?.type === "heading") {
          const text = (c.content || []).map((x: any) => x.text || "").join("").trim();
          if (text) {
            headingIds.set(c, dedupeHeadingId(slugifyHeading(text, n), seen));
            n++;
          }
        }
        walk(c);
      }
    };
    walk({ content: nodes });
  }

  const pc = pageConfig;
  const darkActive = Boolean(isDarkProp || isDark(pc));
  const maxW = pc?.maxWidth === "narrow" ? "max-w-2xl" : "max-w-none";
  const font = pc?.fontFamily === "serif" ? "font-serif" : "";
  const bg = !darkActive && pc?.backgroundColor && pc.backgroundColor !== "#FFFFFF" ? pc.backgroundColor : "transparent";
  const firstParaIdx = nodes.findIndex((n: any) => n.type === "paragraph");

  return (
    <div
      className={`max-w-none ${maxW} ${font} text-[var(--yh-text)]`}
      style={{ backgroundColor: bg, ...(pc?.primaryColor ? { ["--yh-accent" as any]: pc.primaryColor } : {}) }}
    >
      {nodes.map((n, i) =>
        renderNode(
          n,
          i,
          pc?.primaryColor,
          false,
          i === firstParaIdx && pc?.fontFamily === "serif",
          darkActive,
          headingIds
        )
      )}
    </div>
  );
}

function isDark(pc?: PageConfig | null) {
  return pc?.theme === "dark";
}
