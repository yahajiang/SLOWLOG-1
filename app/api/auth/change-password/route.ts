import { NextRequest, NextResponse } from "next/server"
import { apiError, apiZodError } from "@/lib/api-utils"
import { adminAuthError, requireAdminAuth } from "@/lib/app-auth"
import { prisma } from "@/lib/prisma"
import { changePasswordSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"

export async function POST(req: NextRequest) {
  // 改密是本站权限最高的动作之一 ⇒ 只走 Cookie 会话的管理门禁。
  // 改的永远是**会话里的那个账号**：不猜目标用户，也不接受任何 bearer 凭据
  // （App 端已移除，2026-12-06）。
  const gate = await requireAdminAuth(req)
  if (!gate.ok) return adminAuthError(gate.reason)

  const userId = (gate.session.user as any)?.id as string | undefined
  if (!userId) return apiError(401, "登录状态已失效，请重新登录")

  // P3-3：改用 lib/schemas.ts 的共享 changePasswordSchema。
  // 此前路由内手写了一套等价校验，与 schema 定义长期存在漂移风险
  // （改了 schema 忘记同步路由，或反之）。
  const parsed = changePasswordSchema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return apiZodError(parsed.error)
  const { currentPassword, email, password, name } = parsed.data

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return NextResponse.json({ error: "用户不存在" }, { status: 404 })
    // 当前密码验证：持会话不等于持凭据，改密必须复核身份
    const currentOk = await bcrypt.compare(currentPassword, user.password)
    if (!currentOk) return NextResponse.json({ error: "当前密码不正确" }, { status: 403 })
    const hashed = await bcrypt.hash(password, 12)
    await prisma.user.update({
      where: { id: user.id },
      data: { email: email.toLowerCase(), password: hashed, name },
    })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "该邮箱已被使用" }, { status: 400 })
    }
    console.error(e)
    return apiError(500, "修改失败")
  }
}
