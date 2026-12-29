import type {AppLanguage} from "./types";

/**
 * 界面语言包（简体中文为源语言，English 通过以下词典翻译 UI 文本）。
 * - 文章正文、标题、自定义 CSS 等用户内容不会被翻译
 * - 新增界面文案时，在 EN 中补充对应英文即可
 */
export const appName = (lang: AppLanguage): string => (lang === "en" ? "HaoNice" : "浩Nice");

export const tr = (lang: AppLanguage, zh: string, en: string): string => (lang === "en" ? en : zh);

const EN: Record<string, string> = {
  // ---------- 品牌与启动 ----------
  "浩Nice": "HaoNice",
  "浩Nice 本地版": "HaoNice",
  "本地版": "Local",
  "正在打开本地工作台…": "Opening your local workspace…",
  "让排版变 Nice": "Make layout Nice",

  // ---------- 顶栏菜单 ----------
  "文件": "File",
  "格式": "Format",
  "主题": "Themes",
  "样式": "Style",
  "功能": "Tools",
  "查看": "View",
  "设置": "Settings",
  "帮助": "Help",
  "新建文章": "New Article",
  "导入 Markdown": "Import Markdown",
  "导出 Markdown": "Export Markdown",
  "导出 HTML": "Export HTML",
  "导出 PDF": "Export PDF",
  "导出长图": "Export Long Image",
  "导出全部备份": "Export Full Backup",
  "导入备份": "Import Backup",
  "一级标题": "Heading 1",
  "二级标题": "Heading 2",
  "三级标题": "Heading 3",
  "粗体": "Bold",
  "斜体": "Italic",
  "删除线": "Strikethrough",
  "行内代码": "Inline Code",
  "代码块": "Code Block",
  "引用": "Blockquote",
  "无序列表": "Bullet List",
  "有序列表": "Numbered List",
  "任务清单": "Task List",
  "链接": "Link",
  "图片": "Image",
  "表格": "Table",
  "数学公式": "Math Formula",
  "目录": "Table of Contents",
  "注音": "Ruby",
  "分割线": "Divider",
  "打开主题库…": "Open Theme Library…",
  "样式与自定义 CSS…": "Style & Custom CSS…",
  "重置当前主题自定义样式": "Reset Custom Theme Styles",
  "排版微调…": "Typography & Layout…",
  "自定义 CSS…": "Custom CSS…",
  "重置自定义 CSS": "Reset Custom CSS",
  "查找替换": "Find & Replace",
  "保存历史版本": "Save History Version",
  "历史版本…": "History…",
  "微信外链转脚注": "Convert External Links to Footnotes",
  "同步滚动": "Sync Scrolling",
  "编辑 + 预览": "Editor + Preview",
  "仅编辑": "Editor Only",
  "仅预览": "Preview Only",
  "手机宽度预览": "Phone Width Preview",
  "宽屏宽度预览": "Wide Width Preview",
  "全屏预览": "Fullscreen Preview",
  "专注模式": "Focus Mode",
  "隐藏侧栏": "Hide Sidebar",
  "显示侧栏": "Show Sidebar",
  "打开设置…": "Open Settings…",
  "浅色外观": "Light Appearance",
  "深色外观": "Dark Appearance",
  "安装到桌面": "Install to Desktop",
  "使用指南": "User Guide",
  "快捷键": "Shortcuts",
  "关于 浩Nice": "About HaoNice",
  "正在保存…": "Saving…",
  "保存失败": "Save Failed",
  "自动保存已关闭": "Auto-save Off",
  "已保存到本地": "Saved locally",
  "复制到公众号": "Copy to WeChat",
  "正在排版…": "Preparing…",
  "打印": "Print",
  "可用": "Available",
  "浏览器菜单": "Browser menu",
  "当前主题": "Current theme",
  "所有文章仅保存在本机": "All articles are stored only on this device",

  // ---------- 侧栏 ----------
  "我的工作台": "My Workspace",
  "文章": "Articles",
  "模板": "Templates",
  "搜索文章标题或正文…": "Search titles or content…",
  "清空搜索": "Clear search",
  "全部": "All",
  "收藏": "Favorites",
  "新建": "New",
  "没有找到匹配的文章": "No matching articles",
  "还没有收藏的文章": "No favorite articles yet",
  "换个关键词试试，或者新建一篇文章。": "Try another keyword or create a new article.",
  "点击文章右上角的星标，把常用文章收藏起来。": "Click the star on an article to add it to favorites.",
  "空白文章，点击开始写作…": "Empty article — click to start writing…",
  "收藏文章": "Add to Favorites",
  "取消收藏": "Remove from Favorites",
  "更多操作": "More Actions",
  "重命名": "Rename",
  "复制一份": "Duplicate",
  "删除文章": "Delete Article",
  "选一个模板开始写作，生成后可以直接替换成你的内容。": "Pick a template to start, then replace it with your own content.",
  "使用": "Use",
  "本地优先 · 无需登录": "Local-first · No sign-in",
  "文章与历史版本只保存在本机": "Articles and history stay on this device",
  "技术博客": "Tech Blog",
  "问题背景、方案设计、代码示例与总结": "Problem, design, code examples and summary",
  "技术": "Tech",
  "产品周报": "Product Weekly",
  "本周进展、关键数据、下周计划与风险": "Progress, metrics, next steps and risks",
  "职场": "Work",
  "读书笔记": "Reading Notes",
  "核心观点、行动清单与金句摘录": "Key ideas, action list and quotes",
  "阅读": "Reading",
  "活动公告": "Event Announcement",
  "时间地点、活动亮点、流程与报名方式": "Time, venue, highlights, agenda and sign-up",
  "运营": "Operations",
  "观点长文": "Opinion Essay",
  "引子、分论点与收束，适合深度表达": "Hook, arguments and conclusion for in-depth writing",
  "随笔": "Essay",

  // ---------- 编辑器 ----------
  "给文章起个标题…": "Give your article a title…",
  "撤销": "Undo",
  "重做": "Redo",
  "插入本地图片": "Insert Local Image",
  "插入更多内容": "Insert More",
  "目录 [TOC]": "Table of Contents [TOC]",
  "网络图片": "Image from URL",
  "查找": "Find",
  "查找替换（Ctrl+F）": "Find & Replace (Ctrl+F)",
  "查找内容…": "Find…",
  "区分大小写": "Match case",
  "上一个（Shift+Enter）": "Previous (Shift+Enter)",
  "下一个（Enter）": "Next (Enter)",
  "关闭（Esc）": "Close (Esc)",
  "替换为…": "Replace with…",
  "替换": "Replace",
  "全部替换": "Replace All",
  "行数：": "Lines:",
  "字数：": "Words:",
  "字符数：": "Chars:",
  "UTF-8": "UTF-8",

  // ---------- 预览 ----------
  "实时预览": "Live Preview",
  "公众号效果": "WeChat Preview",
  "手机宽度（约 390px）": "Phone width (~390px)",
  "宽屏宽度（约 560px）": "Wide width (~560px)",
  "开始你的创作": "Start Writing",
  "在左侧写下 Markdown，这里会实时呈现公众号排版效果。": "Write Markdown on the left and see the WeChat layout here in real time.",
  "挑选主题": "Browse Themes",
  "点击右上角复制到公众号": "Click Copy to WeChat at the top right",
  "手机": "Phone",
  "宽屏": "Wide",

  // ---------- 右侧快捷栏 ----------
  "快捷操作": "Quick Actions",
  "主题库": "Theme Library",
  "切换浅色外观": "Switch to Light Appearance",
  "切换深色外观": "Switch to Dark Appearance",
  "使用指南与快捷键": "Guide & Shortcuts",
  "本地运行 · 数据不出本机": "Local only · Your data stays on this device",

  // ---------- 主题库 ----------
  "点击任意主题即可实时应用。所有主题均已适配公众号内联样式复制。": "Click any theme to apply it instantly. All themes support inline-style copy for WeChat.",
  "全部主题": "All Themes",
  "我的收藏": "Favorites",
  "深色": "Dark",
  "极简": "Minimal",
  "创意": "Creative",
  "浅色": "Light",
  "搜索主题名、作者或风格…": "Search themes, authors or styles…",
  "还没有收藏的主题": "No favorite themes yet",
  "点击主题卡片右上角的心形图标，把喜欢的主题收藏到这里。": "Click the heart icon on a theme card to save it here.",
  "没有找到匹配的主题": "No matching themes",
  "换一个关键词，或者浏览全部主题。": "Try another keyword or browse all themes.",
  "浏览全部主题": "Browse All Themes",
  "使用中": "In Use",
  "点击应用": "Click to Apply",
  "收藏主题": "Favorite Theme",
  "取消收藏主题": "Remove from Favorites",
  "上一页": "Previous Page",
  "下一页": "Next Page",
  "完成": "Done",

  // ---------- 样式弹窗 ----------
  "样式与排版": "Style & Typography",
  "调整会实时作用于当前文章，并一起进入公众号复制结果。": "Changes apply to the current article in real time and are included when copying to WeChat.",
  "排版参数": "Typography",
  "正文字号": "Body Font Size",
  "14 紧凑": "14 Compact",
  "19 大号": "19 Large",
  "正文行高": "Line Height",
  "1.50 紧凑": "1.50 Tight",
  "2.10 舒展": "2.10 Relaxed",
  "Mac 风格代码栏": "Mac-style Code Bar",
  "在代码块顶部显示红黄绿圆点与语言标签": "Show traffic-light dots and a language label atop code blocks",
  "显示图片说明": "Show Image Captions",
  "把图片的 alt 文字作为图注显示在图片下方": "Show image alt text as a caption below the image",
  "代码高亮配色": "Code Highlight Theme",
  "自定义 CSS": "Custom CSS",
  "实时生效": "Live",
  "选择器请以 .nice-content 开头。自定义样式优先级高于主题，并会随文章一起复制到公众号。": "Start selectors with .nice-content. Custom styles override the theme and are included when copying to WeChat.",
  "重置 CSS": "Reset CSS",
  "快捷片段": "Quick Snippets",
  "标题居中": "Center Headings",
  "正文首行缩进": "Indent Paragraphs",
  "更宽松的段距": "Looser Paragraph Spacing",
  "圆角图片": "Rounded Images",
  "引用卡片化": "Card-style Quotes",
  "恢复默认排版": "Reset Typography",
  "已重置当前文章的自定义 CSS": "Custom CSS reset for this article",
  "已恢复默认排版参数": "Typography settings restored to defaults",

  // ---------- 设置 ----------
  "偏好会自动保存到本地，仅对当前设备生效。": "Preferences are saved locally for this device.",
  "通用设置": "General",
  "编辑器": "Editor",
  "数据与备份": "Data & Backup",
  "关于": "About",
  "界面语言": "Interface Language",
  "选择界面语言后应用会自动重新载入。文章内容不会被翻译。": "The app reloads after switching languages. Your article content is never translated.",
  "简体中文": "Simplified Chinese",
  "外观": "Appearance",
  "预览宽度": "Preview Width",
  "手机宽度": "Phone Width",
  "约 390px，贴近公众号手机阅读效果": "~390px, close to WeChat mobile reading",
  "宽屏宽度": "Wide Width",
  "约 560px，适合查看表格与代码块": "~560px, great for tables and code blocks",
  "公众号与写作": "WeChat & Writing",
  "把外部链接自动转成文末的「参考链接」，避免公众号正文中的外链失效": "Turn external links into a reference list at the end, since WeChat disables external links in articles",
  "编辑区与预览同步滚动": "Sync Editor & Preview Scrolling",
  "滚动任意一侧时，另一侧按比例跟随": "Scroll either side and the other follows proportionally",
  "自动保存到本地": "Auto-save Locally",
  "停止输入约半秒后自动写入本机本地数据库": "Save to the local database about half a second after you stop typing",
  "编辑器字号": "Editor Font Size",
  "仅影响左侧 Markdown 编辑区，不影响公众号正文字号。": "Only affects the Markdown editor; it does not change the article font size.",
  "编辑体验": "Editing Experience",
  "显示行号": "Show Line Numbers",
  "在编辑区左侧显示行号，便于定位长文": "Show line numbers in the editor to navigate long articles",
  "常用快捷键": "Common Shortcuts",
  "本地数据概览": "Local Data Overview",
  "篇文章": "articles",
  "个历史版本": "history versions",
  "套内置主题": "built-in themes",
  "备份与迁移": "Backup & Migration",
  "把全部文章、历史版本和设置导出为 JSON 文件": "Export all articles, history versions and settings as a JSON file",
  "从之前导出的 JSON 备份恢复，合并同 ID 文章": "Restore from a previous JSON backup, merging articles with the same ID",
  "数据保存在本机应用的 IndexedDB 中。更换设备、卸载应用或清除应用数据前，请先导出备份。": "Data is stored in the local IndexedDB database. Export a backup before switching devices, uninstalling the app or clearing app data.",
  "危险操作": "Danger Zone",
  "清空全部本地数据": "Clear All Local Data",
  "删除所有文章、历史版本与设置，并恢复到初始示例状态": "Delete all articles, history versions and settings, and restore the initial samples",
  "清空数据": "Clear Data",
  "当前正以桌面版运行": "Running as the Desktop App",
  "Version 1.3.0 · 离线可用的公众号排版工作台": "Version 1.3.0 · Offline WeChat layout workspace",
  "参照 mdnice 的编辑体验重新实现的本地优先版本：保留 Markdown 写作、主题切换、一键复制到公众号等核心能力， 去掉登录与云端依赖，所有文章只保存在你的电脑里。": "A local-first desktop app inspired by mdnice: Markdown writing, theme switching and one-click copy to WeChat — with no sign-in or cloud dependency, and all articles stored on your computer.",
  "无需登录": "No Sign-in",
  "本地存储": "Local Storage",
  "套主题": "themes",
  "内联样式复制": "Inline-style Copy",
  "历史版本": "History",
  "多种导出": "Multiple Exports",
  "主题名称与封面参考自 mdnice 社区公开主题，版权归原作者所有。本软件仅用于本地个人写作与排版。": "Theme names and covers are based on public mdnice community themes; copyright belongs to their original authors. This app is for local personal writing and layout.",
  "所有设置与文章均保存在本机": "All settings and articles stay on this device",
  "皮卡丘背景图公网地址（可选）": "Pikachu Background Image URL (optional)",
  "复制到公众号时使用；留空则自动改用公众号兼容的浅黄渐变图案。可填入上传到图床的 pikachu-bg.svg 地址。": "Used when copying to WeChat. Leave blank to use a WeChat-safe pale-yellow gradient pattern. You can host pikachu-bg.svg on an image host and paste its public URL here.",
  "皮卡丘背景图公网地址": "Pikachu background image URL",

  // ---------- 历史版本 ----------
  "恢复某个版本前，会自动备份当前内容": "Current content is backed up automatically before restoring a version",
  "保存当前版本": "Save Current Version",
  "还没有历史版本": "No History Yet",
  "按 Ctrl + S 或点击上方按钮，可以随时为当前文章保存一个快照。之后也可以在这里一键恢复。": "Press Ctrl + S or click the button above to save a snapshot of the current article. You can restore it here anytime.",
  "保存第一个版本": "Save First Version",
  "恢复": "Restore",
  "最新": "Latest",
  "手动保存": "Manual Save",
  "自动备份": "Auto Backup",
  "恢复前自动备份": "Pre-restore Backup",
  "（空白内容）": "(Empty)",

  // ---------- 帮助中心 ----------
  "帮助中心": "Help Center",
  "几分钟了解 浩Nice 本地版的完整工作流。": "Learn the full HaoNice workflow in a few minutes.",
  "快速上手": "Quick Start",
  "专注写作，排版交给 浩Nice": "Focus on writing — let HaoNice handle the layout",
  "不需要登录、不需要联网。四步完成一篇公众号文章的排版，所有内容只保存在你的电脑里。": "No sign-in, no internet required. Lay out a WeChat article in four steps, with everything stored on your computer.",
  "写下 Markdown": "Write Markdown",
  "在左侧编辑区直接写作，工具栏和快捷键可以快速插入标题、列表、代码块、公式与表格。": "Write directly in the editor. The toolbar and shortcuts let you insert headings, lists, code blocks, math and tables quickly.",
  "选择主题": "Choose a Theme",
  "点击「主题」浏览 32 套公众号主题，选中的样式会立即应用到右侧预览。": "Click Themes to browse 31 WeChat themes. The selected style applies to the preview immediately.",
  "微调排版": "Fine-tune Layout",
  "在「样式」里调整字号、行高与代码高亮，也可以用自定义 CSS 做更精细的控制。": "Adjust font size, line height and code highlighting in Style, or use custom CSS for finer control.",
  "点击右上角「复制到公众号」，样式会被转换成内联样式。到公众号后台粘贴即可保留排版。": "Click Copy to WeChat at the top right. Styles are converted to inline styles so the layout survives pasting into the WeChat editor.",
  "复制到公众号的小贴士": "WeChat Copy Tips",
  "公众号正文中的外部链接无法直接点击。开启「功能 → 微信外链转脚注」后，外链会自动变成文末的参考链接。": "External links are not clickable in WeChat articles. Enable Tools → Convert External Links to Footnotes and they become a reference list at the end.",
  "直接粘贴的本地图片会以 Base64 形式保存，适合本地预览与导出。复制到公众号时，建议把图片先上传到公众号素材库或图床，再替换为网络地址。": "Pasted local images are stored as Base64, which works for local preview and export. Before copying to WeChat, upload images to the WeChat media library or an image host and replace them with public URLs.",
  "代码块、数学公式、表格、任务清单都已经过内联样式处理，粘贴到公众号编辑器后请选择「保留格式」。": "Code blocks, formulas, tables and task lists are converted to inline styles. Choose to keep formatting when pasting into the WeChat editor.",
  "文章、主题偏好和历史版本保存在本机应用的本地数据库中。更换设备、卸载应用或清除应用数据会删除这些内容，建议定期在「文件」菜单导出备份。": "Articles, theme preferences and history are stored in the local database. Switching devices, uninstalling the app or clearing app data removes them, so export a backup from the File menu regularly.",
  "Windows / Linux 使用 Ctrl，macOS 请对应使用 ⌘。": "Use Ctrl on Windows/Linux and ⌘ on macOS.",
  "文档与历史": "Document & History",
  "立即保存当前文章并创建一个历史版本": "Save the current article and create a history version",
  "打开查找替换栏": "Open Find & Replace",
  "关闭查找栏或当前弹窗": "Close the find bar or current dialog",
  "文本格式": "Text Formatting",
  "粗体：包裹或取消选中文本": "Bold: wrap or unwrap selected text",
  "插入链接并选中地址": "Insert a link and select the URL",
  "编辑与查找": "Editing & Search",
  "撤销上一步": "Undo the last action",
  "在编辑器中缩进": "Indent in the editor",
  "查找栏中跳到下一个匹配项": "Jump to the next match in the find bar",
  "查找栏中跳到上一个匹配项": "Jump to the previous match in the find bar",
  "Version 1.3.0 · 让 Markdown 排版变 Nice": "Version 1.3.0 · Make Markdown layout Nice",
  "这是一个参照 mdnice 编辑体验实现的本地优先版本。保留 Markdown 实时预览、32 套公众号主题、样式微调、 一键复制到公众号、导出与历史版本等核心能力，同时去掉登录与云端依赖，打开即用、断网可用。": "A local-first desktop app inspired by mdnice, with live Markdown preview, 31 WeChat themes, style tuning, one-click copy to WeChat, export and history — no sign-in or cloud dependency, ready offline.",
  "数据留在本机": "Data Stays Local",
  "MD / HTML / PDF / 长图": "MD / HTML / PDF / Image",
  "主题名称、封面与灵感参考自 mdnice 社区公开主题，版权归原作者所有。本软件为本地个人写作与排版工具。": "Theme names, covers and inspiration come from public mdnice community themes; copyright belongs to their original authors. This app is a local tool for personal writing and layout.",

  // ---------- 重命名 / 确认 / 全屏预览 ----------
  "重命名文章": "Rename Article",
  "修改后会立即保存到本地。": "Changes are saved locally right away.",
  "文章标题": "Article Title",
  "输入文章标题": "Enter article title",
  "留空将使用「未命名文章」。": "Leave blank to use “Untitled”.",
  "保存": "Save",
  "取消": "Cancel",
  "关闭": "Close",
  "切换主题": "Change Theme",
  "按 Esc 退出全屏预览": "Press Esc to exit fullscreen preview",
  "关闭全屏预览": "Close fullscreen preview",
  "未命名文章": "Untitled",
  "清空全部数据": "Clear All Data",
  "此操作会删除当前应用中的全部文章、历史版本和设置，并恢复到初始示例状态，且无法撤销。建议先在「文件 → 导出全部备份」中保存一份备份。": "This will delete all articles, history versions and settings in this app, restore the initial samples, and cannot be undone. Export a full backup from File first.",

  // ---------- 提示消息 ----------
  "当前文章为空，暂无可保存的内容": "The current article is empty — nothing to save",
  "历史版本保存失败，请检查本机存储空间": "Failed to save history — check local storage space",
  "已新建空白文章": "New blank article created",
  "当前文章为空，先写点内容再复制吧": "The article is empty — write something before copying",
  "已复制到剪贴板。文中含本地/相对路径图片，粘贴到公众号后如不显示，请替换为网络图片地址。": "Copied. This article contains local/relative images; if they do not show in WeChat, replace them with public image URLs.",
  "复制失败：请检查剪贴板权限，或改用「文件 → 导出 HTML」": "Copy failed: check clipboard permissions or use File → Export HTML",
  "已导出 Markdown 文件": "Markdown file exported",
  "已导出独立 HTML 文件（内联样式，可直接用浏览器打开）": "Standalone HTML exported (inline styles, opens in any browser)",
  "已打开打印窗口，请选择「另存为 PDF」": "Print dialog opened — choose “Save as PDF”",
  "当前文章为空，暂无可导出的内容": "The current article is empty — nothing to export",
  "正在生成 PDF，请稍候…": "Generating PDF, please wait…",
  "正在生成长图，请稍候…": "Generating long image, please wait…",
  "已导出长图 PNG": "Long image exported as PNG",
  "生成长图失败，可能是文章过长或图片跨域，建议改用「导出 PDF」": "Failed to generate the long image — the article may be too long or images may be cross-origin. Try Export PDF instead.",
  "已导出全部备份": "Full backup exported",
  "导入失败：无法读取所选文件": "Import failed: unable to read the selected file",
  "已重命名文章": "Article renamed",
  "收藏状态保存失败": "Failed to save favorite status",
  "微信外链转脚注已开启": "External link footnotes enabled",
  "微信外链转脚注已关闭": "External link footnotes disabled",
  "同步滚动已开启": "Sync scrolling enabled",
  "同步滚动已关闭": "Sync scrolling disabled",
  "当前文章为空，暂无可预览的内容": "The current article is empty — nothing to preview",
  "当前已在 浩Nice 桌面版中运行，无需安装到浏览器": "You are already using the HaoNice desktop app — no browser install needed",
  "在 Chrome / Edge 地址栏右侧点击「安装」图标，或在浏览器菜单中选择「安装 浩Nice / 创建快捷方式」，即可像桌面软件一样打开。": "Click the install icon in Chrome/Edge or choose “Install HaoNice / Create shortcut” from the browser menu to open it like a desktop app.",
  "已安装到桌面，可以从桌面或开始菜单直接打开": "Installed to desktop — open it from the desktop or Start menu",
  "安装未完成，请使用浏览器菜单中的「安装应用」": "Installation not completed — use “Install app” from the browser menu",
  "已清空本地数据，并恢复到初始示例": "Local data cleared and initial samples restored",
  "清空数据失败，请重试": "Failed to clear data — please try again",
  "请先切换到编辑视图": "Switch to the editor view first",
  "请先切换到编辑视图后再插入图片": "Switch to the editor view before inserting images",
  "已删除该历史版本": "History version deleted",
  "删除历史版本失败": "Failed to delete history version",
  "导入失败：文件格式不正确": "Import failed: invalid file format",
  "导出 PDF 失败，请重试": "Failed to export PDF — please try again",
  "导出 HTML 失败，请重试": "Failed to export HTML — please try again",
  "已开启": "enabled",
  "已关闭": "disabled",

  // ---------- 主题名称与描述 ----------
  "圣斗士星矢": "Saint Seiya",
  "燃烧吧，小宇宙！鎏金圣衣、星芒与银河渐变，热血与史诗感并存": "Burn your cosmo! Golden armor, starlight and galaxy gradients with an epic, heroic feel.",
  "皮卡丘": "Pikachu",
  "电力满格！明黄闪电、红脸颊点缀与漫画描边，元气满满": "Full of electric energy! Bright yellow lightning, rosy cheeks and comic outlines.",
  "重影": "Double Shadow",
  "看标题就有视觉模糊，谍影重重的感觉": "Layered gradient titles with a subtle double-vision effect.",
  "丘比特忙": "Cupid",
  "蓝紫描边卡片，温柔浪漫": "Soft blue-violet outlined cards with a romantic touch.",
  "奇点": "Singularity",
  "奇点读书会风格，靛蓝配暖黄": "Singularity book club style: indigo and warm yellow.",
  "雁栖湖": "Lakeside",
  "国科大雁栖湖记忆，清爽蓝白": "Fresh blue and white inspired by Yanqi Lake.",
  "柠檬黄": "Lemon",
  "暖黄点缀，明快清爽": "Bright, cheerful lemon-yellow accents.",
  "橙心": "Orange Heart",
  "珊瑚橙点缀，经典公众号排版": "Coral orange accents with classic WeChat layout.",
  "姹紫": "Violet",
  "优雅紫调，清晰有力": "Elegant purple tones, clear and confident.",
  "嫩青": "Tender Green",
  "低饱和青绿，清爽耐看": "Soft, low-saturation teal that is easy on the eyes.",
  "绿意": "Green",
  "清新草木绿，读起来很舒服": "Fresh botanical green for comfortable reading.",
  "红绯": "Crimson",
  "热烈红绯，重点突出": "Bold crimson accents that highlight key points.",
  "蓝莹": "Blue Glow",
  "清透蓝色，适合技术与产品内容": "Clear blue, ideal for tech and product writing.",
  "兰青": "Orchid Teal",
  "青蓝配色，LeetCode 作者同款风格": "Teal-blue palette in a LeetCode-author style.",
  "山吹": "Yamabuki",
  "暖金与米白，温柔明亮": "Warm gold and cream, gentle and bright.",
  "前端之巅同款": "Top Dev",
  "前端之巅同款，红橙标题": "Top-dev style with red-orange headings.",
  "极客黑": "Geek Black",
  "黑橙撞色，代码感十足": "Black and orange contrast with a developer vibe.",
  "蔷薇紫": "Rose Purple",
  "柔雾紫，浪漫且专业": "Soft misty purple, romantic yet professional.",
  "萌绿": "Sprout",
  "嫩芽绿，轻盈活泼": "Sprout green, light and lively.",
  "全栈蓝": "Fullstack Blue",
  "全栈技术风，蓝色标题与卡片": "Fullstack tech style with blue headings and cards.",
  "极简黑": "Minimal Black",
  "黑白克制，留白充足": "Restrained black and white with generous whitespace.",
  "橙蓝风": "Orange Blue",
  "橙蓝互补，干净利落": "Complementary orange and blue, clean and crisp.",
  "明黄": "Amber",
  "黑黄撞色，醒目有力": "Bold black-and-yellow contrast.",
  "凝夜紫": "Night Purple",
  "适配深色模式，在夜色里发光": "Dark-mode ready, glowing in the night.",
  "萌粉": "Pink",
  "可爱粉调，适合生活与种草": "Cute pink tones for lifestyle and recommendation posts.",
  "Obsidian": "Obsidian",
  "暗色 Hexo 主题，简约而优雅": "A dark Hexo theme, simple and elegant.",
  "灵动蓝": "Vivid Blue",
  "深蓝渐变，沉浸式阅读": "Deep blue gradients for immersive reading.",
  "草原绿": "Grassland",
  "绿油油的大草原": "Lush green grassland vibes.",
  "科技蓝": "Tech Blue",
  "理性蓝调，结构清晰": "Rational blue tones with clear structure.",
  "WeFormat": "WeFormat",
  "橙红强调，杂志感排版": "Orange-red emphasis with a magazine feel.",
  "简": "Simple",
  "极简黑白，橙色点睛": "Minimal black and white with an orange accent.",
  "便签纸": "Memo Pad",
  "锤子便签主题第 2 版，手写温度": "A warm, handwritten memo-pad style.",
  "浩Nice 定制": "HaoNice Custom",
  "优秀的大鹏": "Youxiu de Dapeng",
  "倪豪": "Ni Hao",
  "PM维他命": "PM Vitamin",
  "一淼": "Yi Miao",
  "夜尽天明": "Ye Jin Tian Ming",
  "HeyRain": "HeyRain",
  "谭淞宸": "Tan Songchen",
  "krahets": "krahets",
  "野生萌萌怪": "Wild Mengmengguai",
  "Koala": "Koala",
  "Nealyang": "Nealyang",
  "小鱼": "Xiao Yu",
  "Bin": "Bin",
  "童欧巴": "Tong Ouba",
  "上官追风": "Shangguan Zhuifeng",
  "三钻": "San Zuan",
  "Tusi": "Tusi",
  "超人": "Chao Ren",
  "老法师昭昭": "Lao Fashi Zhaozhao",

  // ---------- 无障碍 / 工具提示 ----------
  "主菜单": "Main Menu",
  "文档库": "Document Library",
  "侧栏视图": "Sidebar View",
  "搜索文章": "Search Articles",
  "切换编辑与预览": "Switch Editor / Preview",
  "Markdown 编辑器": "Markdown Editor",
  "格式工具栏": "Formatting Toolbar",
  "公众号实时预览": "WeChat Live Preview",
  "打开主题库": "Open Theme Library",
  "切换外观": "Toggle Appearance",
  "设置分类": "Settings Sections",
  "主题分类": "Theme Categories",
  "搜索主题": "Search Themes",
  "主题分页": "Theme Pagination",
  "当前主题：": "Current theme:",
  "撤销（Ctrl+Z）": "Undo (Ctrl+Z)",
  "重做（Ctrl+Y）": "Redo (Ctrl+Y)",
  "粗体（Ctrl+B）": "Bold (Ctrl+B)",
  "斜体（Ctrl+I）": "Italic (Ctrl+I)",
  "行内代码（Ctrl+E）": "Inline Code (Ctrl+E)",
  "链接（Ctrl+K）": "Link (Ctrl+K)",
  "将当前排版复制到剪贴板，可直接粘贴到微信公众号编辑器": "Copy the formatted article to the clipboard for pasting into the WeChat editor",
  "拖动调整宽度，双击恢复均分": "Drag to resize; double-click to reset",
  "拖动调整编辑区与预览区宽度": "Drag to resize the editor and preview",
  "如何安装到桌面": "How to Install to Desktop",
  "粗体 ·": "Bold ·",
  "斜体 ·": "Italic ·",
  "链接 ·": "Link ·",
  "查找替换 ·": "Find & Replace ·",
  "主题：": "Theme:",
  "中文界面，显示名称「浩Nice」": "Chinese interface, using the Chinese brand name",
  "编辑": "Edit",
  "预览": "Preview",
  "关闭提示": "Dismiss notification",
  "自动保存": "Auto-save",
  "Windows / Linux 使用": "On Windows / Linux use",
  "，macOS 请对应使用": ", and on macOS use",
  "按": "Press",
  "或点击上方按钮，可以随时为当前文章保存一个快照。之后也可以在这里一键恢复。": "or click the button above to save a snapshot of the current article at any time. You can restore it here with one click.",
  "选择器请以": "Start selectors with",
  "开头。自定义样式优先级高于主题，并会随文章一起复制到公众号。": ". Custom styles override the theme and are included when copying to WeChat.",
  "代码块顶部显示红黄绿圆点与语言标签": "Show traffic-light dots and a language label atop code blocks",
  "确定要删除": "Are you sure you want to delete",
  "吗？该文章及其全部历史版本将被永久删除，无法恢复。": "? This article and all of its history versions will be permanently deleted and cannot be recovered.",
  "此操作会删除当前应用中的": "This will delete all",
  "全部文章、历史版本和设置": "articles, history versions and settings",
  "，并恢复到初始示例状态，且无法撤销。建议先在「文件 → 导出全部备份」中保存一份备份。": " in this app, restore the initial samples, and cannot be undone. Export a full backup from File first.",
  "这是一个参照 mdnice 编辑体验实现的本地优先版本。保留 Markdown 实时预览、": "A local-first desktop app inspired by mdnice, with live Markdown preview, ",
  "套公众号主题、样式微调、 一键复制到公众号、导出与历史版本等核心能力，同时去掉登录与云端依赖，打开即用、断网可用。": "WeChat themes, style tuning, one-click copy to WeChat, export and history — no sign-in or cloud dependency, ready offline.",
};

