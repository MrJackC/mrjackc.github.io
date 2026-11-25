# Jason's Space · 个人展示与博客

基于 [Fuwari](https://github.com/saicaca/fuwari) 二次开发的全栈开发者个人网站预览。采用石墨黑与电光薄荷色、真实 Three.js 三维工作台，展示 Java、Spring、Vue、JavaScript 和 CSS 技术栈。首页、博客、网站收藏与关于页保持统一。包含手机适配、深浅色切换、文章搜索与分类、联系二维码弹窗。

首次访问默认深色；显式切换后记住偏好。首页采用全视口吸顶的三幕滚动 3D 叙事与**数字孪生（Digital Twin）交互舞台**（Three.js / WebGL + 自定义 GLSL 着色器与 OrbitControls）：第一幕展示原创悬浮极客工作台（显示器、支持真实物理键盘敲击同步下压高亮的 3D 机械键盘、同步本地真实 `HH:MM:SS` 时间的桌面微型 LED 时钟、Q 版萌宠小机器人与悬浮技术标牌，并可开启 3D 空间数据引脚）；随页面向下滚动曲幕上掀，工作台退场、镜头推近，萌宠机器人跃至中央全息圆台；第二至第三幕由底部向上触发真实世界坐标 Y 轴激光剖切扫描（亦支持右上角滑块手动精调 `000%–100%` 剖切面高度），圆台同步显示进度计数并呈现 3D 投影锚点档案与可交互技术栈卡片。右上角数字孪生控制台支持一键切换 **实体（SOLID） / 孪生蓝图（TWIN，含桌面内部电路与线框网格） / 透视（X-RAY，透视机器人内部旋转能源核心、中枢脊柱、大脑晶核与关节节点）** 三种观察模式，并实时显示真实客户端时钟、相机 `YAW / PITCH` 角度、实测 `FPS` 与最近同步按键。支持鼠标微视差、拖动旋转与底部极简悬浮操控栏；触屏保留页面纵向滚动，离屏/隐藏自动暂停，WebGL 不可用或上下文丢失时显示本地静态预览。三维模块仅在首页懒加载，其他页面不加载 Three.js。

首页技术卡片支持鼠标、触屏和键盘选择（Tab / Enter / Space，也支持左右方向键）。选择会同步上方显示器内容、强调色与对应三维标牌；动画暂停时也会更新，且不会重置视角或自动播放。三维不可用时，下方的文字说明仍可正常切换。标志 SVG 来自 Devicon，存放在 `public/tech/`，附来源与 MIT 许可证；仅从自己的网站加载。

## 本地查看

建议 Node.js 22。项目固定使用 pnpm 9.14.4，无需全局安装 pnpm：

```powershell
npx --yes pnpm@9.14.4 install
npx --yes pnpm@9.14.4 dev --host 127.0.0.1
```

打开终端显示的地址，通常是 <http://localhost:4321/>。

```powershell
npx --yes pnpm@9.14.4 check
npx --yes pnpm@9.14.4 lint
npx --yes pnpm@9.14.4 test
npx --yes pnpm@9.14.4 build
npx --yes pnpm@9.14.4 preview --host 127.0.0.1
```

## 换成自己的资料

主要编辑 `src/data/personal.ts`：

| 配置                                      | 用途                                                                |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `name`、`initials`、`siteName`            | 昵称、头像字母、站名                                                |
| `role`、`techStack`、`now`                | 开发者身份、技术栈与首页「数字孪生 · Now 切片墙」的近期折腾与工程信条 |
| `headline`、`heroLines`、`intro`、`about` | 站点描述、首页两行大标题、简介、关于我；大标题建议每行 4–6 个汉字   |
| `avatar`                                  | 可选头像图片路径，如 `/media/avatar.jpg`                            |
| `interests`                               | 兴趣标签                                                            |
| `websites`                                | 网站、作品、社交主页链接卡片                                        |
| `email`、`github`                         | 可选真实联系方式；空值不显示                                        |
| `wechatQr`                                | 微信二维码图片路径，如 `/media/wechat.png`                          |
| `websiteQrTarget`                         | 网站二维码的真实完整网址                                            |
| `websiteQrIsDemo`                         | 换成真实网址后设为 `false`                                          |

图片存放在 `public/media/`，用于文章与关于页。基础布局在 `src/styles/site.css`；极客视觉与主题颜色在 `src/styles/geek.css`；首页三维场景样式在 `src/styles/workstation.css`，入口在 `src/components/OrbitalCore.astro`，模型和交互逻辑在 `src/scripts/workstation-scene.ts`。

每项 `techStack` 的 `id` 是稳定选择标识，`logo` 是本地 SVG 路径，`description` 是展示用途的简短说明，`color` 为十六进制强调色。技术卡片位于 `src/components/TechDeck.astro`，样式在 `src/styles/tech-deck.css`；卡片与三维场景使用同一份配置。

当前昵称、介绍、兴趣与文章是视觉示例，未验证为站点主人的真实资料。网站卡片中的 GitHub、Astro 是公开站点示例，不能冒充个人作品。微信没有绑定账号；演示二维码实际指向 `https://example.com/`，正式使用前请替换。

## 替换作品与使用快捷搜索

作品在 `src/data/projects.ts` 中集中配置：`id` 保持唯一、稳定，`title` / `description` / `purpose` 是标题、简述与用途，`stack` 是技术选型，`preview` 是 `public/` 下的本地预览图路径，`color` 控制强调色。`liveUrl` / `sourceUrl` 选填，未填写时不显示入口；本地绝对路径会自动带上部署子路径，外链请使用完整 HTTPS 地址。

当前 Orbit 灵感工作台、Shelf 数字收藏室、Form 界面实验室都是 **原创展示概念**，并非已经上线的个人产品。预览图位于 `public/projects/`，由本项目绘制，没有第三方截图依赖。替换为真实作品、图片与介绍后，将对应的 `sample` 改为 `false`；首页标签与快捷搜索会同步变化。建议预览图使用 16:10 比例，也支持其他比例等比投屏。

首页作品区采用圆角独立画廊舞台、倾斜 `SELECTED` 贴纸标题与极简 2×2 双列网格（含末尾虚线 `+ 开启下一个想法` 联系卡片），支持随滚动平滑触发的反向缩放遮罩入场动画（外框由小放大同时内图反向回缩）、悬停柔和外底板浮现、内图微放大与精细指针磁吸 `↗` 跟随光标。点击作品封面或标题进入 `/projects/作品ID/` 详情页；点击「放大预览」打开 `#project-dialog` 大图弹窗；「投到 3D 屏幕」回到上方工作台并同步显示器画面，投屏不会重置视角或自动播放动画；暂停或减少动态效果时仍可切换。无 WebGL 或无 JavaScript 时，作品介绍、详情链接与原图直链照常可用。

详情内容同样来自 `projects.ts`：`problem` 是问题背景，`designChoices` 是带标题的设计取舍，`highlights` 是细节列表，`architecture` 选择对应的流程方案。当前示例全部采用设计提案措辞，技术标签表示方案选型，不代表已实现的服务。详情页由 `src/pages/projects/[id].astro` 静态生成。首页、详情和三维屏幕共用 `ProjectPreview.astro` / `project-preview.ts` 的大图弹窗。

可以直接点三维显示器（作品模式打开大图、技术模式定位卡片）、技术标牌或机器人。鼠标拖动与触屏滚动不会当作点击。模型下方保留「放大屏幕作品 / 查看当前技术」与四个原生机器人动作按钮，供键盘和无 WebGL 访问。

机器人可以挥手、击掌、转一圈、能量蓄力；每个动作在约 2–3.4 秒内结束，连续选择以最新动作替换，不排队叠加。暂停或减少动态效果时选择动作，会显示对应的静态姿态与文字反馈，不自动播放；主动播放后继续。点击机器人与「挥手」走同一条命令路径。正常播放时，鼠标可以引导头部与目光，空闲约 16 秒后闭眼休息，移动鼠标或互动唤醒；拖动模型时暂停跟随。离屏、标签页隐藏与暂停都会冻结角色时间。

选择技术后，机器人在手中托起对应的本地标志全息投影，含光环与扫描线；与显示器、标牌使用同一技术配置和图片。明确选择技术或作品会取消当前机器人动作，立即切换展示；即使动作正处于暂停定格，也不会要求先播放，且暂停状态保持不变。切换作品时收起投影，动作自然结束或休眠唤醒后恢复当前技术。缺失图片时使用文字标志。投影和粒子不挡住模型点击。角色关节与姿态在 `src/scripts/robot-rig.ts`，按钮与命令类型在 `src/data/robot.ts`，共享动作入口为 `src/scripts/workstation-actions.ts`；全部动画由工作台原有的一条 RAF 驱动，几何、材质和纹理纳入统一释放流程。

全站导航中的搜索按钮，或 **Ctrl+K / Cmd+K**，打开快捷搜索。支持文章标题、标签、摘要，作品名称、技术选型，收藏来源与推荐，以及页面导航和主题切换；不是正文全文搜索。使用上下方向键选择，Enter 打开，Escape 关闭；手机点击搜索图标即可。生产构建通过现有 `getSortedPosts()` 排除草稿。搜索不需要服务端或第三方 API。

作品组件 / 样式在 `src/components/ProjectGallery.astro`、`src/styles/projects.css`；场景选择契约在 `src/scripts/tech-selection.ts`，所有入口使用 `selectWorkstation()` 更新模式与选择后再通知渲染器。快捷搜索在 `src/components/CommandPalette.astro` 和 `src/scripts/command-palette.ts`，主题动作与顶部按钮共用 `src/scripts/theme.ts`。

## 数字孪生 Now 切片墙、项目架构与精选收藏

首页技术栈下方提供「数字孪生 · Now 状态切片墙」（`src/components/TwinNowWall.astro`、`src/styles/twin-now.css`、`src/scripts/twin-now.ts`），展示来自 `personal.ts` 的近期折腾方向（支持点击切换详情）、基于真实浏览器本地时钟的昼夜节律与今日/年度进度、可切换节律并支持悬停调相的交互式双波信号示波器，以及个人工程信条；不捏造任何服务端指标或定位数据，无 JavaScript 时仍完整可读。

`src/data/architectures.ts` 与 `ArchitectureFlow.astro` 继续为各作品详情页提供可点击的架构流程讲解（Orbit 详情页展示全栈节点流程，Shelf 与 Form 展示各自前端流程，无 JavaScript 时保留所有架构说明）。替换真实项目时，应同步填写准确架构。

`/collections/` 是精选资源收藏，和用于个人据点的 `/websites/` 分开。编辑 `src/data/collections.ts` 的 `title`、`publisher`、`url`、`category`、`tags`、`description` 与 `recommendation`，可替换为自己的推荐。当前七条是官方文档及开源项目的起步推荐；使用原始来源链接和本地简述，不抓取或转载正文。分类、单个标签和关键词组合筛选，支持无结果与重置；无 JavaScript 时全部卡片与外链仍可用。快捷搜索可以定位具体收藏卡片。

## 发布一篇文章

```powershell
npx --yes pnpm@9.14.4 new-post my-first-post
```

编辑生成的 `src/content/posts/my-first-post.md`，示例：

```yaml
---
title: 我的第一篇文章
published: 2026-11-23
description: 一句话概括内容
image: /media/my-cover.jpg
tags: [生活, 分享]
category: 生活随记
kind: 原创
draft: false
---
```

正文使用 Markdown。`kind` 支持 `原创`、`整理`、`转载`、`示例`；转载可增加 `sourceAuthor` 和 `sourceUrl`，文章末尾会显示来源。封面使用 `/media/` 路径或完整 HTTPS 地址。`draft: true` 的文章只在开发时预览，不进入正式构建。

## 网页编辑后台（可选）

已经提供 `.pages.yml`，映射真实文章字段与图片目录。把仓库上传到 GitHub 后，在 [Pages CMS](https://pagescms.org/) 登录并连接仓库，即可在浏览器里新增文章、上传图片与编辑 Markdown。后台服务尚未连接，当前原型没有假装登录或保存功能。个人配置暂时编辑 TypeScript 文件；后续可以按实际需求增加独立资料管理。

## 部署到 GitHub Pages

1. 将项目放入自己的 GitHub 仓库，默认分支为 `main`。
2. 仓库 Settings → Pages → Source 选择 **GitHub Actions**。
3. 推送代码，`.github/workflows/deploy.yml` 会自动构建发布。
4. 工作流从 GitHub Pages 自动读取域名与仓库路径，支持 `用户名.github.io` 和 `用户名.github.io/仓库名/`。绑定自定义域名后同样读取对应设置。
5. 在个人配置中更新真实二维码网址；真实社交信息自行添加。

手动构建子路径示例（PowerShell）：

```powershell
$env:SITE_URL = 'https://your-name.github.io'
$env:BASE_PATH = '/your-repository'
npx --yes pnpm@9.14.4 build
Remove-Item Env:SITE_URL, Env:BASE_PATH
```

站内链接、封面和静态资源会自动带上 `BASE_PATH`。上线时无需改源码中的路径。

## 目录与来源

- `src/data/personal.ts`：个人资料与卡片配置。
- `src/data/projects.ts`、`architectures.ts`、`collections.ts`：作品详情、流程方案、精选资源。
- `src/pages/`：首页、作品详情、精选收藏、博客、文章、网站、关于与 404。
- `src/layouts/SiteLayout.astro`：共享导航、页脚、主题与联系弹窗。
- `src/content/posts/`：文章。
- `src/utils/`、`src/plugins/`：保留和适配的 Fuwari 内容、URL、阅读时间与 Markdown 处理。

上游：[saicaca/fuwari](https://github.com/saicaca/fuwari)，导入基准提交 `6d39b0dec41282e7852e23e032998a5789abee28`。原 MIT 许可证保留在 `LICENSE`。本项目重新设计了展示层，保留了 Fuwari 的内容结构与工具；不直接套用其原有 Swup 页面布局。

风景与工作台示例图片来自 [Unsplash](https://unsplash.com/)，已下载到本地避免运行时依赖远程图床。正式上线可替换为自己的图片。示例文章是为此预览编写的演示内容。
