"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/lib/lang-context";
import { useRelativeTime } from "@/lib/relative-time";

interface ThoughtData {
  id: string;
  text: string;
  textZh: string;
  createdAt?: string;
}

function ThoughtItem({ thought, lang, index }: { thought: ThoughtData; lang: "zh" | "en"; index: number }) {
  const timeStr = thought.createdAt || "";
  const relative = useRelativeTime(timeStr, lang);
  const text = lang === "zh" ? thought.textZh || thought.text : thought.text;

  return (
    <div
      className="group relative pl-7 py-4 border-b border-[var(--yh-border)]/50 last:border-b-0"
      style={{ animationDelay: `${Math.min(index, 10) * 45}ms` }}
    >
      <span
        aria-hidden
        className="absolute left-0 top-[26px] w-1.5 h-1.5 rounded-full bg-[var(--yh-border)] group-hover:bg-[var(--yh-accent)] transition-colors duration-[var(--duration-normal)]"
      />
      <p className="text-[15px] text-[var(--yh-text)]/90 leading-[1.9] tracking-[0.01em]">
        {text}
      </p>
      <time className="block mono text-[11px] text-[var(--yh-muted)]/75 mt-2">
        {relative}
      </time>
    </div>
  );
}

export function Thinking() {
  const { t, lang } = useLang();
  const [thoughts, setThoughts] = useState<ThoughtData[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    fetch("/api/thoughts")
      .then((res) => res.json())
      .then((data) => {
        setThoughts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return null;
  if (thoughts.length === 0) return null;

  // 默认只展示 4 条，其余折叠（可展开/收起）
  const VISIBLE = 4;
  const hidden = thoughts.length - VISIBLE;
  const shown = expanded ? thoughts : thoughts.slice(0, VISIBLE);

  return (
    <section id="thoughts" className="py-14 border-t border-[var(--yh-border)]/60 scroll-mt-[80px]">
      <div className="w-full max-w-[min(92%,1200px)] 2xl:max-w-[min(72%,1520px)] mx-auto px-6">
        <div className="grid lg:grid-cols-[200px_1fr] gap-8 lg:gap-12 items-start">
          <div>
            <h2 className="serif text-[22px] font-semibold tracking-tight text-[var(--yh-text)]">
              {t.thinking}
            </h2>
            <p className="mono text-[10px] tracking-[0.18em] uppercase text-[var(--yh-muted)]/75 mt-1.5">
              MARGINALIA · {thoughts.length}
            </p>
          </div>

          <div className="max-w-2xl">
            <div className="relative before:content-[''] before:absolute before:left-[2.5px] before:top-6 before:bottom-6 before:w-px before:bg-[var(--yh-border)]/70">
              {shown.map((thought, i) => (
                <div
                  key={thought.id}
                  className={expanded && i >= 4 ? "animate-[fadeIn_0.28s_var(--ease-out)_both]" : undefined}
                >
                  <ThoughtItem thought={thought} lang={lang} index={i} />
                </div>
              ))}
            </div>

            {hidden > 0 && (
              <div className="mt-5 pl-7">
                <button
                  type="button"
                  onClick={() => setExpanded(!expanded)}
                  className="mono text-[11px] tracking-[0.16em] uppercase text-[var(--yh-muted)] hover:text-[var(--yh-text)] underline underline-offset-4 decoration-[var(--yh-border)] hover:decoration-[var(--yh-text)] transition-colors min-h-[48px] inline-flex items-center"
                >
                  {expanded
                    ? (lang === "zh" ? "收起" : "Collapse")
                    : (lang === "zh" ? `展开其余 ${hidden} 条` : `Show ${hidden} more`)}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
