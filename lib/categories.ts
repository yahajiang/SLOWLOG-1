export const CATEGORIES = [
  "All",
  "Design",
  "Build",
  "Lab",
  "Found",
  "Log",
] as const;

export type Category = (typeof CATEGORIES)[number];
export type ContentCategory = Exclude<Category, "All">;

export const CATEGORY_LABEL: Record<ContentCategory, string> = {
  Design: "设计",
  Build: "开发",
  Lab: "实验",
  Found: "发现",
  Log: "记录",
};

/**
 * @deprecated 已同源化至 ART_PALETTES，请用 getCategoryBadgeStyle 或 ART_PALETTES[category] 直接取 paper/wash/ink
 * 保留仅为兼容旧引用，实际样式由 CategoryBadge 内联 paper/wash/ink 统一
 */
export const CATEGORY_COLORS: Record<string, string> = {
  Design: "bg-rose-50 text-rose-700 border border-rose-200",
  Build: "bg-blue-50 text-blue-700 border border-blue-200",
  Lab: "bg-violet-50 text-violet-700 border border-violet-200",
  Found: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  Log: "bg-orange-50 text-orange-700 border border-orange-200",
};

export function getCategoryBadgeStyle(category: string): Record<string, string> {
  const p = (ART_PALETTES as any)[category];
  if (!p) return {};
  return { backgroundColor: p.paper, color: p.ink, borderColor: p.wash, borderWidth: "1px", borderStyle: "solid" };
}

export const ART_PALETTES: Record<string, { paper: string; ink: string; wash: string; accent: string }> = {
  Design: { paper: "#F5F3EF", ink: "#3A332E", wash: "#E8E0D8", accent: "#C9A98A" },
  Build: { paper: "#EAF0F5", ink: "#30333A", wash: "#D6DEE8", accent: "#7A9CC2" },
  Lab: { paper: "#F4F2F8", ink: "#332F3B", wash: "#E3DFEC", accent: "#8F7CBE" },
  Found: { paper: "#EEF2EE", ink: "#2E3A35", wash: "#DDE3DE", accent: "#7AA88A" },
  Log: { paper: "#FDF0E6", ink: "#3A3330", wash: "#F0DCCA", accent: "#E8A07A" },
};


export const CAT_ABBR: Record<string, string> = {
  Design: "DSN",
  Build: "BLD",
  Lab: "LAB",
  Found: "FND",
  Log: "LOG",
};

export type TagSymbol = "grid" | "shield" | "doubleCircle" | "wave" | "diamond" | "window" | "hex" | "circle";

// 标签 → 符号形态：中英各占一键，取值只允许 TagSymbol 那几种。
export const TAG_SYMBOL_MAP: Record<string, TagSymbol> = {
  // 网格 — 视觉 / 版式 / 图像
  menu: "grid", 菜单: "grid", image: "grid", 图像: "grid",
  // 防护 — 安全 / 校验
  shield: "shield", 防护: "shield", 注入: "shield", 安全: "shield", injection: "shield",
  // 镜像 — 反思 / 自我 / 阅读
  mirror: "doubleCircle", 镜像: "doubleCircle", 自我: "doubleCircle", self: "doubleCircle", reading: "doubleCircle", 阅读: "doubleCircle",
  // 波形 — 声景 / 生活 / 节律
  wave: "wave", rhythm: "wave", 节律: "wave", 节奏: "wave",
  // 菱形 — 情绪 / 感知 / 思想
  emotion: "diamond", 情绪: "diamond", soul: "diamond", 思考: "diamond", essay: "diamond", 随笔: "diamond",
  // 视窗 — 界面 / 终端 / 打印
  print: "window", 打印: "window", window: "window", ui: "window", 界面: "window",
  // 同心圆 — 语言 / AI / 检索
  python: "circle", llm: "circle", ai: "circle", search: "circle", 检索: "circle",
  // 工程 — 架构 / 引擎
  engineering: "hex", 架构: "hex", 引擎: "hex", arch: "hex",
  // 生活 / 时间线 / 随想
  life: "wave", 生活: "wave", 随想: "wave", timeline: "wave",
  // 设计 / 排版 / 字体
  design: "grid", 设计: "grid", typography: "grid", 字体: "grid", 排版: "grid", 留白: "grid",
  // 前端 / Web / 组件
  frontend: "hex", 前端: "hex", web: "hex", component: "hex", css: "hex", nextjs: "hex",
  // 代码片段 / 工具
  snippet: "shield", 代码: "shield", tool: "shield", utility: "shield",
  // 安全
  security: "shield",
};

export function resolveTagSymbol(tags: string[] | undefined): TagSymbol | null {
  if (!tags || tags.length === 0) return null;
  for (const raw of tags) {
    const key = raw.trim().toLowerCase();
    // 精确命中
    if (TAG_SYMBOL_MAP[key]) return TAG_SYMBOL_MAP[key];
    // 模糊包含：中文/英文部分匹配
    for (const [k, v] of Object.entries(TAG_SYMBOL_MAP)) {
      if (key.includes(k.toLowerCase()) || k.toLowerCase().includes(key)) return v;
    }
  }
  return null;
}

// 标签 → 主体场景（8 主符号各 1 个独立 SVG 视觉），分类定色与骨架、标签定场景
export const TAG_SCENE: Record<TagSymbol, string[]> = {
  // 网格：2×2 田字格
  grid: ["menu", "菜单", "image", "design", "typography", "字体", "排版", "留白"],
  // 防护：盾形
  shield: ["shield", "防护", "注入", "安全", "snippet", "代码", "tool"],
  // 镜像：双圆叠影
  doubleCircle: ["mirror", "镜像", "自我", "reading", "阅读"],
  // 波形：生活/随想/节律
  wave: ["wave", "rhythm", "节律", "节奏", "life", "生活", "随想"],
  // 菱形：思考/随笔/感知
  diamond: ["emotion", "情绪", "思考", "essay", "随笔"],
  // 视窗：界面/打印
  window: ["print", "打印", "window", "ui", "界面"],
  // 六边：架构/工程/前端
  hex: ["engineering", "架构", "引擎", "frontend", "前端", "web", "component", "css", "nextjs"],
  // 同心圆：通用/AI/检索
  circle: ["python", "llm", "ai", "search", "检索"],
};

// 解析首个标签的场景符号（已有 resolveTagSymbol），这里返回主标签字符串本身
export function resolveTagPrimary(tags: string[] | undefined): string | null {
  if (!tags || tags.length === 0) return null;
  return tags[0]?.trim() ?? null;
}

export const AUTHOR_BG: Record<string, string> = {
  M: "bg-rose-100 text-rose-700",
  C: "bg-violet-100 text-violet-700",
  Y: "bg-amber-100 text-amber-700",
  D: "bg-blue-100 text-blue-700",
  R: "bg-emerald-100 text-emerald-700",
  J: "bg-orange-100 text-orange-700",
  N: "bg-teal-100 text-teal-700",
  P: "bg-pink-100 text-pink-700",
  A: "bg-zinc-100 text-zinc-700",
  S: "bg-sky-100 text-sky-700",
};