// 动态文本规则（按顺序匹配）
const PATTERNS: Array<[RegExp, string | ((...args: string[]) => string)]> = [
  [/^行数：(\d+)$/, "Lines: $1"],
  [/^字数：(\d+)$/, "Words: $1"],
  [/^字符数：(\d+)$/, "Chars: $1"],
  [/^已保存历史版本（(\d+) 字）$/, "History version saved ($1 words)"],
  [/^已选择 (\d+) 个字符$/, "$1 characters selected"],
  [/^行 (\d+)，列 (\d+)$/, "Ln $1, Col $2"],
  [/^已替换 (\d+) 处$/, "Replaced $1 occurrence(s)"],
  [/^预计阅读 (\d+) 分钟$/, "~$1 min read"],
  [/^(\d+) 字$/, "$1 words"],
  [/^(\d+) 字符$/, "$1 chars"],
  [/^(\d+) 行$/, "$1 lines"],
  [/^今天 (.+)$/, "Today $1"],
  [/^昨天 (.+)$/, "Yesterday $1"],
  [
    /^(\d+)月(\d+)日 (.+)$/,
    (...args: string[]) => {
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const m = months[Math.max(0, Math.min(11, parseInt(args[1], 10) - 1))];
      return `${m} ${args[2]}, ${args[3]}`;
    },
  ],
  [/^当前主题：(.+)，点击切换$/, (...args: string[]) => `Current theme: ${enOf(args[1])}. Click to change.`],
  [/^当前主题：(.+)$/, (...args: string[]) => `Current theme: ${enOf(args[1])}`],
  [/^主题：(.+)$/, (...args: string[]) => `Theme: ${enOf(args[1])}`],
  [/^已复制「(.+)」的排版内容，去公众号编辑器粘贴即可$/, 'Copied formatted content of "$1" — paste it into the WeChat editor'],
  [/^已复制为「(.+)」$/, 'Duplicated as "$1"'],
  [/^已导入「(.+)」$/, 'Imported "$1"'],
  [/^已导入 (\d+) 篇文章$/, "Imported $1 articles"],
  [/^已从「(.+)」模板创建文章$/, 'Created article from "$1" template'],
  [/^已删除「(.+)」$/, 'Deleted "$1"'],
  [/^已恢复到 (.+) 的版本$/, "Restored version from $1"],
  [/^PDF 已导出：(.+)$/, "PDF exported: $1"],
  [/^PDF 已导出$/, "PDF exported"],
  [/^已导出全部备份（(\d+) 篇文章、(\d+) 个历史版本）$/, "Full backup exported ($1 articles, $2 history versions)"],
  [/^备份导入成功：共恢复 (\d+) 篇文章$/, "Backup imported: $1 articles restored"],
  [/^备份导入成功：新增\/更新 (\d+) 篇文章$/, "Backup imported: $1 articles added/updated"],
  [/^复制失败：(.+)$/, "Copy failed: $1"],
  [/^导出 PDF 失败：(.+)$/, "PDF export failed: $1"],
  [/^导入失败：(.+)$/, "Import failed: $1"],
  [/^当前文章：(.+) · 最多保留 30 个版本$/, "Current article: $1 · Up to 30 versions"],
  [/^已按 (手机|宽屏) 宽度预览$/, (...args: string[]) => `Previewing at ${args[1] === "手机" ? "phone" : "wide"} width`],
  [/^收藏(.+)$/, (...args: string[]) => `Favorite ${enOf(args[1])}`],
  [/^取消收藏(.+)$/, (...args: string[]) => `Unfavorite ${enOf(args[1])}`],
  [/^使用主题 (.+)$/, (...args: string[]) => `Use theme ${enOf(args[1])}`],
  [/^(\d+) 套内置主题$/, "$1 built-in themes"],
  [/^(\d+) 套主题$/, "$1 themes"],
  [/^(\d+) 篇文章$/, "$1 articles"],
  [/^(\d+) 个历史版本$/, "$1 history versions"],
];

