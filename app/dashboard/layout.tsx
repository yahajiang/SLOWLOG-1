import type { Metadata } from "next"
import { auth } from "@/lib/auth"
import { sessionIsAdmin } from "@/lib/app-auth"
import { redirect } from "next/navigation"
import { Sidebar } from "@/components/dashboard/Sidebar"

export const metadata: Metadata = {
  // ⚠️ 中间层不要写 title：metadata 逐层浅合并，这里一旦出现字符串 title，
  // 根上那份 `{ default, template }` 就被整块替换掉，子页只剩裸名。
  robots: { index: false, follow: false },
}

// 强制改密由 middleware 负责（需排除 /dashboard/change-password，layout 内无法按路径区分，避免死循环）
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session) redirect("/login")
  if (!sessionIsAdmin(session)) redirect("/")
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col relative z-[2]">
        <main id="main-content" className="flex-1 p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
