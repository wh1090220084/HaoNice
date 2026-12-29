import {chromium} from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const TARGET_URL = process.env.MN_URL || "http://127.0.0.1:8787/";
const ROOT = path.resolve(".");
const SHOTS = path.join(ROOT, "screenshots");
const OUT = path.join(ROOT, "test-output");
fs.mkdirSync(SHOTS, {recursive: true});
fs.mkdirSync(OUT, {recursive: true});

const results = [];
const errors = [];
const check = (name, cond, extra = "") => {
  results.push({name, ok: !!cond, extra});
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (process.platform === "win32" ? "C:/Program Files/Google/Chrome/Application/chrome.exe" : process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : "/usr/bin/google-chrome"),
  headless: true,
  args: ["--disable-features=msEdgeSidebar", "--no-sandbox"],
});
const context = await browser.newContext({
  viewport: {width: 1600, height: 1000},
  acceptDownloads: true,
  locale: "zh-CN",
});
await context.grantPermissions(["clipboard-read", "clipboard-write"], {origin: new URL(TARGET_URL).origin});
const page = await context.newPage();
page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
});

const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name, fullPage = false) => {
  await page.screenshot({path: path.join(SHOTS, name), fullPage});
};
const menuClick = async (menu, itemText) => {
  await page.locator(".menu-trigger", {hasText: menu}).first().click();
  await page.locator(".menu-dropdown .menu-item", {hasText: itemText}).first().click();
};

await page.goto(TARGET_URL, {waitUntil: "networkidle"});
await page.waitForSelector(".app");
await wait(700);
await shot("01-home.png");

check("初始标题", (await page.title()).includes("欢迎使用 浩Nice") && (await page.title()).includes("浩Nice"), await page.title());
check("种子文章 2 篇", (await page.locator(".doc-item").count()) === 2);
check("预览渲染标题", (await page.locator(".preview-paper .nice-content h1").first().textContent()).includes("欢迎使用 浩Nice"));
check("代码高亮存在", (await page.locator(".preview-paper .hljs-keyword").count()) > 0);
check("公式渲染存在", (await page.locator(".preview-paper .katex").count()) > 0);
check("目录渲染存在", (await page.locator(".preview-paper .md-toc").count()) === 1);

/* ---------- 新建文章 + 编辑 + 自动保存 ---------- */
await page.locator(".new-doc-btn").click();
await wait(500);
check("新建文章后编辑器为空", (await page.locator(".cm-placeholder").count()) === 1 && (await page.locator(".doc-title-input").inputValue()) === "未命名文章");
const testMarkdown = "# 自动化测试文章\n\n这是一段用于测试的正文，包含 **粗体** 和 `代码`。\n\n- [x] 已完成\n- [ ] 待完成\n\n[TOC]\n\n## 第二节\n\n> 引用内容\n\n```js\nconst answer = 42;\nconsole.log(answer);\n```\n";
await page.evaluate((text) => navigator.clipboard.writeText(text), testMarkdown);
await page.locator(".cm-content").click();
await page.keyboard.press("Control+v");
await wait(900);
check("自动提取标题", (await page.locator(".doc-title-input").inputValue()) === "自动化测试文章", await page.locator(".doc-title-input").inputValue());
check("预览实时更新", (await page.locator(".preview-paper .nice-content h1").first().textContent()).includes("自动化测试文章"));
check("任务清单渲染", (await page.locator(".preview-paper .task-list-item").count()) === 2);
check("保存状态变为已保存", (await page.locator(".save-chip").innerText()).includes("已保存到本地"), await page.locator(".save-chip").innerText());
await shot("02-new-doc.png");

/* ---------- 刷新持久化 ---------- */
await wait(300);
await page.reload({waitUntil: "networkidle"});
await page.waitForSelector(".app");
await wait(500);
check("刷新后文档保留", (await page.locator(".doc-item").count()) === 3, `docs=${await page.locator(".doc-item").count()}`);
check("刷新后当前文章保留", (await page.locator(".doc-title-input").inputValue()) === "自动化测试文章", await page.locator(".doc-title-input").inputValue());
check("刷新后内容保留", (await page.locator(".preview-paper .nice-content h1").first().textContent()).includes("自动化测试文章"));

/* ---------- 主题库 ---------- */
await page.locator(".theme-chip").click();
await page.waitForSelector(".theme-modal");
await wait(300);
check("主题库 32 套（每页 12 套）", (await page.locator(".theme-card").count()) === 12 && (await page.locator(".page-num").count()) === 3, `第一页卡片数=${await page.locator(".theme-card").count()}`);
await shot("03-theme-modal.png");
await page.locator(".page-num", {hasText: /^3$/}).click();
await wait(250);
await page.locator(".theme-card", {hasText: "Obsidian"}).click();
await wait(600);
check("应用 Obsidian 主题", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "obsidian");
const bgObs = await page.locator(".preview-paper .nice-content").evaluate((el) => getComputedStyle(el).backgroundColor);
check("Obsidian 背景为深色", bgObs === "rgb(22, 23, 29)", bgObs);
await shot("04-obsidian.png");

