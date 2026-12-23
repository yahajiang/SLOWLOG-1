import type { Metadata } from "next";
import { getAllPosts } from "@/lib/posts";
import { prisma } from "@/lib/prisma";
import { loadDevBackup } from "@/lib/dev-backup";
import { MHome } from "@/components/mobile/MHome";
import { adaptLegacyPost } from "@/lib/adapt";
import { stripPostHeavy } from "@/lib/posts";
import { getSiteUrlSync } from "@/lib/site-url";

export const revalidate = 60;

export const metadata: Metadata = {
  description: "慢下来，写点值得读的东西。关于设计、代码与思考的个人博客。",
  alternates: { canonical: getSiteUrlSync() },
};

export default async function MobileHomePage() {
  const [postsRaw, dbCats] = await Promise.all([
    getAllPosts(),
    prisma.category.findMany({ orderBy: { createdAt: "asc" } }).catch(() => loadDevBackup()?.categories ?? []),
  ]);
  const posts = postsRaw.map(stripPostHeavy).map(adaptLegacyPost);
  const categories = dbCats.length
    ? [{ id: "all", name: "All", nameZh: "全部", slug: "all" }, ...dbCats]
    : undefined;
  return <MHome posts={posts} categories={categories} />;
}
