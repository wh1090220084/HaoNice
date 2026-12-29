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
  args: ["--no-sandbox"],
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
const shot = async (name) => page.screenshot({path: path.join(SHOTS, name)});
const menuClick = async (menu, itemText) => {
  await page.locator(".menu-trigger", {hasText: menu}).first().click();
  await page.locator(".menu-dropdown .menu-item", {hasText: itemText}).first().click();
};
const openTheme = async () => {
  await page.locator(".menu-trigger", {hasText: "主题"}).first().click();
  await page.locator(".menu-dropdown .menu-item", {hasText: "打开主题库"}).first().click();
  await page.waitForSelector(".theme-modal");
};
const pasteMarkdown = async (text) => {
  await page.evaluate((t) => navigator.clipboard.writeText(t), text);
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Control+v");
  await wait(650);
};
const readClipboard = async () =>
  page.evaluate(async () => {
    const items = await navigator.clipboard.read();
    const out = {};
    for (const item of items) {
      if (item.types.includes("text/html")) out.html = await (await item.getType("text/html")).text();
      if (item.types.includes("text/plain")) out.text = await (await item.getType("text/plain")).text();
    }
    return out;
  });

await page.goto(TARGET_URL, {waitUntil: "networkidle"});
await page.waitForSelector(".app");
await wait(600);

/* ================= 1. 外链转脚注 ================= */
check("默认保留外链", (await page.locator('.preview-paper a[href^="https://www.markdownguide.org"]').count()) === 1);
await menuClick("功能", "微信外链转脚注");
await wait(600);
check("开启外链转脚注后生成参考链接", (await page.locator(".preview-paper .ref-links").count()) === 1);
check("外链被替换为上标引用", (await page.locator(".preview-paper .md-link-ref sup").count()) === 1);
check("正文不再包含外链锚点", (await page.locator('.preview-paper a[href^="https://www.markdownguide.org"]').count()) === 0);
await shot("30-footnote-mode.png");
await page.locator(".copy-btn").click();
await wait(800);
const clipFoot = await readClipboard();
check("复制结果包含参考链接", (clipFoot.html || "").includes("参考链接") && (clipFoot.html || "").includes("https://www.markdownguide.org/"));
check("复制结果保留 TOC 锚点", (clipFoot.html || "").includes("mn-h-"));
await menuClick("功能", "微信外链转脚注");
await wait(500);
check("关闭外链转脚注后恢复外链", (await page.locator('.preview-paper a[href^="https://www.markdownguide.org"]').count()) === 1);

/* ================= 2. 高级语法 ================= */
await page.locator(".new-doc-btn").click();
await wait(500);
await pasteMarkdown(
  "# 高级语法测试\n\n拼音示例：{重庆|chóng qìng}\n\n![封面图](/sample-cover.svg =40%x)\n\n脚注示例[^1]。\n\n[^1]: 这是脚注内容。\n\n| 名称 | 数值 |\n| :--- | ---: |\n| 甲 | 1 |\n| 乙 | 2 |\n\n```python\ndef hello(name: str) -> str:\n    return f\"Hello, {name}!\"\n```\n"
);
check("高级语法：自动标题", (await page.locator(".doc-title-input").inputValue()) === "高级语法测试");
check("注音语法渲染", (await page.locator(".preview-paper ruby rt").first().textContent()) === "chóng qìng");
check("图片尺寸语法生效", await page.locator(".preview-paper .md-figure img").first().evaluate((el) => el.style.width === "40%"));
check("图片可加载", await page.locator(".preview-paper .md-figure img").first().evaluate((el) => el.complete && el.naturalWidth > 0));
check("脚注语法渲染", (await page.locator(".preview-paper .footnotes").count()) === 1);
check("表格渲染", (await page.locator(".preview-paper table th").count()) === 2);
check("Python 代码高亮", (await page.locator(".preview-paper .hljs-keyword").count()) >= 2);
await shot("31-advanced-syntax.png");

// 显示图片说明
await menuClick("样式", "排版与自定义 CSS");
await page.waitForSelector(".style-modal");
await page.locator(".style-switch-row", {hasText: "显示图片说明"}).locator(".switch").click();
await wait(350);
await page.locator(".style-modal .modal-close").click();
await wait(400);
check("开启显示图片说明后出现图注", (await page.locator(".preview-paper .md-figure figcaption").first().textContent()) === "封面图");

// 预览中复制代码
await page.locator(".preview-paper .code-copy").click();
await wait(350);
const codeClip = await page.evaluate(() => navigator.clipboard.readText());
check("代码块复制按钮生效", codeClip.includes("def hello(name: str)") && codeClip.includes("return f"), codeClip.slice(0, 40).replace(/\n/g, " "));
check("代码复制按钮文案反馈", (await page.locator(".preview-paper .code-copy").innerText()).includes("已复制"));