// 遍历所有主题，确认 30 套均可应用
const appliedThemes = [];
const openThemePage = async (pageNo) => {
  if ((await page.locator(".theme-modal").count()) === 0) {
    await page.locator(".theme-chip").click();
    await page.waitForSelector(".theme-modal");
  }
  if (pageNo > 1) {
    await page.locator(".page-num", {hasText: new RegExp(`^${pageNo}$`)}).click();
    await wait(120);
  }
};
for (let pageNo = 1; pageNo <= 3; pageNo++) {
  await openThemePage(pageNo);
  const count = await page.locator(".theme-card").count();
  for (let i = 0; i < count; i++) {
    await openThemePage(pageNo);
    const card = page.locator(".theme-card").nth(i);
    const name = (await card.locator(".theme-card-name").innerText()).trim();
    await card.click();
    await wait(130);
    const themeId = await page.locator(".preview-paper .nice-content").getAttribute("data-theme");
    appliedThemes.push(`${name}:${themeId}`);
  }
}
check("32 套主题全部可应用（含圣斗士星矢、皮卡丘）", appliedThemes.length === 32 && appliedThemes[0] === "圣斗士星矢:saint-seiya" && appliedThemes[1] === "皮卡丘:pikachu", `count=${appliedThemes.length}`);
fs.writeFileSync(path.join(OUT, "themes-applied.json"), JSON.stringify(appliedThemes, null, 2));

// 切回橙心，方便后续截图与复制验证
await page.locator(".theme-chip").click();
await page.waitForSelector(".theme-modal");
await page.locator(".theme-card", {hasText: "橙心"}).click();
await wait(500);
check("切回橙心主题", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "orange");

/* ---------- 复制到公众号 ---------- */
await page.locator(".copy-btn").click();
await wait(700);
const toastText = await page.locator(".toast-message").textContent().catch(() => "");
check("复制后出现提示", toastText.includes("已复制"), toastText);
await shot("05-copied-toast.png");
const clip = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  const out = {};
  for (const item of items) {
    if (item.types.includes("text/html")) out.html = await (await item.getType("text/html")).text();
    if (item.types.includes("text/plain")) out.text = await (await item.getType("text/plain")).text();
  }
  return out;
});
fs.writeFileSync(path.join(OUT, "clipboard.html"), clip.html || "");
fs.writeFileSync(path.join(OUT, "clipboard.txt"), clip.text || "");
check("剪贴板包含富文本 HTML", (clip.html || "").length > 5000, `len=${(clip.html || "").length}`);
check("剪贴板 HTML 为内联样式", (clip.html || "").includes("style=") && !(clip.html || "").includes("<style"));
check("剪贴板不含复制按钮", !(clip.html || "").includes("code-copy"));
check("剪贴板包含纯文本回退", (clip.text || "").includes("自动化测试文章"));
check("剪贴板内联代码背景色", (clip.html || "").includes("background-color"));

// 用剪贴板 HTML 还原页面，验证粘贴后的视觉效果
const clipPage = await context.newPage();
await clipPage.setViewportSize({width: 440, height: 900});
await clipPage.setContent(
  `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#eef0f3;padding:20px 10px;} .wrap{width:390px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.1);}</style></head><body><div class="wrap">${clip.html || ""}</div></body></html>`
);
await clipPage.waitForTimeout(500);
await clipPage.screenshot({path: path.join(SHOTS, "06-clipboard-render.png"), fullPage: true});
await clipPage.close();

