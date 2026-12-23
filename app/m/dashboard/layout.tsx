import type { Metadata } from "next"
import { auth, passwordChangeRequired } from "@/lib/auth"
import { sessionIsAdmin } from "@/lib/app-auth"
import { redirect } from "next/navigation"
import { MDashNav } from "@/components/mobile/MDashNav"
import { MDashTopbar } from "@/components/mobile/MDashTopbar"
import { MDashMain } from "@/components/mobile/MDashMain"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

/** 移动后台壳：鉴权守卫 + 高模糊顶栏 + 底部 Tab */
export default async function MobileDashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/m/login")
  if (!sessionIsAdmin(session)) redirect("/m")
  if (passwordChangeRequired(session)) redirect("/m/change-password")
  const userName = (session.user as any)?.name || (session.user as any)?.email || ""
  return (
    <div data-m="1" className="min-h-screen flex flex-col">
      <MDashTopbar userName={userName} />
      <MDashMain>{children}</MDashMain>
      <MDashNav />
    </div>
  )
}
