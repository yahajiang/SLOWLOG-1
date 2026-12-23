import { prisma } from "@/lib/prisma"
import { unstable_cache } from "next/cache"
import type { Metadata } from "next"
import { DashboardHome } from "@/components/dashboard/DashboardHome"
import { loadDevBackup } from "@/lib/dev-backup"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "仪表盘" }

const getDashboardData = unstable_cache(
  async () => {
    const [stats, recent, topViews, noteCount, catCount, mediaCount, recentNotes] = await Promise.all([
      prisma.post.groupBy({
        by: ["status"],
        _count: { _all: true },
        _sum: { viewCount: true },
      }),
      prisma.post.findMany({
        orderBy: { updatedAt: "desc" },
        take: 12,
        select: {
          id: true, title: true, titleZh: true, status: true, updatedAt: true, featured: true, tags: true,
          category: { select: { name: true, nameZh: true } },
        },
      }),
      prisma.post.findMany({
        where: { status: "published", viewCount: { gt: 0 } },
        orderBy: { viewCount: "desc" },
        take: 5,
        select: {
          id: true, title: true, titleZh: true, viewCount: true, slug: true,
          category: { select: { name: true, nameZh: true } },
        },
      }),
      prisma.note.count(),
      prisma.category.count(),
      prisma.media.count().catch(() => 0),
      prisma.note.findMany({
        orderBy: { createdAt: "desc" },
        take: 3,
        select: { id: true, content: true, contentZh: true, createdAt: true },
      }),
    ])
    const total = stats.reduce((a, s) => a + s._count._all, 0)
    const published = stats.find((s) => s.status === "published")?._count._all ?? 0
    const draft = stats.find((s) => s.status === "draft")?._count._all ?? 0
    const archived = stats.find((s) => s.status === "archived")?._count._all ?? 0
    const totalViews = stats.reduce((a, s) => a + (s._sum.viewCount || 0), 0)
    return {
      total,
      published,
      draft,
      archived,
      totalViews,
      noteCount,
      catCount,
      mediaCount,
      recent,
      topViews,
      recentNotes,
    }
  },
  ["dash-stats-v3"],
  { revalidate: 30, tags: ["posts", "thoughts", "categories"] }
)

export default async function DashboardPage() {
  try {
    const data = await getDashboardData()
    return <DashboardHome data={data} />
  } catch (err) {
    const fb = loadDevBackup()
    if (!fb) throw err
    const posts = [...fb.posts].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    const published = posts.filter((p) => p.status === "published").length
    const draft = posts.filter((p) => p.status === "draft").length
    const archived = posts.filter((p) => p.status === "archived").length
    const totalViews = posts.reduce((acc, p) => acc + (Number(p.viewCount) || 0), 0)
    const topViews = [...posts]
      .filter((p) => p.status === "published" && (p.viewCount || 0) > 0)
      .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
      .slice(0, 5)
    return (
      <DashboardHome
        data={{
          total: posts.length,
          published,
          draft,
          archived,
          totalViews,
          noteCount: fb.notes.length,
          catCount: fb.categories.length,
          mediaCount: 0,
          recent: posts.slice(0, 12),
          topViews,
          recentNotes: fb.notes.slice(0, 3),
        }}
      />
    )
  }
}
