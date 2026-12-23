import { NextRequest, NextResponse } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { prisma } from "@/lib/prisma"
import { apiError, apiZodError } from "@/lib/api-utils"
import { thoughtSchema } from "@/lib/schemas"
import { passwordChangeRequired } from "@/lib/auth"
import { adminAuthError, requireAdminAuth } from "@/lib/app-auth"

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const note = await prisma.note.findUnique({ where: { id } })
  if (!note) return apiError(404, "随想不存在")
  return NextResponse.json({
    id: note.id,
    text: note.content,
    textZh: note.contentZh || note.content,
    content: note.content,
    contentZh: note.contentZh || note.content,
    createdAt: note.createdAt,
  })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireAdminAuth(req)
  if (!gate.ok) return adminAuthError(gate.reason)
  if (gate.kind === "session" && passwordChangeRequired(gate.session)) return apiError(403, "请先修改默认密码")
  const { id } = await params
  const parsed = thoughtSchema.safeParse(await req.json().catch(() => ({})))
  if (!parsed.success) return apiZodError(parsed.error)
  const body = parsed.data
  const textEn = (body.text || body.content || body.textZh || "").trim()
  const textZh = (body.textZh || textEn).trim()
  if (!textEn || textEn.length > 500 || textZh.length > 500) return apiError(400, "内容需 1-500 字")
  try {
    const note = await prisma.note.update({ where: { id }, data: { content: textEn, contentZh: textZh } })
    revalidateTag("thoughts")
    revalidatePath("/")
    revalidatePath("/m")
    revalidatePath("/t")
    return NextResponse.json({ id: note.id, text: note.content, textZh: note.contentZh, createdAt: note.createdAt })
  } catch (e: any) {
    if (e.code === "P2025") return apiError(404, "随想不存在")
    console.error(e)
    return apiError(500, "更新失败")
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireAdminAuth(req)
  if (!gate.ok) return adminAuthError(gate.reason)
  if (gate.kind === "session" && passwordChangeRequired(gate.session)) return apiError(403, "请先修改默认密码")
  const { id } = await params
  try {
    await prisma.note.delete({ where: { id } })
    revalidateTag("thoughts")
    revalidatePath("/")
    revalidatePath("/m")
    revalidatePath("/t")
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    if (e.code === "P2025") return apiError(404, "随想不存在")
    console.error(e)
    return apiError(500, "删除失败")
  }
}