/* ================= 3. 主题收藏与搜索 ================= */
await openTheme();
await wait(250);
const favBefore = parseInt((await page.locator(".theme-tab").nth(1).locator(".theme-tab-count").innerText()).trim(), 10);
const favTargetName = (await page.locator(".theme-card-name").first().innerText()).trim();
await page.locator(".theme-card").first().locator(".theme-fav-btn").click();
await wait(250);
const favAfter = parseInt((await page.locator(".theme-tab").nth(1).locator(".theme-tab-count").innerText()).trim(), 10);
check("收藏主题计数增加", favAfter === favBefore + 1, `${favBefore} -> ${favAfter}`);
await page.locator(".theme-tab").nth(1).click();
await wait(200);
check("收藏筛选显示已收藏主题", (await page.locator(".theme-card").count()) === favAfter && (await page.locator(".theme-card", {hasText: favTargetName}).count()) === 1, `target=${favTargetName}`);
await page.locator(".theme-tab").nth(0).click();
await page.locator(".theme-search input").fill("Obsidian");
await wait(250);
check("主题搜索命中", (await page.locator(".theme-card").count()) === 1 && (await page.locator(".theme-card-name").innerText()).trim() === "Obsidian");
await page.locator(".theme-search input").fill("不存在的主题xyz");
await wait(250);
check("主题搜索空状态", (await page.locator(".theme-empty").count()) === 1);
await page.locator(".theme-search button").click();
await page.locator(".theme-modal .modal-close").click();
await wait(250);

/* ================= 4. 历史版本恢复 ================= */
await pasteMarkdown("# 版本测试\n\n这是版本一的内容。\n");
await wait(500);
await page.keyboard.press("Control+s");
await wait(650);
await pasteMarkdown("# 版本测试\n\n这是版本二的内容，已经修改。\n");
await wait(600);
await menuClick("功能", "历史版本…");
await page.waitForSelector(".history-modal");
await wait(250);
const beforeRestore = await page.locator(".history-item").count();
check("历史版本包含保存点", beforeRestore >= 1, `count=${beforeRestore}`);
await page.locator(".history-restore-btn").first().click();
await wait(800);
check("恢复历史版本后内容回滚", (await page.locator(".preview-paper .nice-content p").first().textContent()).includes("版本一"));
await menuClick("功能", "历史版本…");
await page.waitForSelector(".history-modal");
await wait(250);
check("恢复前自动生成备份版本", (await page.locator(".history-label", {hasText: "恢复前自动备份"}).count()) >= 1);
await page.locator(".history-modal .modal-close").click();
await wait(250);

/* ================= 5. 复制 / 重命名 / 收藏 / 删除 ================= */
const docCountBefore = parseInt((await page.locator(".sidebar-tab").first().locator(".tab-count").innerText()).trim(), 10);
await page.locator(".doc-item").first().locator(".doc-icon-btn").last().click();
await wait(150);
await page.locator(".doc-menu-item", {hasText: "复制一份"}).click();
await wait(600);
check("复制文章", (await page.locator(".doc-title-input").inputValue()).includes("副本"), await page.locator(".doc-title-input").inputValue());
const docCountAfterDup = parseInt((await page.locator(".sidebar-tab").first().locator(".tab-count").innerText()).trim(), 10);
check("复制后文章数 +1", docCountAfterDup === docCountBefore + 1, `${docCountBefore} -> ${docCountAfterDup}`);

// 收藏当前文章
await page.locator(".doc-item").first().hover();
await page.locator(".doc-item").first().locator(".star-btn").click();
await wait(250);
await page.locator(".filter-pill", {hasText: "收藏"}).click();
await wait(250);
check("收藏筛选包含当前文章", (await page.locator(".doc-item", {hasText: "副本"}).count()) >= 1);
await page.locator(".filter-pill", {hasText: "全部"}).click();
await wait(200);

// 删除取消
await page.locator(".doc-item").first().locator(".doc-icon-btn").last().click();
await wait(150);
await page.locator(".doc-menu-item", {hasText: "删除文章"}).click();
await page.waitForSelector(".confirm-body");
await shot("32-delete-confirm.png");
await page.locator(".modal-panel .ghost-btn", {hasText: "取消"}).click();
await wait(250);
check("取消删除保留文章", parseInt((await page.locator(".sidebar-tab").first().locator(".tab-count").innerText()).trim(), 10) === docCountAfterDup);
// 删除确认
await page.locator(".doc-item").first().locator(".doc-icon-btn").last().click();
await wait(150);
await page.locator(".doc-menu-item", {hasText: "删除文章"}).click();
await page.waitForSelector(".confirm-body");
await page.locator(".danger-solid-btn").click();
await wait(600);
const docCountAfterDelete = parseInt((await page.locator(".sidebar-tab").first().locator(".tab-count").innerText()).trim(), 10);
check("确认删除文章", docCountAfterDelete === docCountAfterDup - 1, `${docCountAfterDup} -> ${docCountAfterDelete}`);