const enOf = (text: string): string => EN[text] ?? text;

export const translateUiText = (raw: string): string => {
  if (!raw) return raw;
  const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const lead = match ? match[1] : "";
  const core = match ? match[2] : raw;
  const trail = match ? match[3] : "";
  if (!core) return raw;
  if (!/[\u3400-\u9fff]/.test(core)) return raw;

  let out = EN[core];
  if (out === undefined) {
    for (const [re, rep] of PATTERNS) {
      if (re.test(core)) {
        out = typeof rep === "function" ? core.replace(re, rep as never) : core.replace(re, rep);
        break;
      }
    }
  }
  return out === undefined ? raw : lead + out + trail;
};

/* =========================================================
   UI 运行时翻译层：仅翻译界面文案，不触碰文章正文/标题等用户内容
   ========================================================= */
const SKIP_TEXT_SELECTOR = [
  ".cm-content",
  ".preview-paper .nice-content",
  ".full-preview-paper .nice-content",
  ".doc-title-input",
  ".doc-item-title",
  ".doc-item-excerpt",
  ".history-title",
  ".history-excerpt",
  ".css-editor",
  ".text-input",
  ".template-name",
  ".template-desc",
  ".template-tag",
].join(", ");

const SKIP_ATTR_SELECTOR = [
  ".cm-content",
  ".preview-paper .nice-content",
  ".full-preview-paper .nice-content",
].join(", ");

