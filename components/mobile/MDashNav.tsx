"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, FileText, MessageSquare, MoreHorizontal, Settings } from "lucide-react"
import { useLang } from "@/lib/lang-context"

/** 移动后台底部 Tab：高模糊和纸玻璃 + 顶部 2px 精细选中细线 */
export function MDashNav() {
  const pathname = usePathname()
  const { t } = useLang()
  const tabs = [
    { href: "/m/dashboard", label: t.dashOverview, icon: LayoutDashboard },
    { href: "/m/dashboard/posts", label: t.dashPosts, icon: FileText },
    { href: "/m/dashboard/notes", label: t.dashNotes, icon: MessageSquare },
    { href: "/m/dashboard/more", label: t.dashMore, icon: MoreHorizontal },
    { href: "/m/dashboard/settings", label: t.dashSettings, icon: Settings },
  ]
  return (
    <nav
      aria-label={t.dashOverview}
      className="sticky bottom-0 z-40 glass-bar border-t pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5">
        {tabs.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/m/dashboard" && pathname.startsWith(item.href)) ||
            (item.href === "/m/dashboard/more" && pathname.startsWith("/m/dashboard/categories"))
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-[10px] rounded-none min-h-[56px] justify-center transition-colors duration-[var(--duration-fast)] active:opacity-70 ${
                active ? "text-[var(--dash-accent)] font-medium" : "text-[var(--dash-muted)]"
              }`}
            >
              {active && (
                <span className="absolute top-0 left-3 right-3 h-[2px] bg-[var(--dash-accent)]" aria-hidden />
              )}
              <Icon className="w-[18px] h-[18px] stroke-[1.6]" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
