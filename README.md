<h1 align="center">浩Nice</h1>

<p align="center"><strong>HaoNice</strong> · 本地优先的 Markdown 公众号排版桌面软件<br />Local-first Markdown layout desktop app for WeChat</p>

<p align="center">中文名：<strong>浩Nice</strong> ｜ English Name: <strong>HaoNice</strong></p>

参照 [mdnice 编辑器](https://editor.mdnice.com/) 写作体验实现的**本地桌面端 Markdown 公众号排版软件**。它是一个真正的 Windows 桌面程序：双击 `HaoNice.exe` 直接打开独立应用窗口，**不经过浏览器、不启动本地网页服务、不需要安装 Node.js**。

![浩Nice 桌面版](docs/screenshots/desktop.png)

## 立即使用

任选一种方式启动：

1. **双击项目根目录的 `启动 浩Nice.bat`**（中文用户推荐）或 **`Start HaoNice.bat`**（English users）；
2. 或者直接双击 **`release\HaoNice-1.4.5-win32-x64\HaoNice.exe`**。

> **从 GitHub 下载**：前往 [Releases](https://github.com/wh1090220084/HaoNice/releases/latest) 下载自解压版 `HaoNice-1.4.5-win32-x64-SFX.exe` 或绿色版 `HaoNice-1.4.5-win32-x64.zip`，解压后双击其中的 `HaoNice.exe` 即可使用（无需安装 Node.js）。

> - 如果之前版本还开着，请先关闭旧的 MarkNice / HaoNice 窗口，再运行启动脚本；脚本检测到旧进程时会提示先关闭。
> - `release\HaoNice-1.4.5-win32-x64\` 是完整的绿色版程序目录，可以整体复制到任意位置使用；**不要只单独复制 `HaoNice.exe` 一个文件**，它需要同目录下的资源文件。
> - 想放到桌面：右键 `HaoNice.exe` → 发送到 → 桌面快捷方式，或右键 `启动 浩Nice.bat` → 发送到 → 桌面快捷方式。
> - 本程序未购买商业代码签名证书，首次运行如果 Windows SmartScreen 提示“未知发布者”，点击「更多信息 → 仍要运行」即可。
> - 首次启动约需几秒；再次打开会直接聚焦已运行的窗口（单实例）。
> - `release` 目录下旧的 `MarkNice-*` 文件夹是升级前版本，关闭旧窗口后可删除，不会影响文章数据。

## 中英双语（简体中文 / English）

在「设置 → 通用设置 → 界面语言」中即可切换：

| 语言 | 品牌显示 | 界面 |
| --- | --- | --- |
| 简体中文（默认） | **浩Nice** | 全部界面文案为中文 |
| English | **HaoNice** | 菜单、工具栏、主题库、设置、帮助、提示等界面文案为英文 |

- 切换语言后应用会自动保存状态并重新载入窗口；**文章正文、标题与自定义 CSS 等用户内容不会被翻译**。
- 主题名称、主题描述、作者名与模板名称均已提供英文显示。
- 内置的示例文章与模板正文目前保留中文，可在英文界面中直接替换为英文内容。
- 英文语言包集中在 `src/lib/i18n.ts`，采用“中文原文 → 英文”的词典 + 动态文本规则；新增界面文案时在词典中补充一条即可。运行时翻译层只作用于界面元素，不触碰编辑器与预览正文。

![English 界面](docs/screenshots/english.png)

## 桌面端特性

- **本地优先，无需登录**：文章、主题偏好、历史版本全部保存在本机应用数据目录中，不经过任何服务器，断网可正常使用。
- **33 套公众号主题**：鲸娘（本地定制，深海蓝白 + 半透明鲸娘立绘背景）、星矢（圣斗士星矢，本地定制，天马座星图 + 流星拳轨迹 + 鎏金圣衣）、皮卡丘（本地定制，含平铺背景图案）、重影、丘比特忙、奇点、雁栖湖、柠檬黄、橙心、姹紫、绿意、Obsidian、凝夜紫、灵动蓝、便签纸……点击实时切换，支持收藏、搜索、分页与深浅分类。
- **一键复制到公众号**：在隐藏渲染环境中读取主题计算样式并逐元素内联化，并针对公众号做列表重排与公式文本化，复制后即使 `<style>` 被移除也能保留排版。
- **完整 Markdown 能力**：GFM 表格、任务清单、脚注、`[TOC]` 目录、代码高亮、KaTeX 数学公式、注音 `{文字|拼音}`、图片尺寸 `![alt](url =40%x)`、外链转脚注。
- **专业编辑器**：CodeMirror 6 驱动，Markdown 语法高亮、行号、快捷键、格式工具栏、查找替换、图片粘贴/拖拽（Base64）、同步滚动、可拖动分栏。
- **样式自定义**：正文字号、行高、6 套代码配色、Mac 风格代码栏、图片说明，以及当前文章独立的自定义 CSS（优先级高于主题，并随复制/导出一起生效）。
- **桌面级导出体验**：
  - 导出 Markdown / HTML / 长图 PNG / JSON 备份时，弹出 **Windows 原生“另存为”对话框**；
  - 导出 PDF 时由桌面端**直接生成 PDF 文件**，无需经过打印对话框；
  - 独立 HTML 使用内联样式，可直接用浏览器打开或归档。
- **历史版本**：`Ctrl + S` 手动保存快照，90 秒自动备份，恢复前自动备份当前内容，单篇文章最多保留 30 个版本。
- **文档库与模板**：新建、搜索、收藏、重命名、复制、删除、导入 `.md/.txt`，内置 5 套写作模板与 2 篇示例文章。
- **桌面窗口细节**：记住上次窗口大小与最大化状态、单实例运行、外部链接交给系统默认浏览器打开、浅色/深色界面、全屏预览、专注模式、移动端尺寸自适应。

### 鲸娘主题

![鲸娘主题](docs/screenshots/whale-girl.png)

本地定制的深海蓝白主题，灵感来自参考图中的鲸娘形象：深海军蓝女仆裙、冰白围裙、金色刺绣与鲸尾元素。背景铺有原创绘制的鲸鱼、气泡、海浪、金色蝴蝶结与星芒平铺图案；一级标题为深蓝金边铭牌（外圈冰蓝花边），二级标题为冰蓝横幅配金色底线，三级标题以海浪蓝点缀，引用与代码块均带冰蓝描边与柔和投影。纯 CSS + 原创 SVG，不使用官方角色图片。它位于主题库第一张卡片（带 `NEW` 标记）。

> 公众号同样会过滤 data URI 背景图：预览与导出 HTML/PDF/PNG 保留完整鲸鱼平铺图案；复制到公众号时自动改用公众号兼容的冰蓝气泡点阵 + 斜纹渐变背景，并保留全部蓝白金色排版。

### 星矢主题（圣斗士星矢）

![星矢主题](docs/screenshots/saint-seiya.png)

本地定制的星矢个人主题：深蓝银河底色，背景铺有原创绘制的天马座四星方阵、天马之翼与流星拳轨迹；一级标题为鎏金圣衣铭牌，二级标题金色燃字配星光底线，三级标题以天马蓝点缀，引用、表格与代码块均带金色星辉描边，整体热血而克制。纯 CSS + 原创 SVG 绘制，不使用官方角色图片。它位于主题库第二张卡片（带 `NEW` 标记）。

> 公众号同样会过滤 data URI 背景图：预览与导出 HTML/PDF/PNG 保留完整星空 SVG 图案；复制到公众号时自动改用公众号兼容的星点 + 斜纹渐变深蓝背景，并保留全部金色排版。

### 皮卡丘主题

![皮卡丘主题](docs/screenshots/pikachu.png)

本地定制的电系配色主题：明黄闪电色标题、红脸颊点缀、漫画描边与硬阴影、暖奶油纸张底色，代码块也带有黄色投影边框。背景铺有原创绘制的浅色平铺图案（皮卡丘脸、闪电尾巴与星星），以 SVG data URI 内嵌在主题中，**预览、导出 HTML/PDF/PNG 均完整保留**。它位于主题库第三张卡片（带 `NEW` 标记）。

> **关于公众号里的皮卡丘背景**：微信公众号编辑器会过滤 data URI 背景图，所以点击「复制到公众号」时会自动改用公众号兼容的浅黄点阵 + 斜纹 CSS 渐变背景（不再出现背景整块消失）。如果你希望在公众号里也显示完整的皮卡丘脸图案，可把 `public/themes/pikachu-bg.svg` 上传到你的图床或 CDN，然后在「设置 → 通用设置 → 皮卡丘背景图公网地址」填入该公网 URL，复制时就会改用这张公网背景图。

| 主题库 | 样式与自定义 CSS |
| --- | --- |
| ![主题库](docs/screenshots/themes.png) | ![样式面板](docs/screenshots/style.png) |

| 深色外观 | 外链转脚注 |
| --- | --- |
| ![深色外观](docs/screenshots/dark.png) | ![外链转脚注](docs/screenshots/footnote.png) |

## 使用指南

1. **写作**：左侧新建文章或选择模板，在中间编辑区输入 Markdown，右侧实时预览。
2. **选主题**：点击顶栏「Themes / 主题」或主题胶囊，从 33 套主题中选择，点击卡片立即应用。
3. **微调样式**：顶栏「Style / 样式 → Typography & Layout / 排版微调」可调整字号、行高、代码配色，并可为当前文章编写自定义 CSS。
4. **复制到公众号**：点击右上角「Copy to WeChat / 复制到公众号」，到公众号后台编辑器粘贴（如提示选择粘贴方式，请选择保留格式）。
5. **外链处理**：公众号正文外部链接不可点击。可在「Tools / 功能 → Convert External Links to Footnotes / 微信外链转脚注」开启，把外链自动转为文末「参考链接」。
6. **保存与备份**：内容会自动保存；`Ctrl + S` 可手动保存历史版本；建议定期使用「File / 文件 → Export Full Backup / 导出全部备份」保存 JSON 备份。

> **关于图片**：直接粘贴或拖入的本地图片会以 Base64 保存在文章里，可正常预览、导出 HTML/PNG/PDF；但公众号后台通常不接受 Base64 图片。复制到公众号前，建议先把图片上传到公众号素材库或图床，再把 Markdown 中的地址替换为公网 URL（此时复制时不会出现本地图片提示）。

### 复制到公众号的兼容处理

公众号编辑器会过滤或改写部分 HTML 结构，因此点击「复制到公众号」时会自动做两项兼容处理（导出 HTML/PDF 不受影响，仍保留完整排版与公式渲染）：

1. **列表重排**：把原生 `ul/ol/li`（尤其是 `li` 内含段落或嵌套列表的松散列表）转换为带悬挂缩进的独立 `section` 段落，避免序号、冒号和正文被拆成多行或缩进错乱；任务清单转为 `☑ / ☐` 符号。
2. **公式文本化**：公众号无法保留 KaTeX 的定位布局，因此复制时行内公式与块级公式会转换为可读文本，例如 `$s$ → s`、`$\mathcal{C}$ → 𝒞`、`$53.5\pm 0.5$ → 53.5± 0.5`，块级公式 `\frac{内容 × 设计}{干扰}` 转为 `(内容 × 设计)/(干扰)`。复杂公式如需保持专业排版，可先导出 PDF/HTML 或单独生成公式图片上传到公众号素材库。
3. **图片结构重排**：把 `figure / figcaption` 转换为 `section + img` 块级结构，保留图片在原文中的先后位置；行内图片保持 `inline-block`，居中图片的左右边距改为 `auto`，避免在公众号或手机窄屏上发生位置偏移、挤压或溢出；图片尺寸语法（如 `=60%x`）继续保留。
4. **皮卡丘 / 圣斗士星矢背景兼容**：公众号会过滤 data URI 背景图，复制时自动改用 CSS 渐变背景（皮卡丘为浅黄点阵 + 斜纹；星矢为深蓝星点 + 斜纹）；在设置中填写公网背景图 URL 后，皮卡丘复制可改用完整图案的公网图片。

![公众号兼容复制效果](docs/screenshots/wechat-safe-copy.png)

## 数据保存在哪里？

- **全新安装**：数据保存在 `%APPDATA%\HaoNice`（即 `C:\Users\<你的用户名>\AppData\Roaming\HaoNice`）。
- **从旧版 MarkNice 升级**：程序检测到 `%APPDATA%\MarkNice` 中已有数据时，会**自动沿用旧数据目录**，已有文章、主题偏好与历史版本原样保留，不需要手动迁移；请先关闭旧版窗口再启动浩Nice，避免两个版本同时写入。
- 文章正文、主题、历史版本存放在数据目录下的本地 Chromium IndexedDB 中；窗口大小、界面语言等偏好也在其中。
- 移动或删除 `release` 下的程序文件夹不会丢失文章；卸载/清理数据请删除对应数据目录（升级用户为 `%APPDATA%\MarkNice`，全新安装为 `%APPDATA%\HaoNice`），或使用「Settings / 设置 → Data & Backup / 数据与备份 → Clear All Local Data / 清空全部本地数据」。
- 更换电脑或重装系统前，请先使用「File / 文件 → Export Full Backup / 导出全部备份」导出 JSON；在新环境用「Import Backup / 导入备份」恢复。

## 快捷键

| 快捷键 | 功能 |
| --- | --- |
| `Ctrl + S` | 保存当前文章并创建历史版本 |
| `Ctrl + F` | 打开查找替换栏 |
| `Ctrl + B` | 粗体 |
| `Ctrl + I` | 斜体 |
| `Ctrl + E` | 行内代码 |
| `Ctrl + Shift + X` | 删除线 |
| `Ctrl + K` | 插入链接并选中地址 |
| `Ctrl + Z / Y` | 撤销 / 重做 |
| `Enter / Shift + Enter` | 查找栏中跳到下一个 / 上一个匹配项 |
| `Esc` | 关闭查找栏、弹窗、全屏预览，或退出专注模式 |

## 开发与重新打包

仅修改源码或重新构建时需要 Node.js 18+：

```bash
npm install                 # 安装依赖（Electron 下载较慢时可设置 ELECTRON_MIRROR）
npm run dev                 # 仅启动前端开发服务器（调试界面用）
npm run desktop             # 用 Electron 开发模式打开桌面窗口
npm run build               # 构建前端到 dist/
npm run desktop:build       # 构建并重新打包 release/HaoNice-1.4.5-win32-x64/HaoNice.exe
```

> 国内网络安装 Electron 时可使用镜像：
> `set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` 后再执行 `npm install`，若 Electron 二进制未自动下载，可执行 `node node_modules/electron/install.js`。
> 打包命令：`set ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/` 后执行 `npm run desktop:build`。

### 目录结构

```text
mdnice/
├─ release/HaoNice-1.4.5-win32-x64/  可直接运行的浩Nice桌面版（HaoNice.exe 及运行库，约 365 MB）
├─ electron/
│  ├─ main.cjs                       Electron 主进程：app:// 协议、窗口、原生另存为、PDF 生成、数据目录兼容
│  └─ preload.cjs                    安全桥接：桌面标识与 PDF/外链 IPC
├─ build/icon.ico                    Windows 应用图标（H 字母标志）
├─ src/
│  ├─ components/                    TopBar、Sidebar、EditorPane、PreviewPane、各类弹窗
│  ├─ content/                       欢迎示例、语法速查、5 套模板 Markdown（正文为中文）
│  ├─ lib/
│  │  ├─ i18n.ts                     中英双语语言包（EN 词典 + 动态规则 + UI 翻译层）
│  │  ├─ exporter.ts                 内联样式、公众号列表/公式兼容、PDF/长图导出
│  │  ├─ markdown.ts                 Markdown/KaTeX/代码高亮/目录/脚注/外链转脚注
│  │  ├─ editor.ts                   CodeMirror 6 扩展与格式命令
│  │  ├─ themes.ts                   33 套主题元数据与 6 套代码配色
│  │  ├─ storage.ts                  IndexedDB 封装（文档、快照、设置）
│  │  └─ templates.ts                默认设置、示例文章与模板
│  └─ styles/                        themes.css（33 套主题）与 app.css（界面样式）
├─ public/                           封面、图标、示例图、皮卡丘背景 SVG 等静态资源
├─ dist/                             前端构建产物（已打进 app.asar）
├─ scripts/                          打包脚本、桌面/浏览器自动化测试
├─ 启动 浩Nice.bat / Start HaoNice.bat   双击启动桌面版
└─ README.md
```

> 说明：仓库中保留了 `server.mjs`、`npm run start:web` 以及浏览器测试脚本，仅用于开发调试和回归测试；**日常使用完全不需要它们，也不会启动任何网页服务**。

## 技术栈

- **桌面壳**：Electron 45（Windows x64，绿色免安装目录版）+ `@electron/packager`
- **界面**：React 18 + TypeScript + Vite 6，图标使用 lucide-react
- **国际化**：自研轻量语言包（`src/lib/i18n.ts`），支持简体中文 / English 实时切换
- **编辑器**：CodeMirror 6（`@codemirror/lang-markdown`、`@uiw/react-codemirror`）
- **渲染**：markdown-it、highlight.js、KaTeX、markdown-it-footnote、markdown-it-task-lists、DOMPurify
- **导出**：计算样式内联化 + Clipboard API、html-to-image、Chromium `printToPDF`
- **存储**：本地 IndexedDB，无后端、无数据库依赖

## 测试

```bash
# 桌面端测试（Electron 开发目录，63 项）
npm run test:desktop

# 测试打包后的真实 HaoNice.exe（63 项）
# PowerShell:
$env:MN_EXE="release/HaoNice-1.4.5-win32-x64/HaoNice.exe"; node scripts/e2e-desktop.mjs
# Git Bash:
MN_EXE="release/HaoNice-1.4.5-win32-x64/HaoNice.exe" node scripts/e2e-desktop.mjs
```

桌面端测试覆盖：独立窗口启动、`app://` 本地协议加载（无 HTTP 服务）、系统剪贴板富文本复制、新建/粘贴/实时预览、主题库 33 套 / 3 页、鲸娘、星矢与皮卡丘主题应用、预览 SVG 图案与复制渐变背景降级、深色主题切换、HTML/Markdown/PNG/PDF/JSON 导出（PDF 校验 `%PDF-` 文件头与大小）、历史版本、重启后数据持久化、关于页桌面标识、公众号复制兼容性（列表 section 化、公式文本化、图片位置与尺寸保留、皮卡丘背景兼容、任务清单符号等），以及**中英双语切换与用户正文不被翻译**。**打包后的 v1.4.2 `HaoNice.exe` 63/63 全部通过，主进程与渲染进程均无错误；渲染层浏览器回归测试 50/50 + 41/41 通过。**

## 说明与致谢

- 本项目是参照 mdnice 编辑体验独立实现的**本地个人桌面版**，与 mdnice 官方无关。
- 除「皮卡丘」外，其余 30 套主题的名称、作者署名、描述与封面预览图来自 mdnice 社区公开主题接口（版权归原作者所有）；主题样式为参照对应视觉风格重新编写的 CSS，并非官方源码逐像素复刻，因此细节可能与线上版本存在差异。
- 「皮卡丘」主题为本地定制的原创电系配色主题（明黄闪电、红脸颊点缀、漫画描边与平铺背景图案），不使用任何官方角色图片或素材；如需公开或商业使用该名称，请自行确认相关授权。
- 若用于商业发布，请自行确认主题名称、封面与相关素材的授权，或替换为你拥有版权的主题资源。
