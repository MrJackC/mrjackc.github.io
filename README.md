# Jason's Space

> 保持好奇，持续折腾。—— 全栈开发者的 3D 数字孪生个人空间与博客

[![Live Site](https://img.shields.io/badge/Live-mrjackc.github.io-8bf6c9?style=flat-square&logo=githubpages&logoColor=090d10)](https://mrjackc.github.io/)
[![Astro](https://img.shields.io/badge/Astro-5.13-FF5D01?style=flat-square&logo=astro&logoColor=white)](https://astro.build/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](./LICENSE)

基于 [Fuwari](https://github.com/saicaca/fuwari) 内容体系二次开发，采用 **石墨黑 + 电光薄荷 + 薰衣草紫** 深浅双主题，结合 Three.js / WebGL 实时渲染与静态站点生成（SSG），零后端依赖即可部署至 GitHub Pages。

🌐 **在线访问**：<https://mrjackc.github.io/>

**电厂大屏**：首页「我的互联网据点」或「我的网站」中的「电厂大屏」可打开独立的 `/plant/` 页面。页面保留三维厂区、设备/告警定位、工艺线路、交互图表及全屏，使用固定演示数据，无需登录或启动电力系统后端。代码位于 `public/plant/`，是独立的静态副本，不影响电力系统内的 Vue 版本；资源来源与维护说明见 [大屏说明](public/plant/README.md)。

---

## ✨ 核心特性

### 1. 首页 3D 滚动叙事与数字孪生舞台
- **三幕吸顶滚动镜头**：第一幕展示悬浮极客工作台，随滚动曲幕上掀并推近镜头，Q 版萌宠机器人跃至中央全息圆台；第二至第三幕触发世界坐标 Y 轴激光扫描，逐层重构为菲涅尔边缘光全息形态，并投影个人档案与可交互技术栈卡片。
- **多视图数字孪生切换**：右上角一键切换 **`实体（SOLID）`**、**`孪生蓝图（TWIN）`**（透出桌面内部电路与发光棱线）与 **`透视（X-RAY）`**（透视机器人内部旋转能源核心双陀螺仪、中枢脊柱、紫晶 AI 大脑与关节节点）。
- **物理桌面实时联动**：
  - **键盘映射**：敲击真实键盘，3D 机械键盘对应键帽实时下压高亮，显示器底栏同步提示，机器人随之点头晃耳回应；
  - **本地时钟 & 空间引脚**：桌面微型 LED 时钟实时同步本地 `HH:MM:SS`，支持开启 3D 投影空间数据引脚；
  - **手动激光剖切 & 真实遥测**：支持滑块手动精调 `000%–100%` 激光剖切高度，实时显示客户端时钟、相机 `YAW / PITCH` 角度与实测 `FPS`。
- **性能与渐进降级**：Three.js 仅在首页懒加载（其他页面零加载），离屏/隐藏自动暂停 RAF，WebGL 不可用时无缝回退本地 SVG 预览。

### 2. Q 版萌宠陪伴机器人
- 支持 **挥手、击掌、转一圈、能量蓄力** 四种有限时长动作与目光跟随、空闲休眠。
- 选择 Java / Spring / Vue / JavaScript / CSS 技术卡片时，机器人同步在掌心托起对应本地 SVG 全息投影，并与桌面显示器、悬浮标牌实时联动。

### 3. 编辑风作品画廊与详情页
- 首页采用圆角独立画廊舞台、倾斜 `SELECTED` 贴纸标题与 2×2 双列网格（含末尾虚线 `+ 开启下一个想法` 联系卡）。
- 支持滚动驱动反向缩放遮罩入场、悬停柔和外底板浮现、右上角毛玻璃 `↗` 徽章、独立 `#project-dialog` 大图预览与一键 **「投到 3D 屏幕」**。
- 每个作品均生成独立静态详情页（`/projects/<id>/`），内置可点击的交互式架构流程演示。

### 4. 博客、精选收藏与全站体验
- **全站快捷搜索（`Ctrl + K` / `Cmd + K`）**：毫秒级本地检索文章、作品、精选收藏、页面导航与深浅色主题切换。
- **双主题持久化**：默认石墨黑，显式切换后本地记忆偏好，深浅色均保持高对比度。
- **联系二维码弹窗**：内置个人微信二维码（`public/wechat.jpg`）与当前网站访问二维码，支持扫码或长按保存。

---

## 🛠 技术栈

| 分类 | 技术方案 |
| :--- | :--- |
| **站点框架** | Astro 5.13（静态生成 + Sitemap + RSS） |
| **3D 与图形** | Three.js 0.187 + 自定义 GLSL 着色器 + OrbitControls |
| **语言与样式** | TypeScript 5.9 + 原生 CSS 变量（深浅双主题） |
| **内容与搜索** | Astro Content Collections + Markdown / KaTeX + Expressive Code + Pagefind |
| **质量工具** | Astro Check + Biome Lint + Node Test Runner + pnpm 9.14.4 |

---

## 📂 项目结构

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages 自动构建与部署工作流
├── public/
│   ├── media/                     # 文章封面与静态配图
│   ├── projects/                  # 作品本地预览图（SVG）
│   ├── tech/                      # 技术栈图标（Devicon MIT）
│   └── wechat.jpg                 # 个人微信联系二维码
├── scripts/
│   └── new-post.js                # 一键生成新文章脚本
├── src/
│   ├── components/                # 3D 舞台、技术栈、作品画廊、命令面板等组件
│   ├── content/posts/             # Markdown 博客文章
│   ├── data/                      # personal.ts / projects.ts / collections.ts / architectures.ts
│   ├── layouts/                   # SiteLayout.astro（共享导航、页脚、主题与联系弹窗）
│   ├── pages/                     # 首页、博客、文章、作品详情、精选收藏、关于、404、RSS
│   ├── plugins/                   # Markdown 路径基准、阅读时间与摘要插件
│   ├── scripts/                   # Three.js 场景、机器人骨骼、画廊动效与交互逻辑
│   ├── styles/                    # 全局皮肤、3D 舞台、作品与详情页样式
│   └── utils/                     # URL 子路径前缀与文章排序工具
└── tests/                         # 路径与内容链接单元测试
```

---

## 🚀 本地开发

环境要求：**Node.js 22+**（无需全局安装 pnpm，脚本通过 `npx pnpm@9.14.4` 执行）。

```powershell
# 1. 安装依赖
npx --yes pnpm@9.14.4 install

# 2. 启动本地开发服务器（默认 http://127.0.0.1:4321/）
npx --yes pnpm@9.14.4 dev --host 127.0.0.1
```

### 常用校验与构建命令

```powershell
npx --yes pnpm@9.14.4 check      # Astro / TypeScript 类型检查
npx --yes pnpm@9.14.4 lint       # Biome 代码规范检查
npx --yes pnpm@9.14.4 test       # 运行单元测试
npx --yes pnpm@9.14.4 build      # 生产构建并生成 Pagefind 索引
npx --yes pnpm@9.14.4 preview    # 本地预览生产构建产物
```

---

## 🎨 自定义资料

主要通过 `src/data/` 下的 TypeScript 配置文件集中维护：

| 文件 | 配置项 | 说明 |
| :--- | :--- | :--- |
| `src/data/personal.ts` | `name`、`role`、`heroLines`、`intro`、`about` | 个人昵称、身份、首页两行主标题与简介 |
| `src/data/personal.ts` | `techStack` | 首页技术卡片、3D 显示器、悬浮标牌与掌心全息统一数据源 |
| `src/data/personal.ts` | `wechatQr`、`websiteQrTarget`、`email`、`github` | 联系二维码路径（默认 `/wechat.jpg`）、站点网址与可选联系方式 |
| `src/data/projects.ts` | `projects` | 首页作品卡片、大图弹窗、3D 投屏及 `/projects/[id]/` 详情页内容 |
| `src/data/collections.ts` | `collections` | `/collections/` 精选资源收藏列表 |
| `src/data/architectures.ts` | `architectures` | 作品详情页交互式架构流程演示节点 |

---

## ✍️ 发布文章

```powershell
npx --yes pnpm@9.14.4 new-post my-first-post
```

生成的文章位于 `src/content/posts/my-first-post.md`，Frontmatter 示例：

```yaml
---
title: 我的第一篇文章
published: 2026-11-25
description: 一句话概括文章内容
image: /media/my-cover.jpg
tags: [技术, 随记]
category: 工程实践
kind: 原创
draft: false
---
```

- `kind` 支持 `原创`、`整理`、`转载`、`示例`（转载可补充 `sourceAuthor` 与 `sourceUrl`）。
- `draft: true` 仅在本地开发可见，生产构建自动排除（含页面、列表、RSS 与快捷搜索）。
- 仓库内置 `.pages.yml`，可选连接 [Pages CMS](https://pagescms.org/) 进行网页端 Markdown 编辑。

---

## ☁️ 部署到 GitHub Pages

1. 将代码推送到 GitHub 仓库的 `main` 分支（根域名仓库名为 `<用户名>.github.io`，或任意子路径仓库名）。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。
3. 每次推送 `main`，`.github/workflows/deploy.yml` 会自动读取 `origin` 与 `base_path`，完成安装、检查、构建与发布。

如需本地模拟子路径生产构建（PowerShell）：

```powershell
$env:SITE_URL = 'https://mrjackc.github.io'
$env:BASE_PATH = '/your-repo'
npx --yes pnpm@9.14.4 build
Remove-Item Env:SITE_URL, Env:BASE_PATH
```

---

## 📄 致谢与许可

- 上游内容工具参考自 [saicaca/fuwari](https://github.com/saicaca/fuwari)（MIT License，详见 [LICENSE](./LICENSE)）。
- 技术栈图标来自 [Devicon](https://devicon.dev/)（MIT License），均已本地化存放于 `public/tech/`。
- 示例配图来源于 [Unsplash](https://unsplash.com/) 并已本地化存放于 `public/media/`。