/* ---------- 样式与自定义 CSS ---------- */
await menuClick("样式", "排版微调");
await page.waitForSelector(".style-modal");
await wait(300);
await shot("07-style-modal.png");
await page.locator("#font-size-range").evaluate((el) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  setter.call(el, "18");
  el.dispatchEvent(new Event("input", {bubbles: true}));
  el.dispatchEvent(new Event("change", {bubbles: true}));
});
await wait(250);
const previewFont = await page.locator(".preview-paper .nice-content").evaluate((el) => getComputedStyle(el).fontSize);
check("字号滑块实时生效", previewFont === "18px", previewFont);
await page.locator(".preset-chip", {hasText: "正文首行缩进"}).click();
await wait(700);
const indent = await page.locator(".preview-paper .nice-content p").first().evaluate((el) => getComputedStyle(el).textIndent);
check("自定义 CSS 实时生效", indent === "36px", indent);
await page.locator(".css-editor").fill(".nice-content h2 { letter-spacing: 0.1em; }");
await wait(600);
const ls = await page.locator(".preview-paper .nice-content h2").first().evaluate((el) => getComputedStyle(el).letterSpacing);
check("自定义 CSS 手动输入生效", ls === "2.16px" || parseFloat(ls) > 1.5, ls);
await shot("08-style-applied.png");
check("自定义样式已保存到文章", (await page.locator("#mn-doc-custom-css").textContent()).includes("letter-spacing"));
await page.locator("#font-size-range").evaluate((el) => {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  setter.call(el, "16");
  el.dispatchEvent(new Event("input", {bubbles: true}));
  el.dispatchEvent(new Event("change", {bubbles: true}));
});
await page.locator(".ghost-btn", {hasText: "重置 CSS"}).click();
await wait(500);
await page.locator(".style-modal .modal-close").click();
await wait(300);

/* ---------- 历史版本 ---------- */
await page.keyboard.press("Control+s");
await wait(700);
const snapToast = await page.locator(".toast-message").textContent().catch(() => "");
check("Ctrl+S 保存历史版本", snapToast.includes("历史版本"), snapToast);
await menuClick("功能", "历史版本…");
await page.waitForSelector(".history-modal");
await wait(300);
check("历史版本列表存在记录", (await page.locator(".history-item").count()) >= 1, `count=${await page.locator(".history-item").count()}`);
await shot("09-history-modal.png");
await page.locator(".history-modal .modal-close").click();
await wait(250);

/* ---------- 查找替换 ---------- */
await page.keyboard.press("Control+f");
await wait(300);
check("Ctrl+F 打开查找栏", await page.locator(".find-bar").isVisible());
await page.locator(".find-input").first().fill("测试");
await wait(300);
const countText = await page.locator(".find-count").textContent();
check("查找匹配计数", /\d+\/\d+/.test(countText || "") && !countText.startsWith("0/"), countText);
await page.locator(".find-input").nth(1).fill("验证");
await page.locator(".find-action-btn", {hasText: "全部替换"}).click();
await wait(500);
check("全部替换生效", (await page.locator(".find-notice").textContent()).includes("已替换"), await page.locator(".find-notice").textContent());
await page.keyboard.press("Escape");
await wait(250);
check("Esc 关闭查找栏", (await page.locator(".find-bar").count()) === 0);

/* ---------- 格式工具栏 ---------- */
await page.locator(".cm-content").click();
await page.keyboard.press("Control+End");
await page.keyboard.type("\n\n");
await page.locator('.tool-btn[aria-label="粗体"]').click();
await wait(350);
check("粗体按钮插入语法", (await page.locator(".cm-content").innerText()).includes("**粗体文字**"));
await page.keyboard.type("补充文本");
await wait(500);

/* ---------- 全屏预览 ---------- */
await page.locator(".preview-full-btn").click();
await page.waitForSelector(".full-preview-overlay");
await wait(350);
check("全屏预览打开", await page.locator(".full-preview-paper .nice-content").isVisible());
await shot("10-full-preview.png");
await page.keyboard.press("Escape");
await wait(300);
check("Esc 关闭全屏预览", (await page.locator(".full-preview-overlay").count()) === 0);

/* ---------- 导出 ---------- */
const [dlHtml] = await Promise.all([
  page.waitForEvent("download", {timeout: 20000}),
  menuClick("文件", "导出 HTML"),
]);
await dlHtml.saveAs(path.join(OUT, dlHtml.suggestedFilename()));
const htmlPath = path.join(OUT, dlHtml.suggestedFilename());
const exportedHtml = fs.readFileSync(htmlPath, "utf-8");
check("导出 HTML 文件", exportedHtml.includes("<!doctype html>") && exportedHtml.includes("自动化验证文章"), dlHtml.suggestedFilename());

const [dlMd] = await Promise.all([
  page.waitForEvent("download", {timeout: 20000}),
  menuClick("文件", "导出 Markdown"),
]);
await dlMd.saveAs(path.join(OUT, dlMd.suggestedFilename()));
check("导出 Markdown 文件", fs.readFileSync(path.join(OUT, dlMd.suggestedFilename()), "utf-8").includes("# 自动化验证文章"), dlMd.suggestedFilename());

const [dlBackup] = await Promise.all([
  page.waitForEvent("download", {timeout: 20000}),
  menuClick("文件", "导出全部备份"),
]);
await dlBackup.saveAs(path.join(OUT, dlBackup.suggestedFilename()));
const backup = JSON.parse(fs.readFileSync(path.join(OUT, dlBackup.suggestedFilename()), "utf-8"));
check("导出全部备份", backup.app === "marknice-local" && backup.docs.length === 3, `docs=${backup.docs.length}`);

