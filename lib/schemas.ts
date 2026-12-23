import { z } from "zod";

/**
 * 写接口统一校验（后端审查 P1-3）。
 * 约定：错误响应统一 { error: string }（中文），由 lib/api-utils.ts apiError 输出。
 */

// P0-1：旧正则 /^[a-zA-Z0-9-]+$/ 会放行 "-"、"--"、"hello-" 等退化值，
// 导致多篇文章生成同一 slug 后撞唯一约束。要求首尾为字母/数字，连字符仅出现在中间。
const slugField = z
  .string()
  .trim()
  .min(2, "slug 至少 2 个字符")
  .max(120)
  .regex(
    /^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/,
    "slug 需以字母或数字开头结尾，仅含字母、数字与中间连字符"
  );

const colorField = z
  .string()
  .trim()
  .max(64)
  .regex(
    /^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8}|rgba?\([\s\d.,%]+\)|hsla?\([\s\d.,%]+\)|oklch\([\s\d.,%]+\)|[a-zA-Z]+)$/,
    "颜色格式不合法"
  );

/** 渲染配置白名单（写入时即归一，渲染端 parsePageConfig 再兜底） */
export const pageConfigSchema = z.object({
  layout: z.enum(["standard", "magazine", "fullscreen"]).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  primaryColor: colorField.optional(),
  fontFamily: z.enum(["sans", "serif"]).optional(),
  backgroundColor: colorField.optional(),
  maxWidth: z.enum(["narrow", "medium", "wide"]).optional(),
  showTOC: z.boolean().optional(),
});

const tiptapDoc = z
  .record(z.string(), z.unknown())
  // P3-4：给正文字体积设上限。此前该字段无任何约束，配合渲染侧的递归展开，
  // 一个超大 JSON 就能造成内存与 CPU 放大（写入侧不设限 = 渲染侧必然承压）。
  // 1MB 对常规长文（实测 50~200KB）留足余量。
  .refine((v) => {
    try {
      return JSON.stringify(v).length <= 1_000_000
    } catch {
      return false
    }
  }, "正文内容过大（上限约 1MB）");

const optionalNullableStr = (max: number) => z.string().max(max).nullable().optional();
const optionalNullableTrimmedStr = (max: number) => z.string().trim().max(max).nullable().optional();

export const postCreateSchema = z.object({
  title: z.string().trim().min(1, "标题必填").max(200),
  titleZh: optionalNullableTrimmedStr(200),
  slug: z.union([slugField, z.literal("")]).nullable().optional(),
  excerpt: optionalNullableStr(2000),
  excerptZh: optionalNullableStr(2000),
  content: tiptapDoc.nullable().optional(),
  status: z.enum(["draft", "published"]).optional(),
  categoryId: z.string().min(1).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(20, "标签最多 20 个").optional(),
  pageConfig: pageConfigSchema.nullable().optional(),
  seoTitle: optionalNullableStr(120),
  seoTitleZh: optionalNullableStr(120),
  seoDescription: optionalNullableStr(300),
  seoDescriptionZh: optionalNullableStr(300),
  seoKeywords: z.array(z.string().trim().min(1).max(30)).max(15).nullable().optional(),
  ogImage: optionalNullableStr(500),
  canonicalUrl: optionalNullableStr(500),
  noIndex: z.boolean().optional(),
  readTime: optionalNullableStr(30),
  author: optionalNullableStr(60),
  authorInitial: optionalNullableStr(4),
  featured: z.boolean().optional(),
  publishedAt: optionalNullableStr(40),
});

export const postUpdateSchema = postCreateSchema
  .extend({
    summary: optionalNullableStr(2000),
  })
  .partial();

export const categoryCreateSchema = z.object({
  name: z.string().trim().min(1, "名称必填").max(60),
  nameZh: optionalNullableTrimmedStr(60),
  slug: slugField,
  description: optionalNullableStr(300),
  descriptionZh: optionalNullableStr(300),
  coverImageUrl: optionalNullableStr(500),
});

export const categoryUpdateSchema = categoryCreateSchema.partial();

export const thoughtSchema = z
  .object({
    text: z.string().max(500, "随想最多 500 字").optional(),
    textZh: z.string().max(500, "随想最多 500 字").optional(),
    content: z.string().max(500, "随想最多 500 字").optional(),
  })
  .refine((d) => (d.textZh || d.text || d.content || "").trim().length > 0, {
    message: "内容不能为空",
  });

// 可空字段必须 .nullable()：GET 返回 DB 的 null，设置页全量回写时若只允许
// optional 会收到 null → 400（既有 bug，全量回写一触即发）
export const settingsSchema = z.object({
  siteName: z.string().trim().max(60).optional(),
  siteNameEn: z.string().trim().max(60).nullable().optional(),
  siteDescription: z.string().trim().max(300).optional(),
  siteDescriptionEn: z.string().trim().max(300).nullable().optional(),
  siteKeywords: z.string().trim().max(200).optional(),
  siteIconUrl: z.string().trim().max(500).nullable().optional(),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  footerText: z.string().trim().max(300).nullable().optional(),
  footerTextEn: z.string().trim().max(300).nullable().optional(),
  socialLinks: z
    .array(
      z.object({
        // 渲染在 Footer 的外链——url 强制 http(s) 前缀，杜绝 javascript:/data: 注入
        name: z.string().trim().min(1, "社交链接名称不能为空").max(30, "名称最多 30 字"),
        url: z.string().trim().max(500).regex(/^https?:\/\//i, "链接需以 http(s):// 开头"),
      })
    )
    .max(10, "社交链接最多 10 条")
    .optional(),
  postsPerPage: z.number().int().min(1).max(100).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  // 站点级默认页配置（parsePageConfig 消费）。此前 schema 漏了该字段——zod 静默剥离，
  // PUT 从未写入过它，这是 defaultPageConfig「只存不用」的真正根因之一
  defaultPageConfig: pageConfigSchema.optional(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "请输入当前密码"),
    email: z
      .string()
      .trim()
      .max(120)
      .refine((v) => !v || v.includes("@"), "请输入有效邮箱")
      .optional(),
    password: z
      .string()
      .refine((v) => !v || v.length >= 8, "新密码至少 8 位")
      .optional(),
    confirmPassword: z.string().optional(),
    name: z.string().trim().max(60).optional(),
  })
  .refine((d) => !d.password || d.confirmPassword === d.password, {
    message: "两次输入的密码不一致",
    path: ["confirmPassword"],
  })
  .refine((d) => Boolean(d.password || d.email || d.name), {
    message: "请至少填写一项要修改的内容",
  });
