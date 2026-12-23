# SlowLog · 慢日志

> 慢下来，写点值得读的东西。

一个以**书卷编辑风（Literary Editorial Minimalism）**打造的个人博客与独立写作台。  
基于 Next.js 15 App Router、React 19、Tailwind CSS v4、Prisma / Neon PostgreSQL、NextAuth 5 与 Tiptap 3，一套代码同构服务**桌面端 / 移动端 / 平板端 / 写作后台**，中英双语一键切换，写作与阅读共用同一张暖纸。

- **开源代码仓库（无数据纯净版）**：[github.com/yahajiang/SLOWLOG-1](https://github.com/yahajiang/SLOWLOG-1)
- **完整个人仓库（含内容备份）**：[github.com/yahajiang/slowlog](https://github.com/yahajiang/slowlog)
- **生产托管与数据库**：Vercel · Neon Serverless PostgreSQL
- **组件与视觉规范**：`public/design/gallery.html` · `docs/design/design-blueprint.md`

---

## 设计理念 · 化繁入简

慢日志不是堆砌挂件的博客模板，而是一间安静的纸上文字工作室：

1. **暖纸与夜墨**：日间取 `#FEFDF9 / #FEFDFA` 暖纸底与冷墨字，叠加低可见度纤维细噪与台灯光晕；夜间切入 `#14110D` 暖黑墨纸与宣纸白字，代码块采用独立深墨色盘（`--code-bg`），日夜均不反相刺眼。
2. **和纸磨砂高模糊**：吸顶顶栏、分类细线索引、全局搜索面板、续读浮条与看图灯箱统一采用高模糊微增饱和磨砂层（`backdrop-blur: 22–32px` + `saturate(135–145%)` + 1px 暖光内描边），文字滑过如隔宣纸。
3. **无框书卷排印**：卡片去除厚重外框、投影与压在封面上的角标贴纸；正文坚守 `17px / 1.9` 舒适阅读节奏，由 `Noto Serif SC` + `Cormorant Garamond` 承担书卷大标，`Plus Jakarta Sans` 负责界面理性，`JetBrains Mono` 处理编号、日期与代码。
4. **三轴自动版画封面**：`CoverArt` 由**分类定纸色 × 标题哈希定 8 套拼贴构图 × 主标签定 8 枚签名章**稳定派生，静态克制、零人工配图负担。
5. **零跳动微交互**：路由淡入不劫持 `sticky/fixed`；Hero 切篇锁定最小高度、分类切换冻结展示态后淡出替换、目录采用 CSS Grid 折展、归档时间轴圆点像素级锁线、首屏卡片静默直出。

---

## 核心特性

| 模块 | 能力一览 |
|---|---|
| **前台阅读体验** | 书卷卷首推荐位 · 分类细线筛选（支持 `?cat=` 同步）· 舒展三列纸面编辑卡 · 随想札记流 · 年表索引 · 无框竖线跟随目录 · 续读进度记忆（桌面 + 移动齐平）· 一键复制/分享链接 |
| **全局检索 (`⌘K` / `/`)** | 零外部搜索引擎依赖，支持中文、英文、**全拼与首字母拼音**即时检索文章/分类/随想；键盘 `↑↓` 自动滚入视野、打开锁滚、关闭恢复焦点，按当前设备树自动路由 |
| **正文与画廊看图** | Tiptap JSON 白名单渲染器 · 独立深墨代码块（行号 + 一键复制）· 点击标题 `#` 复制小节直达链接 · 画廊级图片灯箱（同篇多图 `←/→` 翻阅、双击缩放、旋转、下载） |
| **四棵同构路由树** | 桌面 `/` `/archive` `/posts/[id]` `/tag/[tag]` · 移动 `/m/*`（UA 自动透明改写）· 平板 `/t/*`（`noindex,follow` + canonical 归一桌面）· 后台 `/dashboard/*` 与移动轻后台 `/m/dashboard/*` |
| **写作后台** | Tiptap 3 富文本编辑器（BubbleMenu / FloatingMenu / 分栏实时预览 / 自动保存 / 本地快照历史 / 定时发布）· 文章 / 随想 / 分类 / 媒体库 / 站点设置 / 密码安全 |
| **内容板块（默认五族）** | **Design 设计**（暖沙）· **Build 开发**（雾蓝）· **Lab 实验**（浅紫）· **Found 发现**（青苔）· **Log 记录**（浅杏） |

---

## 技术栈

| 层级 | 选型 |
|---|---|
| **框架** | Next.js `15.5` (App Router) + React `19` + TypeScript `5` |
| **样式** | Tailwind CSS `v4` (`@tailwindcss/postcss`) + 语义 CSS Custom Properties |
| **数据层** | Neon PostgreSQL + Prisma `6.13` (`@prisma/adapter-pg`) |
| **认证安全** | NextAuth `5` (Credentials + JWT) + bcryptjs + 渐进退避限流 + 首次登录强制改密 + CSP 安全头 |
| **编辑器与媒体** | Tiptap `3` + lowlight + Vercel Blob + sharp + `pinyin-pro` + `zod` |
| **SEO 与订阅** | 动态 `sitemap.xml` / `robots.txt` / `rss.xml` / PWA `manifest.webmanifest` / 服务端封面图 `/api/covers/[id]` |

---

## 快速开始

```bash
# 1. 安装依赖（postinstall 自动生成 Prisma Client）
npm install

# 2. 配置环境变量
cp .env.example .env

# 3. 推送数据库结构并初始化分类、管理员与默认设置
npx prisma db push
npm run db:seed

# 4. 启动本地开发服务器（http://localhost:3000）
npm run dev
```

### 环境变量

| 变量 | 必需 | 说明 |
|---|---|---|
| `DATABASE_URL` | 是 | PostgreSQL / Neon 连接串（远程建议 `?sslmode=require`） |
| `AUTH_SECRET` | 是 | NextAuth v5 会话密钥（兼容 `NEXTAUTH_SECRET`） |
| `NEXT_PUBLIC_SITE_URL` | 是 | 站点正式 Origin 的唯一真相源（canonical / OG / RSS / sitemap 仅认此值） |
| `NEXTAUTH_URL` | 建议 | 站点根地址 |
| `BLOB_READ_WRITE_TOKEN` | 可选 | Vercel Blob 媒体存储令牌（缺省自动降级本地/内联） |
| `AUTH_DEFAULT_PASSWORD` | 仅播种时 | `npm run db:seed` 初始化管理员所需初始口令，首次登录后会强制修改 |
| `AUTH_DEFAULT_EMAIL` | 可选 | 默认管理员邮箱（缺省 `admin@slowlog.dev`） |

### 常用命令

```bash
npm run dev          # 本地开发（含开发期数据库不可达自动回退本地备份预览）
npm run build        # 生产构建
npm start            # 启动生产服务
npm run lint         # ESLint 全仓校验
npm run perf         # 生产构建 + 包体积预算检查
npm run backup       # 导出数据库六表快照到 backups/
npm run export-md    # 导出全部文章为 Markdown 到 content-export/
node scripts/publish-both.mjs        # 双仓发布干跑审计（不推送）
node scripts/publish-both.mjs --yes  # 同步私人全量仓（slowlog）与清洗开源仓（SLOWLOG-1）
```

---

## 目录结构

```text
app/
  (shell)/            桌面首页 / 归档 / 登录 + 列表组级加载壳
  posts/[id]/         桌面文章阅读页
  tag/[tag]/          标签聚合页
  m/  t/              移动端（含 /m/dashboard 轻后台）与平板路由树
  dashboard/          桌面写作后台（概览 / 文章与编辑器 / 随想 / 分类 / 媒体 / 设置 / 改密）
  api/                公开读接口与鉴权写接口（posts / categories / thoughts / media / settings / search-index / covers / auth / health）
  rss.xml/            RSS 订阅 · sitemap.ts · robots.ts · manifest.ts
components/
  editor/             Tiptap 3 编辑器与白名单阅读渲染器 PostRenderer
  dashboard/ mobile/  后台与移动端专属组件
  ui/                 基础原语（Button / Input / Panel / Dialog / Toast / Badge 等）
  CoverArt.tsx        三轴确定性版画封面引擎
  SearchPanel.tsx     全局 ⌘K 拼音检索面板
  Lightbox.tsx        多图画廊看图灯箱
lib/
  posts.ts            唯一公开可见性规则 publicPostWhere() 与分页查询
  dev-backup.ts       仅开发环境使用的本地备份预览回退
  categories.ts       五族色盘与 8 枚标签签名章映射
  i18n.ts             中英双语词典
  page-config.ts      文章级排版与主题回退契约
prisma/               schema.prisma 与 seed.ts
scripts/              备份、导入导出、双仓清洗发布脚本 publish-both.mjs
docs/                 project-map.md · design/design-blueprint.md · api/tiptap-contract.md
```

---

## 数据模型（`prisma/schema.prisma`）

共 6 张表（零数据库 enum，状态与角色统一 `String` + `zod` 白名单）：

- `User`：管理员与账号凭据（bcrypt 哈希）
- `Category`：五族分类及双语名称、描述
- `Post`：双语标题/摘要/SEO、Tiptap JSON 正文、标签、`pageConfig`、推荐、浏览数与定时发布时间
- `Note`：双语随想（≤500 字）
- `Media`：媒体文件元信息与尺寸
- `Setting`：站点级配置单例（品牌名、社交链接、默认排版配置与主题）

---

## 双仓维护约定

本项目通过 `scripts/publish-both.mjs` 自动维护两份仓库：

- **`yahajiang/slowlog`（全量仓）**：保留个人完整内容备份与文档。
- **`yahajiang/SLOWLOG-1`（开源纯净仓）**：经 `git-filter-repo` 彻底剔除 `backups/`、`content-export/`、`public/uploads/`、`mobile-preview/` 与内部审查文档，并做全历史与工作树双重禁用路径扫描，保证零敏感数据与个人内容泄漏。

---

## 开源许可

本项目以 **GPL-3.0** 协议开源：你可以自由使用、学习、修改与再分发，衍生作品须同样以 GPL-3.0 发布并保留版权声明。全文见 [`LICENSE`](./LICENSE)。  
站点原创文章内容采用 **CC BY-NC-SA 4.0** 许可协议。
