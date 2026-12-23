import { NextResponse } from "next/server"
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache"
import { prisma } from "@/lib/prisma"
import { loadDevBackup } from "@/lib/dev-backup"
import { apiError, apiZodError } from "@/lib/api-utils"
import { thoughtSchema } from "@/lib/schemas"
import { passwordChangeRequired } from "@/lib/auth"
import { adminAuthError, requireAdminAuth } from "@/lib/app-auth"

const getCachedThoughts = unstable_cache(
  async (page: number) => {
    const rows = await prisma.note.findMany({ orderBy: { createdAt: "desc" }, take: 50, skip: (page - 1) * 50 });
    return rows.map((doc) => ({
      id: doc.id,
      text: doc.content || "",
      textZh: doc.contentZh || doc.content || "",
      content: doc.content || "",
      contentZh: doc.contentZh || doc.content || "",
      time: "just now",
      timeZh: "刚刚",
      createdAt: doc.createdAt,
    }));
  },
  ["thoughts-all"],
  { revalidate: 30, tags: ["thoughts"] }
)

export async function GET(req: Request) {
  try {
    // 分页：page 从 1 起（默认 1；每页 50）
    const pageParam = parseInt(new URL(req.url).searchParams.get("page") || "", 10)
    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1
    const thoughts = await getCachedThoughts(page)
    const total = await prisma.note.count()
    const res = NextResponse.json(thoughts)
    res.headers.set("X-Total-Count", String(total))
    return res
  } catch (error) {
    const backup = loadDevBackup()
    if (backup) {
      const list = backup.notes.map((doc: any) => ({
        id: doc.id,
        text: doc.content || "",
        textZh: doc.contentZh || doc.content || "",
        content: doc.content || "",
        contentZh: doc.contentZh || doc.content || "",
        time: "just now",
        timeZh: "刚刚",
        createdAt: doc.createdAt,
      }))
      const res = NextResponse.json(list)
      res.headers.set("X-Total-Count", String(list.length))
      return res
    }
    console.error(error);
    return apiError(500, "随想加载失败");
  }
}

export async function POST(req: Request) {
  const gate = await requireAdminAuth(req)
  if (!gate.ok) return adminAuthError(gate.reason)
  if (gate.kind === "session" && passwordChangeRequired(gate.session)) {
    return apiError(403, "请先修改默认密码")
  }
  try {
    const parsed = thoughtSchema.safeParse(await req.json().catch(() => ({})))
    if (!parsed.success) return apiZodError(parsed.error)
    const body = parsed.data
    const textEn = (body.text || body.content || body.textZh || "").trim()
    const textZh = (body.textZh || textEn).trim()
    if (!textEn || textEn.length > 500 || textZh.length > 500) return apiError(400, "内容需 1-500 字")
    const doc = await prisma.note.create({ data: { content: textEn, contentZh: textZh } })
    revalidateTag("thoughts")
    revalidatePath("/")
    revalidatePath("/m")
    revalidatePath("/t")
    return NextResponse.json({ id: doc.id, text: doc.content, textZh: doc.contentZh, createdAt: doc.createdAt })
  } catch (e) {
    console.error(e)
    return apiError(500, "创建失败")
  }
}
