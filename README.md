# Hugo Editor

给 Hugo 博客用的本地可视化编辑器（React + MUI / Material Design 3 + Bun）。

指向任意 Hugo 站点目录即可列出 `content/` 下的文章，支持 Markdown 编辑、实时预览、粘贴图片、子叶（多 Markdown）管理。

## 启动

```bash
cd D:/tools/editor
bun install       # 如安装很慢，可用 npm install（两种锁文件都已保留）
bun run dev
```

打开 http://127.0.0.1:5173 。

首次启动会自动向上查找 Hugo 站点（含 `hugo.yaml` / `hugo.toml` 且存在 `content/` 的目录）；
**找不到就进入「选择 Hugo 站点」界面**：可以直接输入路径，或点「浏览…」在目录树里选择
（会标出带 `content` 的目录和 Hugo 站点），选好后写入 `.editor-config.json`，下次直接进入。

也可以显式指定，跳过选择界面：

```bash
bun run dev --root "D:/hugo/blog"          # 站点目录
bun run dev --root "D:/hugo/blog/content"  # 或直接给 content 目录
```

换站点：右上角齿轮 → 站点设置 → 浏览…，随时切换。

生产模式（单端口，构建后由 Bun 直接托管）：

```bash
bun run build
bun run start            # http://127.0.0.1:4321
```

常用参数：`--root <目录>`、`--port 4321`、`--static`。

## 功能

| 功能 | 说明 |
| --- | --- |
| 文章列表 | 扫描 `content/*/`，显示标题、日期、分类、草稿、子叶数，支持搜索与分类筛选 |
| Markdown 编辑 | 工具栏、分栏实时预览（GFM / 数学公式 / 代码高亮） |
| 粘贴图片 | 在编辑器里 `Ctrl+V` 或拖入图片，自动写入**当前文章目录**并插入 `![](文件名)` |
| 图片面板 | 浏览 / 插入 / 复制 Markdown / 删除文章目录内的图片 |
| 图片压缩 | 一键批量压缩 / 转 WebP，自动改写 Markdown 与 frontmatter 里的文件名；粘贴上传可选自动转 WebP |
| 封面上传 | 属性面板里一键上传封面到文章目录，自动填入 `image` 字段并显示缩略图 |
| 动态取色 | 选一个种子色（或从封面图提取主色），实时生成整套 Material You 配色，可切浅色/深色 |
| 子叶管理 | 新建子 Markdown 自动写入 `{{% include "x.md" %}}`；可拖动排序、注册未登记的文件、删除（同步移除 include） |
| Frontmatter | 表单编辑标题 / 日期 / 作者 / 分类 / 标签 / 封面 / 摘要 / slug / draft，保留原 TOML 或 YAML 格式 |
| 源码模式 | 直接编辑包含 Frontmatter 的完整文件 |
| 保存 | `Ctrl/⌘ + S`，可选自动保存（1.8s 防抖） |
| 安全 | 删除文章/子文件不会真删，移动到 `content/.editor-trash/`，可手动恢复 |

## 图片优化

右侧「图片」面板 → 顶部压缩图标（或单张图片上的压缩按钮）：

- **转 WebP**：Hugo 与现代浏览器都支持，实测 jpg 通常再小 25%~75%
- **最大宽度**：超过则等比缩放（默认 1600px，可设 1280 / 1920 / 2560 或保持原始）
- **质量**：默认 88，可调 50–100
- 优化后文件名会变（`a.jpg` → `a.webp`），**主文件、所有子文件以及 frontmatter 的 `image` 字段都会自动改写**
- 原图移到 `content/.editor-trash/images/`，可手动恢复
- 已经是较优体积的图片会跳过，不会越压越大

「上传新图片时自动转 WebP」开关默认开启：粘贴截图 / 拖入图片时直接压缩（≤1600px、q88），插入的 Markdown 直接指向 `.webp`。

> 基于 sharp 实现，支持 jpg / png / webp / tiff；gif（动图）、svg、ico、avif 会自动跳过。

## 主题 / 动态取色

右上角调色板图标：

- 8 个预设种子色，点一下整套配色立刻切换（M3 的 primary / secondary / tertiary / surface 全部由种子推导）
- 支持任意自定义颜色
- 「从封面图取色」：读取当前文章封面，用 Material Color Utilities 提取主色作为种子
- 选择会存在 localStorage，下次打开沿用

默认种子为 MD3 紫罗兰 `#6750A4`。

## 子叶（一篇文章多个 Markdown）

Hugo 的 leaf bundle 里，主文件通过主题的 `include` 短代码引入子文件：

```
content/post/my-note/
├── index.md          # 主文件
├── 01-intro.md       # 子文件
├── 02-detail.md
└── img.png
```

`index.md`：

```markdown
+++
title = "我的笔记"
+++

{{% include "01-intro.md" %}}
{{% include "02-detail.md" %}}
```

编辑器里点右侧「子叶 → 新建」即可创建子文件并自动追加短代码；拖动列表可调整顺序，未登记的文件会显示「未注册」并提供注册按钮。

## 目录结构

```
D:/tools/editor/
├── server/           # Bun HTTP 服务：文件扫描、读写、图片上传/压缩
│   ├── index.ts      # 路由 / 静态资源 / 媒体文件 / 目录浏览
│   ├── content.ts    # 文章、子叶、图片的文件操作
│   ├── images.ts     # 图片压缩、改名、引用改写
│   ├── imaging.ts    # sharp 封装（缩放 / 转 WebP）
│   └── frontmatter.ts# TOML / YAML frontmatter 解析与序列化
├── src/              # React 前端（MUI + MD3 主题）
└── scripts/dev.ts    # 同时启动 API 与 Vite
```

## 说明

- 依赖安装使用 `bunfig.toml` 中配置的 npmmirror 镜像，如在其他网络环境可自行删除该文件。
- 编辑器只读写站点 `content/` 目录，不会执行 Hugo 构建；预览为前端渲染，`include` 短代码会被展开显示。
- 保存时若只改动正文，会保留 frontmatter 原始文本，避免无意义的格式变动。
- 站点选择记录在 `.editor-config.json`（已 gitignore），删除后下次启动会重新进入选择界面。
