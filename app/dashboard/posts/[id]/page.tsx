import { prisma } from "@/lib/prisma"
import { UNSET_PAGE_CONFIG } from "@/lib/page-config"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import EditorClient from "./EditorClient"
import { loadDevBackup } from "@/lib/dev-backup"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "编辑" }

function makeEmptyPost() {
  return {
    id: "new",
    title: "",
    titleZh: "",
    slug: "",
    excerpt: "",
    excerptZh: "",
    content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "" }] }] },
    status: "draft",
    categoryId: null,
    tags: [],
    pageConfig: UNSET_PAGE_CONFIG,
    seoTitle: null,
    seoDescription: null,
    seoKeywords: [],
    canonicalUrl: null,
    ogImage: null,
    noIndex: false,
    featured: false,
    readTime: "5 min",
    author: "Yahajiang",
    authorInitial: "Y",
  }
}

export default async function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const isNew = id === "new"
  let post: any = null
  let categories: any[] = []
  try {
    if (!isNew) {
      post = await prisma.post.findUnique({ where: { id }, include: { category: true } })
      if (!post) notFound()
    }
    categories = await prisma.category.findMany({ orderBy: { createdAt: "asc" } })
  } catch (err) {
    const fb = loadDevBackup()
    if (!fb) throw err
    categories = fb.categories
    if (!isNew) {
      post = fb.posts.find((p) => p.id === id)
      if (!post) notFound()
    }
  }
  if (isNew) {
    post = makeEmptyPost()
  } else if (!post.pageConfig) {
    post.pageConfig = UNSET_PAGE_CONFIG
  }
  return <EditorClient initialPost={post} categories={categories} isNew={isNew} />
}
