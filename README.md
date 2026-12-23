# SlowLog · 慢日志

> 慢下来，写点值得读的东西。

一个以**书卷编辑风（Literary Editorial Minimalism）**打造的个人博客与独立写作台。  
基于 Next.js 15 App Router、React 19、Tailwind CSS v4、Prisma PostgreSQL、NextAuth 5 与 Tiptap 3，一套代码同构服务**桌面端 / 移动端 / 平板端 / 写作后台**，中英双语一键切换，写作与阅读共用同一张暖纸。

- **开源仓库**：[github.com/yahajiang/SLOWLOG-1](https://github.com/yahajiang/SLOWLOG-1)
- **内置设计展板**：`/design/showcase.html`（UI 审美、设计思路与交互体验交互式展板）
- **组件画廊与视觉规范**：`public/design/gallery.html` · `docs/design/design-blueprint.md`

---

## 设计理念 · 化繁入简

慢日志不是堆砌挂件的博客模板，而是一间安静的纸上文字工作室：

1. **暖纸与夜墨**：日间取 `#FEFDF9 / #FEFDFA` 暖纸底与冷墨字，叠加低可见度纤维细噪与台灯光晕；夜间切入 `#14110D` 暖黑墨纸与宣纸白字，代码块采用独立深墨色盘（`--code-bg`），日夜均不反相刺眼。
2. **和纸磨砂高模糊**：吸顶顶栏、侧边栏、分类细线索引、全局搜索面板、续读浮条与看图灯箱统一采用四档高模糊磨砂层（`backdrop-blur: 18–32px` + `saturate(130–145%)` + 1px 暖光内描边），文字滑过如隔宣纸。
3. **一镜到底的连续阅读**：原生跨页 `@view-transition` 220ms 柔和溶变 + 1.5px 顶栏路由墨线 + GPU 滑动分类指示线 + 滚过主标题后无缝浮现的文章标题顶栏 + 环轨回顶按钮，全程零位置跳动。
4. **读者效率与沉浸工具**：稍后阅读本地收藏（`B`）、`Aa` 排印偏好浮层（字号 / 行距 / 字族）、专注阅读模式（`F`）、划词摘录复制、全站 `?` 快捷键一览与统一 `⌘K` / `/` 拼音命令面板。
5. **前后台同源审美**：管理后台延续书卷编辑风，配备一体化细线指标账本、写作/分栏/预览三态 Tiptap 3 编辑器、可折叠元数据抽屉与本地版本快照。

---

## 核心特性

| 模块 | 能力一览 |
|---|---|
| **前台阅读体验** | 卷首推荐位 · 分类滑动细线（支持 `?cat=` 同步）· 三列纸面编辑卡 · 随想札记流 · 年表索引 · 无框竖线跟随目录 · 续读进度记忆 · 内置设计展板入口 |
| **全局检索 (`⌘K` / `/`)** | 零外部搜索引擎依赖，支持中英文、**全拼与首字母拼音**即时检索文章/分类/随想，内置稍后阅读、最近阅读与全站快捷指令 |
| **正文与画廊看图** | Tiptap JSON 白名单渲染器 · 独立深墨代码块（行号 + 一键复制）· 点击标题 `#` 复制小节直达链接 · 画廊级图片灯箱（多图翻阅、缩放、旋转、下载） |
| **四棵同构路由树** | 桌面 `/` `/archive` `/posts/[id]` `/tag/[tag]` · 移动 `/m/*`（UA 自动透明改写）· 平板 `/t/*`（`noindex,follow` + canonical 归一桌面）· 后台 `/dashboard/*` 与移动轻后台 `/m/dashboard/*` |
| **写作后台** | Tiptap 3 富文本编辑器（BubbleMenu / 写作-分栏-预览三态 / 自动保存 / 本地快照 / 定时发布）· 文章 / 随想 / 分类 / 媒体库 / 站点设置 / 账号密码独立管理 |
| **内容板块（默认五族）** | **Design 设计**（暖沙）· **Build 开发**（雾蓝）· **Lab 实验**（浅紫）· **Found 发现**（青苔）· **Log 记录**（浅杏）· 支持后台自定义扩展分类 |

---

## 技术栈

| 层级 | 选型 |
|---|---|
| **框架** | Next.js `15.5` (App Router) + React `19` + TypeScript `5` |
| **样式** | Tailwind CSS `v4` (`@tailwindcss/postcss`) + 语义 CSS Custom Properties |
| **数据层** | PostgreSQL + Prisma `6.19` (`@prisma/adapter-pg`) |
| **认证安全** | NextAuth `5` (Credentials + JWT) + bcryptjs + 渐进退避限流 + 角色隔离 + 首次登录强制改密 + CSP 安全头 |
| **编辑器与媒体** | Tiptap `3` + lowlight + Blob / 本地媒体降级 + sharp + `pinyin-pro` + `zod` |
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
| `DATABASE_URL` | 是 | PostgreSQL 连接串（远程建议 `?sslmode=require`） |
| `AUTH_SECRET` | 是 | NextAuth v5 会话密钥（兼容 `NEXTAUTH_SECRET`） |
| `NEXT_PUBLIC_SITE_URL` | 是 | 站点正式 Origin 的唯一真相源（canonical / OG / RSS / sitemap 仅认此值） |
| `NEXTAUTH_URL` | 建议 | 站点根地址 |
| `BLOB_READ_WRITE_TOKEN` | 可选 | 对象存储令牌（缺省自动降级本地/内联） |
| `AUTH_DEFAULT_PASSWORD` | 仅播种时 | `npm run db:seed` 初始化管理员所需初始口令，首次登录后会强制修改 |
| `AUTH_DEFAULT_EMAIL` | 可选 | 默认管理员邮箱（缺省 `admin@slowlog.dev`） |

### 常用命令

```bash
npm run dev          # 本地开发
npm run build        # 生产构建
npm start            # 启动生产服务
npm run lint         # ESLint 全仓校验
npm run perf         # 生产构建 + 包体积预算检查
npm run backup       # 导出数据库六表快照到 backups/
npm run export-md    # 导出全部文章为 Markdown 到 content-export/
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
  SearchPanel.tsx     全局 ⌘K 拼音检索与命令面板
  ReaderTools.tsx     稍后阅读书签与排印设置浮层
  Lightbox.tsx        多图画廊看图灯箱
lib/
  posts.ts            唯一公开可见性规则 publicPostWhere() 与分页查询
  categories.ts       五族色盘与 8 枚标签签名章映射
  i18n.ts             中英双语词典
  page-config.ts      文章级排版与主题回退契约
prisma/               schema.prisma 与 seed.ts
public/design/        内置设计展板（showcase.html）与组件画廊（gallery.html）
docs/                 design/design-blueprint.md · design/tablet-adaptation.md · api/tiptap-contract.md
```

---

## 数据模型（`prisma/schema.prisma`）

共 6 张表（零数据库 enum，状态与角色统一 `String` + `zod` 白名单）：

- `User`：管理员与账号凭据（bcrypt 哈希）
- `Category`：内容分类及双语名称、描述
- `Post`：双语标题/摘要/SEO、Tiptap JSON 正文、标签、`pageConfig`、推荐、浏览数与定时发布时间
- `Note`：双语随想（≤500 字）
- `Media`：媒体文件元信息与尺寸
- `Setting`：站点级配置单例（品牌名、社交链接、默认排版配置与主题）

---

## 开源许可

本项目以 **GPL-3.0** 协议开源：你可以自由使用、学习、修改与再分发，衍生作品须同样以 GPL-3.0 发布并保留版权声明。全文见 [`LICENSE`](./LICENSE)。  
站点原创文章内容采用 **CC BY-NC-SA 4.0** 许可协议。