const ATTRS = ["placeholder", "title", "aria-label", "data-tip"] as const;

export const startUiTranslation = (lang: AppLanguage): (() => void) => {
  document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
  if (lang !== "en" || typeof document === "undefined" || !document.body) return () => {};

  let scheduled = false;
  let stopped = false;
  const translatedText = new WeakMap<Text, string>();
  const translatedAttrs = new WeakMap<Element, Map<string, string>>();

  const skippedParent = (el: Element | null): boolean => !!el && !!el.closest(SKIP_TEXT_SELECTOR);
  const skippedAttrParent = (el: Element | null): boolean => !!el && !!el.closest(SKIP_ATTR_SELECTOR);

  const translateTextNode = (node: Text) => {
    const parent = node.parentElement;
    if (!parent || skippedParent(parent)) return;
    if (["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"].includes(parent.tagName)) return;
    const current = node.nodeValue || "";
    if (translatedText.get(node) === current) return;
    const next = translateUiText(current);
    if (next !== current) {
      translatedText.set(node, next);
      node.nodeValue = next;
    }
  };

  const translateAttrs = (el: Element) => {
    if (skippedAttrParent(el)) return;
    let map = translatedAttrs.get(el);
    for (const attr of ATTRS) {
      const current = el.getAttribute(attr);
      if (current === null) continue;
      if (map && map.get(attr) === current) continue;
      const next = translateUiText(current);
      if (next !== current) {
        if (!map) {
          map = new Map();
          translatedAttrs.set(el, map);
        }
        map.set(attr, next);
        el.setAttribute(attr, next);
      }
    }
  };

  const applyAll = () => {
    if (stopped || !document.body) return;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null = walker.nextNode();
    while (node) {
      translateTextNode(node as Text);
      node = walker.nextNode();
    }
    document.body.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(",")).forEach(translateAttrs);
  };

  const schedule = () => {
    if (scheduled || stopped) return;
    scheduled = true;
    window.requestAnimationFrame(() => {
      scheduled = false;
      applyAll();
    });
  };

  const isInsideSkip = (node: Node | null): boolean => {
    if (!node) return true;
    const el = node.nodeType === 1 ? (node as Element) : node.parentElement;
    if (!el) return true;
    return skippedParent(el);
  };

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === "characterData") {
        if (!isInsideSkip(m.target)) {
          schedule();
          return;
        }
      } else if (m.type === "childList") {
        const nodes = [...Array.from(m.addedNodes), ...Array.from(m.removedNodes)];
        if (nodes.some((n) => !isInsideSkip(n))) {
          schedule();
          return;
        }
      } else if (m.type === "attributes") {
        if (!skippedAttrParent(m.target as Element)) {
          schedule();
          return;
        }
      }
    }
  });

  applyAll();
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS],
  });
  observer.takeRecords();

  return () => {
    stopped = true;
    observer.disconnect();
  };
};