// 导出长图
await wait(400);
const [dlPng] = await Promise.all([
  page.waitForEvent("download", {timeout: 60000}),
  menuClick("文件", "导出长图"),
]);
await dlPng.saveAs(path.join(OUT, dlPng.suggestedFilename()));
const pngSize = fs.statSync(path.join(OUT, dlPng.suggestedFilename())).size;
check("导出长图 PNG", pngSize > 30000, `${dlPng.suggestedFilename()} ${pngSize} bytes`);
await wait(800);
await shot("11-after-exports.png");

/* ---------- 设置弹窗 ---------- */
await menuClick("设置", "打开设置");
await page.waitForSelector(".settings-modal");
await wait(300);
await shot("12-settings-general.png");
await page.locator(".settings-nav-item", {hasText: "编辑器"}).click();
await wait(200);
await shot("13-settings-editor.png");
await page.locator(".settings-nav-item", {hasText: "数据与备份"}).click();
await wait(200);
await shot("14-settings-data.png");
await page.locator(".settings-nav-item", {hasText: "关于"}).click();
await wait(200);
await shot("15-settings-about.png");
await page.locator(".settings-nav-item", {hasText: "通用设置"}).click();
await page.locator(".appearance-card.dark").click();
await wait(450);
check("切换深色外观", (await page.locator(".app").getAttribute("data-appearance")) === "dark");
await shot("16-dark-appearance.png");
await page.locator(".appearance-card.light").click();
await wait(300);
await page.locator(".settings-modal .modal-close").click();
await wait(250);

/* ---------- 帮助 ---------- */
await menuClick("帮助", "使用指南");
await page.waitForSelector(".help-modal");
await wait(300);
await shot("17-help-guide.png");
await page.locator(".help-tab", {hasText: "快捷键"}).click();
await wait(200);
await shot("18-help-shortcuts.png");
await page.locator(".help-tab", {hasText: "关于"}).click();
await wait(200);
await shot("19-help-about.png");
await page.locator(".help-modal .modal-close").click();
await wait(200);

/* ---------- 模板 ---------- */
await page.locator(".sidebar-tab", {hasText: "模板"}).click();
await wait(250);
await shot("20-templates.png");
await page.locator(".template-card", {hasText: "技术博客"}).click();
await wait(600);
check("从模板新建文章", (await page.locator(".doc-title-input").inputValue()).includes("从 0 到 1"), await page.locator(".doc-title-input").inputValue());
await shot("21-template-created.png");
await page.locator(".sidebar-tab", {hasText: "文章"}).click();
await wait(200);
check("模板创建后文章数增加", (await page.locator(".doc-item").count()) === 4, `count=${await page.locator(".doc-item").count()}`);

/* ---------- 侧栏操作：重命名、复制、收藏、删除 ---------- */
await page.locator(".doc-item").first().locator(".doc-icon-btn").last().click();
await wait(150);
await page.locator(".doc-menu-item", {hasText: "重命名"}).click();
await page.waitForSelector(".modal-panel");
await page.locator("#rename-doc-input").fill("重命名后的文章");
await page.locator(".modal-panel .primary-btn", {hasText: "保存"}).click();
await wait(400);
check("重命名文章", (await page.locator(".doc-item").first().locator(".doc-item-title").innerText()) === "重命名后的文章");

/* ---------- 响应式 ---------- */
await page.setViewportSize({width: 1280, height: 800});
await wait(500);
await shot("22-1280.png");
const overflow1280 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
check("1280 宽度无横向溢出", !overflow1280);

await page.setViewportSize({width: 900, height: 800});
await wait(500);
await shot("23-900.png");
check("900 宽度侧栏自动收起为抽屉", (await page.locator(".sidebar").count()) === 0);

await page.setViewportSize({width: 390, height: 844});
await wait(500);
await shot("24-mobile.png");
const overflow390 = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
check("390 宽度无横向溢出", !overflow390);
await page.locator(".mobile-pane-switch button", {hasText: "预览"}).click();
await wait(400);
await shot("25-mobile-preview.png");
check("移动端可切换到预览", await page.locator(".preview-pane").isVisible());

fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({results, errors}, null, 2));
console.log("\n===== 汇总 =====");
console.log(`通过 ${results.filter((r) => r.ok).length}/${results.length}`);
if (errors.length) console.log("浏览器错误：\n" + [...new Set(errors)].join("\n"));
else console.log("浏览器无 console/page 错误");
await browser.close();
