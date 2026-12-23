"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArticleArt } from "./ArticleArt"
import { Reveal } from "./Reveal"
import type { Post } from "@/lib/types"
import { useLang } from "@/lib/lang-context"
import { useRelativeTime } from "@/lib/relative-time"
import { catLabel } from "./HomeClient"

export function ArticleCard({
  post,
  index = 0,
  readProgress,
}: {
  post: Post
  index?: number
  readProgress?: number
}) {
  const { t, lang } = useLang()
  const pathname = usePathname()
  const prefix = pathname.startsWith("/t") ? "/t" : ""
  const relative = useRelativeTime(post.createdAt || post.date, lang)
  const hasProgress = typeof readProgress === "number" && readProgress >= 5 && readProgress < 95

  return (
    <Reveal delay={Math.min(index, 8) * 45} className="h-full">
      <Link
        href={`${prefix}/posts/${post.id}`}
        className="group text-left w-full h-full flex flex-col rounded-none"
      >
        <div className="relative overflow-hidden aspect-[16/9] border border-[var(--yh-border)]/75 group-hover:border-[var(--yh-muted)]/80 transition-colors duration-[var(--duration-normal)] ease-[var(--ease-out)]">
          <div className="w-full h-full transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.02]">
            <ArticleArt post={post} noBorder />
          </div>
          {hasProgress && (
            <span
              aria-hidden
              className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--yh-border)]/45"
            >
              <span
                className="block h-full bg-[var(--yh-accent)]"
                style={{ width: `${readProgress}%` }}
              />
            </span>
          )}
        </div>
        <div className="pt-4 flex flex-col gap-2 flex-1">
          <div className="flex items-center gap-2 mono text-[10px] tracking-[0.14em] uppercase text-[var(--yh-muted)]">
            <span>{catLabel(post.category, t)}</span>
            <span className="opacity-40">·</span>
            <span className="normal-case tracking-normal">{relative}</span>
            {post.readTime && (
              <>
                <span className="opacity-40">·</span>
                <span className="normal-case tracking-normal">{post.readTime}</span>
              </>
            )}
            {hasProgress && (
              <>
                <span className="opacity-40">·</span>
                <span className="text-[var(--yh-accent)] tabular-nums">{readProgress}%</span>
              </>
            )}
          </div>
          <h3 className="serif text-[18px] font-semibold leading-[1.42] tracking-[-0.01em] text-[var(--yh-text)] group-hover:text-[var(--yh-accent)] transition-colors duration-[var(--duration-normal)] ease-[var(--ease-out)] line-clamp-2">
            {post.title}
          </h3>
          <p className="text-[13px] text-[var(--yh-muted)] leading-[1.75] line-clamp-2">
            {post.excerpt}
          </p>
        </div>
      </Link>
    </Reveal>
  )
}
