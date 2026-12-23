"use client";

import Link from "next/link";
import { ArticleArt } from "@/components/ArticleArt";
import { useLang } from "@/lib/lang-context";
import { useRelativeTime } from "@/lib/relative-time";
import { mCatLabel } from "@/lib/adapt";

/** 移动端文章卡：无框纸面编辑卡，静态封面 + 眉题元信息 + 衬线标题与摘要 */
export function MArticleCard({ post }: { post: any }) {
  const { t, lang } = useLang();
  const relative = useRelativeTime(post.createdAt || post.date, lang);
  const title = lang === "zh" ? post.titleZh || post.title : post.title;
  const excerpt = lang === "zh" ? post.excerptZh || post.excerpt : post.excerpt;

  return (
    <Link
      href={`/m/posts/${post.id}`}
      className="group text-left w-full pb-7 border-b border-[var(--yh-border)]/60 last:border-b-0 flex flex-col rounded-none active:opacity-70 transition-opacity"
    >
      <div className="relative overflow-hidden aspect-[16/9] border border-[var(--yh-border)]/75">
        <ArticleArt post={post} noBorder />
      </div>
      <div className="pt-3.5 flex flex-col gap-2">
        <div className="flex items-center gap-2 mono text-[10px] tracking-[0.14em] uppercase text-[var(--yh-muted)]">
          <span>{mCatLabel(post.category, t)}</span>
          <span className="opacity-40">·</span>
          <span className="normal-case tracking-normal">{relative}</span>
          {post.readTime && (
            <>
              <span className="opacity-40">·</span>
              <span className="normal-case tracking-normal">{post.readTime}</span>
            </>
          )}
        </div>
        <h3 className="serif text-[19px] font-semibold leading-[1.4] tracking-[-0.01em] text-[var(--yh-text)] line-clamp-2">
          {title}
        </h3>
        <p className="text-[13.5px] text-[var(--yh-muted)] leading-[1.75] line-clamp-2">
          {excerpt}
        </p>
      </div>
    </Link>
  );
}