/* ================= 6. 导入 Markdown 文件 ================= */
const mdInput = page.locator('input[type="file"][accept*=".md"]');
await mdInput.setInputFiles({
  name: "导入测试.md",
  mimeType: "text/markdown",
  buffer: Buffer.from("# 从文件导入\n\n这是通过导入功能创建的文章。\n\n- 第一项\n- 第二项\n", "utf-8"),
});
await wait(800);
check("导入 Markdown 文件", (await page.locator(".doc-title-input").inputValue()) === "导入测试");
check("导入文件内容渲染", (await page.locator(".preview-paper .nice-content h1").first().textContent()).includes("从文件导入"));

/* ================= 7. 备份 / 清空 / 恢复 ================= */
const [dlBackup] = await Promise.all([
  page.waitForEvent("download", {timeout: 20000}),
  menuClick("文件", "导出全部备份"),
]);
const backupPath = path.join(OUT, "backup-extra.json");
await dlBackup.saveAs(backupPath);
const backupData = JSON.parse(fs.readFileSync(backupPath, "utf-8"));
check("备份包含全部文章", backupData.docs.length === docCountAfterDelete + 1, `docs=${backupData.docs.length}`);

await menuClick("设置", "打开设置");
await page.waitForSelector(".settings-modal");
await page.locator(".settings-nav-item", {hasText: "数据与备份"}).click();
await wait(200);
await page.locator(".danger-btn").click();
await page.waitForSelector(".confirm-body");
check("清空数据前弹出二次确认", (await page.locator(".confirm-body").innerText()).includes("无法撤销"));
await page.locator(".danger-solid-btn").click();
await wait(900);
const docsAfterClear = parseInt((await page.locator(".sidebar-tab").first().locator(".tab-count").innerText()).trim(), 10);
check("清空后恢复初始示例（2 篇）", docsAfterClear === 2, `docs=${docsAfterClear}`);
check("清空后主题恢复橙心", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "orange");

// 导入备份
const backupInput = page.locator('input[type="file"][accept*=".json"]');
await backupInput.setInputFiles(backupPath);
await wait(1200);
const docsAfterImport = parseInt((await page.locator(".sidebar-tab").first().locator(".tab-count").innerText()).trim(), 10);
check("导入备份恢复文章", docsAfterImport === backupData.docs.length, `docs=${docsAfterImport}/${backupData.docs.length}`);
check("导入备份后可见导入文章", (await page.locator(".doc-item", {hasText: "导入测试"}).count()) === 1);

/* ================= 8. 导出 PDF 入口（无阻塞） ================= */
await page.locator(".doc-item", {hasText: "导入测试"}).click();
await wait(500);
await menuClick("文件", "导出 PDF");
await wait(900);
const pdfToast = await page.locator(".toast-message").textContent().catch(() => "");
check("导出 PDF 触发打印流程", pdfToast.includes("打印窗口"), pdfToast);
await wait(400);

/* ================= 9. 离线可用（Service Worker） ================= */
await page.evaluate(async () => {
  if ("serviceWorker" in navigator) await navigator.serviceWorker.ready;
});
await wait(600);
await page.reload({waitUntil: "networkidle"});
await page.waitForSelector(".app");
await wait(700);
const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
check("Service Worker 已接管页面", controlled);
if (controlled) {
  await wait(500);
  await context.setOffline(true);
  await page.reload({waitUntil: "domcontentloaded"}).catch(() => {});
  await wait(1200);
  const offlineOk = (await page.locator(".app").count()) === 1;
  check("断网后可离线打开", offlineOk);
  if (offlineOk) {
    check("离线状态下文章仍可用", (await page.locator(".doc-item").count()) >= 2, `docs=${await page.locator(".doc-item").count()}`);
    await shot("33-offline.png");
  }
  await context.setOffline(false);
}

fs.writeFileSync(path.join(OUT, "results-extra.json"), JSON.stringify({results, errors}, null, 2));
console.log("\n===== 汇总 =====");
console.log(`通过 ${results.filter((r) => r.ok).length}/${results.length}`);
if (errors.length) console.log("浏览器错误：\n" + [...new Set(errors)].join("\n"));
else console.log("浏览器无 console/page 错误");
await browser.close();
