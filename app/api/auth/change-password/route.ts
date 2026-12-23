import { NextRequest, NextResponse } from "next/server"
import { apiError, apiZodError } from "@/lib/api-utils"
import { adminAuthError, requireAdminAuth } from "@/lib/app-auth"
import { prisma } from "@/lib/prisma"
import { changePasswordSchema } from "@/lib/schemas"
import bcrypt from "bcryptjs"

/** 读取当前登录管理员的基础资料（仅邮箱与名称，不含密码哈希），用于账号卡片自动回填 */
export async function GET(req: NextRequest) {
  const gate = await requireAdminAuth(req)
  if (!gate.ok) return adminAuthError(gate.reason)
  const userId = (gate.session.user as any)?.id as string | undefined
  if (!userId) return apiError(401, "登录状态已失效，请重新登录")

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, name: true },
    })
    if (!user) return NextResponse.json({ error: "用户不存在" }, { status: 404 })
    return NextResponse.json(user)
  } catch (e) {
    console.error(e)
    return apiError(500, "账号信息加载失败")
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdminAuth(req)
  if (!gate.ok) return adminAuthError(gate.reason)

  const userId = (gate.session.user as any)?.id as string | undefined
  if (!userId) return apiError(401, "登录状态已失效，请重新登录")

  const parsed = changePasswordSchema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return apiZodError(parsed.error)
  const { currentPassword, email, password, name } = parsed.data

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return NextResponse.json({ error: "用户不存在" }, { status: 404 })

    const currentOk = await bcrypt.compare(currentPassword, user.password)
    if (!currentOk) return NextResponse.json({ error: "当前密码不正确" }, { status: 403 })

    const nextEmail = email ? email.toLowerCase() : user.email
    const nextName = name || user.name || "Yahajiang"
    const emailChanged = nextEmail !== user.email.toLowerCase()
    const passwordChanged = Boolean(password)

    const updateData: { email?: string; password?: string; name?: string } = {}
    if (emailChanged) updateData.email = nextEmail
    if (nextName !== user.name) updateData.name = nextName
    if (password) updateData.password = await bcrypt.hash(password, 12)

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ ok: true, requiresRelogin: false })
    }

    await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    })

    return NextResponse.json({
      ok: true,
      email: nextEmail,
      name: nextName,
      requiresRelogin: emailChanged || passwordChanged,
    })
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "该邮箱已被使用" }, { status: 400 })
    }
    console.error(e)
    return apiError(500, "修改失败")
  }
}
