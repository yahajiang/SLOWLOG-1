import { readFileSync, readdirSync } from "fs";
import path from "path";

type BackupPayload = {
  categories: any[];
  posts: any[];
  notes: any[];
  settings: any[];
};

let cached: BackupPayload | null | undefined;

/**
 * 仅本地开发期使用的备份回退数据源（生产环境永远返回 null）。
 * 当本地代理/网络无法连接远程 Neon 数据库时，自动读取仓库 `backups/` 下最新一份
 * JSON 备份渲染前台页面，便于离线预览 UI 与交互；一旦数据库恢复可达，不会触发本模块。
 */
export function loadDevBackup(): BackupPayload | null {
  if (process.env.NODE_ENV !== "development") return null;
  if (cached !== undefined) return cached;
  try {
    const dir = path.join(process.cwd(), "backups");
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .reverse();
    if (!files.length) {
      cached = null;
      return null;
    }
    const raw = JSON.parse(readFileSync(path.join(dir, files[0]), "utf8"));
    const cats: any[] = Array.isArray(raw.categories) ? raw.categories : [];
    const catById = new Map(cats.map((c) => [c.id, c]));
    const posts = (Array.isArray(raw.posts) ? raw.posts : []).map((p: any) => ({
      ...p,
      tags: Array.isArray(p.tags)
        ? p.tags.map((tg: unknown) => String(tg ?? "").replace(/^\[+|\]+$/g, "").trim()).filter(Boolean)
        : [],
      category: p.category || (p.categoryId ? catById.get(p.categoryId) ?? null : null),
      publishedAt: p.publishedAt ? new Date(p.publishedAt) : null,
      createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
      updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
    }));
    const notes = (Array.isArray(raw.notes) ? raw.notes : []).map((n: any) => ({
      ...n,
      createdAt: n.createdAt ? new Date(n.createdAt) : new Date(),
    }));
    cached = {
      categories: cats,
      posts,
      notes,
      settings: Array.isArray(raw.settings) ? raw.settings : [],
    };
    console.warn(`[dev-backup] 本地数据库不可达，开发预览已自动回退至备份文件 ${files[0]}（${posts.length} 篇文章）`);
    return cached;
  } catch {
    cached = null;
    return null;
  }
}
