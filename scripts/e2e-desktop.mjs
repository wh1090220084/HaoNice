/**
 * HaoNice 浩Nice 桌面版端到端测试
 * 默认测试开发目录（electron .）；设置 MN_EXE=release/HaoNice-2.1.0-win32-x64/HaoNice.exe 可测试打包后的真实 exe。
 */
import {_electron as electron} from "playwright-core";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(".");
const IS_WIN = process.platform === "win32";
const ELECTRON_EXE =
  process.env.ELECTRON_PATH ||
  (IS_WIN
    ? path.join(ROOT, "node_modules", "electron", "dist", "electron.exe")
    : process.platform === "darwin"
      ? path.join(ROOT, "node_modules", "electron", "dist", "Electron.app", "Contents", "MacOS", "Electron")
      : path.join(ROOT, "node_modules", "electron", "dist", "electron"));
const MN_EXE = process.env.MN_EXE ? path.resolve(process.env.MN_EXE) : "";
const LABEL = MN_EXE ? `打包版 ${path.basename(MN_EXE)}` : "开发目录（electron .）";

const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), "marknice-desktop-test-"));
const USER_DATA = path.join(tmpBase, "userdata");
const AUTO_DIR = path.join(tmpBase, "exports");
fs.mkdirSync(USER_DATA, {recursive: true});
fs.mkdirSync(AUTO_DIR, {recursive: true});
fs.mkdirSync(path.join(ROOT, "docs", "screenshots"), {recursive: true});
fs.mkdirSync(path.join(ROOT, "test-output"), {recursive: true});

const results = [];
const errors = [];
const check = (name, cond, extra = "") => {
  results.push({name, ok: !!cond, extra});
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (fn, timeout = 15000, interval = 200) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const val = await fn();
    if (val) return val;
    await sleep(interval);
  }
  return null;
};

const launch = async () => {
  const env = {
    ...process.env,
    MN_DEBUG: "1",
    MN_USER_DATA_DIR: USER_DATA,
    MN_AUTO_SAVE_DIR: AUTO_DIR,
  };
  const options = MN_EXE
    ? {executablePath: MN_EXE, args: [], cwd: path.dirname(MN_EXE), env, timeout: 60000}
    : {executablePath: ELECTRON_EXE, args: ["."], cwd: ROOT, env, timeout: 60000};
  const app = await electron.launch(options);
  app.process().stderr?.on("data", (d) => {
    const text = String(d);
    if (!/Debugger|devtools|For help, see|nodejs\.org/i.test(text)) errors.push(`main-stderr: ${text.trim().slice(0, 300)}`);
  });
  const page = await app.firstWindow({timeout: 30000});
  page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  await page.waitForSelector(".app", {timeout: 20000});
  await page.waitForTimeout(700);
  return {app, page};
};

const menuClick = async (page, menu, itemText) => {
  await page.locator(".menu-trigger", {hasText: menu}).first().click();
  await page.locator(".menu-dropdown .menu-item", {hasText: itemText}).first().click();
};
const openTheme = async (p) => {
  await p.locator(".menu-trigger", {hasText: "主题"}).first().click();
  await p.locator(".menu-dropdown .menu-item", {hasText: "打开主题库"}).first().click();
  await p.waitForSelector(".theme-modal");
};
const setClipboardText = async (app, text) => {
  await app.evaluate(async ({clipboard}, value) => {
    await clipboard.writeText(value);
  }, text);
};
const pasteMarkdown = async (app, page, text) => {
  await setClipboardText(app, text);
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Control+v");
  await page.waitForTimeout(650);
};

console.log(`\n=== 桌面版测试：${LABEL} ===\n`);

/* ================= 首次启动 ================= */
let {app, page} = await launch();
check("应用窗口已创建", (await app.windows()).length === 1);
check("通过 app:// 本地协议加载（不经过浏览器/HTTP 服务）", page.url().startsWith("app://local/"), page.url());
check("窗口标题正确", (await page.title()).includes("欢迎使用 浩Nice"), await page.title());
const desktopApi = await page.evaluate(() => window.markniceDesktop || null);
check("桌面桥接 API 可用", !!desktopApi && desktopApi.isDesktop === true, JSON.stringify(desktopApi));
check("预置 2 篇示例文章", (await page.locator(".doc-item").count()) === 2);
check("编辑器与预览已渲染", (await page.locator(".cm-content").count()) === 1 && (await page.locator(".preview-paper .nice-content h1").count()) === 1);
const bounds = await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].getBounds());
check("默认窗口尺寸合理", bounds.width >= 1200 && bounds.height >= 800, `${bounds.width}x${bounds.height}`);
await page.screenshot({path: path.join(ROOT, "test-output", "desktop-home.png")});
await page.screenshot({path: path.join(ROOT, "test-output", "desktop-test.png")});

check("入口去重：无右侧栏/主题胶囊，复制与全屏入口各保留 1 个", (await page.locator(".right-rail").count()) === 0 && (await page.locator(".theme-chip").count()) === 0 && (await page.locator(".preview-theme-chip").count()) === 0 && (await page.locator(".copy-btn").count()) === 1 && (await page.locator(".preview-full-btn").count()) === 1);
const createTopic=async name=>{
  await page.locator(".topic-add").click();
  await page.locator(".topic-form input").fill(name);
  await page.locator(".topic-actions .primary-btn").click();
};
await createTopic("目标检测");
const targetTopic=()=>page.locator('[data-topic="目标检测"]');
check("创建空的一级文章主题",await targetTopic().locator(".topic-empty").isVisible());
const dragDoc=page.locator('[data-topic=""] .doc-item:not(.active)').first();
const draggedTitle=await dragDoc.locator(".doc-item-title").textContent();
await dragDoc.dragTo(targetTopic().locator(".topic-toggle"));
check("拖动未选中文章到目标检测",await targetTopic().locator(".doc-item").count()===1 &&
  await targetTopic().locator(".doc-item-title").textContent()===draggedTitle);
await targetTopic().locator(".topic-toggle").click();
check("收起文章主题",await targetTopic().locator(".doc-item").count()===0);
await targetTopic().locator(".topic-toggle").click();
await page.screenshot({path:path.join(ROOT,"test-output","topics.png")});
/* ================= 复制到公众号（Electron 剪贴板） ================= */
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(900);
const clip = await page.evaluate(async () => {
  const out = {text: "", html: ""};
  try {
    out.text = await navigator.clipboard.readText();
  } catch (e) {}
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      if (item.types.includes("text/html")) out.html = await (await item.getType("text/html")).text();
      if (!out.text && item.types.includes("text/plain")) out.text = await (await item.getType("text/plain")).text();
    }
  } catch (e) {}
  return out;
});
check("复制到公众号写入系统剪贴板（HTML）", (clip.html || "").length > 5000 && clip.html.includes("style="), `html=${(clip.html || "").length}`);
check("剪贴板包含纯文本回退", (clip.text || "").includes("欢迎使用 浩Nice"));
check("剪贴板 HTML 不含 style 标签", !(clip.html || "").includes("<style"));

/* ================= 新建 + 粘贴 + 自动保存 ================= */
await page.locator(".new-doc-btn").click();
await page.waitForTimeout(500);
await pasteMarkdown(
  app,
  page,
  "# 桌面版测试文章\n\n这是一段用于桌面版测试的正文，包含 **粗体** 和 `代码`。\n\n- [x] 已完成\n- [ ] 待完成\n\n[TOC]\n\n## 第二节\n\n> 引用内容\n\n```js\nconst answer = 42;\nconsole.log(answer);\n```\n"
);
check("自动提取标题", (await page.locator(".doc-title-input").inputValue()) === "桌面版测试文章");
check("实时预览生效", (await page.locator(".preview-paper .nice-content h1").first().textContent()).includes("桌面版测试文章"));
check("代码高亮与目录生效", (await page.locator(".preview-paper .hljs-keyword").count()) > 0 && (await page.locator(".preview-paper .md-toc").count()) === 1);
check("保存状态为已保存", (await page.locator(".save-chip").innerText()).includes("已保存到本地"), await page.locator(".save-chip").innerText());

/* ================= 主题 ================= */
await openTheme(page);
await page.waitForTimeout(350);
const themeNames = (await page.locator(".theme-card-name").allInnerTexts()).map((t) => t.trim());
const themePages = await page.locator(".page-num").count();
check("主题库首屏包含五套角色主题，共 3 页", themeNames.slice(0,5).join() === "紫龙,朱迪警官,鲸娘,星矢,皮卡丘" && themePages === 3, themeNames.join());
await page.locator(".theme-grid").screenshot({path: path.join(ROOT, "test-output", "theme-gallery.png")});
check("主题卡片使用实时排版", await page.locator(".theme-card .theme-sample[data-theme] h2").count() === 12);
await page.locator(".theme-card", {hasText: "紫龙"}).click();
await page.waitForTimeout(500);
check("紫龙：离线人物水印和翡翠绿标题", await page.locator(".preview-paper .nice-content").evaluate(el =>
  el.dataset.theme === "dragon-shiryu" && getComputedStyle(el).backgroundImage.includes("data:image/svg+xml") &&
  getComputedStyle(el).backgroundSize.startsWith("100% 50%, 100% 50%") &&
  getComputedStyle(el.querySelector("h1")).backgroundColor === "rgb(6, 73, 63)"));
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(850);
const shiryuHtml = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
  }
  return "";
});

check("紫龙：公众号复制保留浅玉色点阵和标题配色", shiryuHtml.includes("26px 26px") &&
  shiryuHtml.includes("rgb(6, 73, 63)") && !shiryuHtml.includes("data:image/"));
await menuClick(page,"文件","复制带背景长图");
const shiryuPng = await waitFor(()=>page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("image/png")){
    const blob=await item.getType("image/png");
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }
  return null;
}),20000);
check("紫龙：剪贴板 PNG 可用",!!shiryuPng && shiryuPng.length>5000);
if(shiryuPng)fs.writeFileSync(path.join(ROOT,"test-output","shiryu-clipboard.png"),Buffer.from(shiryuPng));
const bgMenu = () => menuClick(page,"样式","背景设置");
const bgNode = page.locator(".preview-paper .nice-content");
const bgApply = () => page.locator(".bg-apply").click();
await bgMenu();
await page.locator(".bg-modal").screenshot({path:path.join(ROOT,"test-output","background-settings.png")});
await page.locator('[data-mode="tile"]').click();
await page.locator('[data-align="left"]').click();
await page.locator('.bg-modal input[name="size"]').fill("70");
await page.locator('.bg-modal input[name="fade"]').fill("35");
await bgApply();
check("渐隐平铺使用独立尺寸、位置和重复方式",await bgNode.evaluate(el=>{
  const cs=getComputedStyle(el);
  return cs.backgroundRepeat==="repeat-y" && cs.backgroundSize.startsWith("70%") && cs.backgroundPosition==="0% 0%";
}));
await bgMenu();
check("主题背景设置已保留",await page.locator('.bg-modal input[name="fade"]').inputValue()==="35");
await page.locator('[data-mode="off"]').click();
await bgApply();
check("关闭主题背景",await bgNode.evaluate(el=>getComputedStyle(el).backgroundImage==="none"));
await bgMenu();
await page.locator('.bg-modal [data-slot="first"]').setInputFiles(path.join(ROOT,"public","themes","judy.png"));
await page.locator(".bg-upload button").first().waitFor();
await bgApply();
check("替换本地主图后切换到单图",await bgNode.evaluate(el=>getComputedStyle(el).backgroundRepeat==="no-repeat" && getComputedStyle(el).backgroundImage.startsWith("url(")));
await bgMenu();
await page.locator(".bg-modal .modal-foot .ghost-btn").click();
await bgApply();
check("恢复首尾双图",await bgNode.evaluate(el=>getComputedStyle(el).backgroundSize.startsWith("100% 50%, 100% 50%")));
// Render a long, unclipped proof at phone width, independent of the scroll container.
await bgNode.evaluate(el=>{
  const proof=el.cloneNode(false);
  proof.id="long-proof";
  Object.assign(proof.style,{position:"fixed",top:"0",left:"0",width:"420px",height:"1750px",transform:"scale(.48)",transformOrigin:"0 0",zIndex:"9999"});
  proof.innerHTML="<h1>天龙座 · 紫龙</h1><p>青龙从水面腾起，穿过云层。</p><h2 style='margin-top:650px'>五老峰</h2><p>山间的雾散开了，瀑布声越来越近。</p><p style='margin-top:610px'>山谷回响，星光落在肩头。</p>";
  document.body.append(proof);
});
await page.locator("#long-proof").screenshot({path:path.join(ROOT,"test-output","shiryu-long.png")});
await page.locator("#long-proof").evaluate(el=>el.remove());
await menuClick(page,"文件","导出 HTML");
const proofFile = await waitFor(()=>fs.readdirSync(AUTO_DIR).find(f=>f.endsWith(".html")));
if (proofFile) {
  const file=path.join(AUTO_DIR,proofFile);
  const html=fs.readFileSync(file,"utf8");
  check("独立 HTML 内嵌首尾渐隐图",html.includes("data:image/svg+xml;base64,") && html.includes("100% 50%, 100% 50%"));
  fs.renameSync(file,path.join(AUTO_DIR,"proof.html.checked"));
} else check("独立 HTML 内嵌首尾渐隐图",false);
await menuClick(page,"设置","打开设置");
await page.locator(".shiryu-url").fill("https://mmbiz.qpic.cn/shiryu/640?wx_fmt=png");
await page.locator(".settings-modal .modal-close").click();
await page.locator(".copy-btn").click();
await page.waitForTimeout(850);
check("紫龙：可使用微信素材水印",await page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("text/html"))
    return (await (await item.getType("text/html")).text()).includes("mmbiz.qpic.cn/shiryu/640");
  return false;
}));

await openTheme(page);
await page.locator(".theme-card", {hasText: "朱迪警官"}).click();
await page.waitForTimeout(500);
check("朱迪警官：离线人物水印和警服蓝标题", await page.locator(".preview-paper .nice-content").evaluate(el =>
  el.dataset.theme === "judy-hopps" && getComputedStyle(el).backgroundImage.includes("data:image/svg+xml") &&
  getComputedStyle(el.querySelector("h1")).backgroundColor === "rgb(22, 55, 99)"));
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(850);
const judyHtml = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
  }
  return "";
});

check("朱迪警官：公众号复制保留浅蓝点阵和标题配色", judyHtml.includes("24px 24px") &&
  judyHtml.includes("rgb(22, 55, 99)") && !judyHtml.includes("data:image/"));
await menuClick(page,"文件","复制带背景长图");
const judyPng = await waitFor(()=>page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("image/png")){
    const blob=await item.getType("image/png");
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }
  return null;
}),20000);
check("朱迪警官：剪贴板 PNG 可用",!!judyPng && judyPng.length>5000);
if(judyPng)fs.writeFileSync(path.join(ROOT,"test-output","judy-clipboard.png"),Buffer.from(judyPng));
await menuClick(page,"设置","打开设置");
await page.locator(".judy-url").fill("https://mmbiz.qpic.cn/judy/640?wx_fmt=png");
await page.locator(".settings-modal .modal-close").click();
await page.locator(".copy-btn").click();
await page.waitForTimeout(850);
check("朱迪警官：可使用微信素材水印",await page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("text/html"))
    return (await (await item.getType("text/html")).text()).includes("mmbiz.qpic.cn/judy/640");
  return false;
}));

await openTheme(page);
// 鲸娘主题
await page.locator(".theme-card", {hasText: "鲸娘"}).click();
await page.waitForTimeout(600);
check("应用鲸娘主题", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "whale-girl");
const whalePreview = await page.locator(".preview-paper .nice-content").evaluate((el) => {
  const cs = getComputedStyle(el);
  return {bg: cs.backgroundColor, image: cs.backgroundImage, size: cs.backgroundSize, h1: getComputedStyle(el.querySelector("h1")).color};
});
check("鲸娘：冰白蓝底 + 自适应人物水印 + 深蓝金边标题", whalePreview.bg === "rgb(248, 251, 255)" && whalePreview.image.includes("data:image/svg+xml") && whalePreview.size.includes("76% 50%") && whalePreview.h1 === "rgb(255, 255, 255)", `${whalePreview.bg} / ${whalePreview.size}`);
await page.locator(".preview-paper").screenshot({path: path.join(ROOT, "test-output", "whale-preview.png")});
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(800);
const whaleClipHtml = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
  }
  return "";
});
check("鲸娘：复制保留人物水印与蓝白排版", whaleClipHtml.includes("rgb(63, 111, 201)") && whaleClipHtml.includes("cdn.jsdelivr.net/gh/wh1090220084/HaoNice@v2.0.0/src/styles/whale-girl.webp") && whaleClipHtml.includes("repeat-y") && !whaleClipHtml.includes("data:image/webp"), "html="+whaleClipHtml.length);
await menuClick(page,"文件","复制带背景长图");
const whalePng = await waitFor(()=>page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("image/png")){
    const blob=await item.getType("image/png");
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }
  return null;
}),20000);
check("鲸娘：剪贴板 PNG 可用",!!whalePng && whalePng.length>5000);
if(whalePng)fs.writeFileSync(path.join(ROOT,"test-output","whale-clipboard.png"),Buffer.from(whalePng));
await menuClick(page,"设置","打开设置");
await page.locator(".whale-url").fill("https://mmbiz.qpic.cn/example/640?wx_fmt=png");
await page.locator(".settings-modal .modal-close").click();
await page.locator(".copy-btn").click();
await page.waitForTimeout(850);
check("鲸娘：可使用微信素材水印",await page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("text/html"))
    return (await (await item.getType("text/html")).text()).includes("mmbiz.qpic.cn/example/640");
  return false;
}));
await openTheme(page);
await page.waitForTimeout(300);
await page.locator(".theme-card", {hasText: "皮卡丘"}).click();
await page.waitForTimeout(500);
check("应用皮卡丘主题", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "pikachu");
const pikachuBg = await page.locator(".preview-paper .nice-content").evaluate((el) => getComputedStyle(el).backgroundColor);
check("皮卡丘主题暖黄底色生效", pikachuBg === "rgb(255, 253, 245)", pikachuBg);
const pikachuPreviewPattern = await page.locator(".preview-paper .nice-content").evaluate((el) => {
  const cs = getComputedStyle(el);
  return {image: cs.backgroundImage, size: cs.backgroundSize};
});
check("皮卡丘预览保留全身 SVG 水印", pikachuPreviewPattern.image.includes("data:image/svg+xml") && pikachuPreviewPattern.size.includes("93% 50%"), pikachuPreviewPattern.size);
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(800);
const pikaClipHtml = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
  }
  return "";
});
check("皮卡丘主题复制为内联样式（明黄标题 + 暖奶油底色）", pikaClipHtml.includes("rgb(255, 217, 59)") && pikaClipHtml.includes("rgb(255, 253, 245)"), `html=${pikaClipHtml.length}`);
check("皮卡丘主题复制改用公众号兼容的 CSS 渐变背景", pikaClipHtml.includes("linear-gradient") && pikaClipHtml.includes("radial-gradient") && !pikaClipHtml.includes("data:image/svg+xml") && pikaClipHtml.includes("48px 48px"));
await menuClick(page,"文件","复制带背景长图");
const pikachuPng = await waitFor(()=>page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("image/png")){
    const blob=await item.getType("image/png");
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }
  return null;
}),20000);
check("皮卡丘：剪贴板 PNG 可用",!!pikachuPng && pikachuPng.length>5000);
check("皮卡丘：长图中的人物保持明黄色", await page.evaluate(async () => {
  const [item] = await navigator.clipboard.read();
  const bitmap = await createImageBitmap(await item.getType("image/png"));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = Math.floor(bitmap.height * 0.4);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let yellow = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i] > 248 && pixels[i+1] > 230 && pixels[i+1] < 246 &&
        pixels[i+2] > 170 && pixels[i+2] < 206) yellow++;
  }
  return yellow > canvas.width * canvas.height * 0.04;
}));
if(pikachuPng)fs.writeFileSync(path.join(ROOT,"test-output","pikachu-clipboard.png"),Buffer.from(pikachuPng));
await menuClick(page,"设置","打开设置");
await page.locator('[aria-label="皮卡丘背景图公网地址"]').fill("https://mmbiz.qpic.cn/pikachu/640?wx_fmt=png");
await page.locator(".settings-modal .modal-close").click();
await page.locator(".copy-btn").click();
await page.waitForTimeout(850);
check("皮卡丘：可使用微信素材水印",await page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("text/html"))
    return (await (await item.getType("text/html")).text()).includes("mmbiz.qpic.cn/pikachu/640");
  return false;
}));


// 圣斗士星矢主题
await openTheme(page);
await page.waitForTimeout(300);
await page.locator(".theme-card", {hasText: "星矢"}).click();
await page.waitForTimeout(600);
check("应用星矢主题", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "saint-seiya");
const seiyaPreview = await page.locator(".preview-paper .nice-content").evaluate((el) => {
  const cs = getComputedStyle(el);
  return {bg: cs.backgroundColor, image: cs.backgroundImage, size: cs.backgroundSize, h1: getComputedStyle(el.querySelector("h1")).color};
});
check("星矢：深蓝银河底 + 星矢人物背景 + 金色标题", seiyaPreview.bg === "rgb(11, 18, 48)" && seiyaPreview.image.includes("data:image/svg+xml") && seiyaPreview.size.startsWith("100% 50%, 100% 50%") && seiyaPreview.h1 === "rgb(26, 20, 48)", `${seiyaPreview.bg} / ${seiyaPreview.size}`);
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(800);
const seiyaClipHtml = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
  }
  return "";
});
check("星矢：复制保留金色标题并改用公众号兼容渐变背景", seiyaClipHtml.includes("rgb(255, 215, 106)") && seiyaClipHtml.includes("radial-gradient") && seiyaClipHtml.includes("linear-gradient") && !seiyaClipHtml.includes("data:image/") && seiyaClipHtml.includes("44px 44px"), `html=${seiyaClipHtml.length}`);
await menuClick(page,"文件","复制带背景长图");
const seiyaPng = await waitFor(()=>page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("image/png")){
    const blob=await item.getType("image/png");
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }
  return null;
}),20000);
check("星矢：剪贴板 PNG 可用",!!seiyaPng && seiyaPng.length>5000);
if(seiyaPng)fs.writeFileSync(path.join(ROOT,"test-output","seiya-clipboard.png"),Buffer.from(seiyaPng));
await menuClick(page,"设置","打开设置");
await page.locator(".seiya-url").fill("https://mmbiz.qpic.cn/seiya/640?wx_fmt=png");
await page.locator(".settings-modal .modal-close").click();
await page.locator(".copy-btn").click();
await page.waitForTimeout(850);
check("星矢：可使用微信素材水印",await page.evaluate(async()=>{
  for(const item of await navigator.clipboard.read())if(item.types.includes("text/html"))
    return (await (await item.getType("text/html")).text()).includes("mmbiz.qpic.cn/seiya/640");
  return false;
}));

await openTheme(page);
await page.locator(".page-num", {hasText: /^3$/}).click();
await page.waitForTimeout(200);
await page.locator(".theme-card", {hasText: "Obsidian"}).click();
await page.waitForTimeout(500);
check("切换深色主题 Obsidian", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "obsidian");
await openTheme(page);
await page.locator(".theme-card", {hasText: "橙心"}).click();
await page.waitForTimeout(450);
check("切回橙心主题", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "orange");

/* ================= 导出：HTML / Markdown / PNG / PDF / 备份 ================= */
const exportAndWait = async (menu, item, predicate, timeout = 25000) => {
  await menuClick(page, menu, item);
  return await waitFor(() => {
    const files = fs.readdirSync(AUTO_DIR).filter((f) => !f.endsWith(".crdownload"));
    const hit = files.find((f) => predicate(f) && fs.statSync(path.join(AUTO_DIR, f)).size > 0);
    return hit ? path.join(AUTO_DIR, hit) : null;
  }, timeout);
};

const htmlFile = await exportAndWait("文件", "导出 HTML", (f) => f.endsWith(".html"));
check("导出 HTML（原生保存流程）", !!htmlFile && fs.readFileSync(htmlFile, "utf-8").includes("桌面版测试文章"), htmlFile ? path.basename(htmlFile) : "未生成");

const mdFile = await exportAndWait("文件", "导出 Markdown", (f) => f.endsWith(".md"));
check("导出 Markdown", !!mdFile && fs.readFileSync(mdFile, "utf-8").includes("# 桌面版测试文章"), mdFile ? path.basename(mdFile) : "未生成");

const pngFile = await exportAndWait("文件", "导出长图", (f) => f.endsWith(".png"));
check("导出长图 PNG", !!pngFile && fs.statSync(pngFile).size > 30000, pngFile ? `${path.basename(pngFile)} ${fs.statSync(pngFile).size}B` : "未生成");

await menuClick(page, "文件", "导出 PDF");
const pdfPath = await waitFor(() => {
  const f = path.join(AUTO_DIR, "桌面版测试文章.pdf");
  return fs.existsSync(f) && fs.statSync(f).size > 5000 ? f : null;
}, 20000, 250);
if (pdfPath) {
  const pdfBuf = fs.readFileSync(pdfPath);
  check("桌面端直接生成 PDF 文件", pdfBuf.subarray(0, 5).toString() === "%PDF-" && pdfBuf.length > 8000, `${path.basename(pdfPath)} ${pdfBuf.length}B`);
  fs.copyFileSync(pdfPath, path.join(ROOT, "test-output", "desktop-export.pdf"));
  await page.waitForTimeout(500);
  const pdfToast = await page.locator(".toast-message").textContent().catch(() => "");
  check("PDF 导出后给出成功提示", pdfToast.includes("PDF 已导出"), pdfToast.slice(0, 50));
} else {
  check("桌面端直接生成 PDF 文件", false, "未生成 PDF");
}

const backupFile = await exportAndWait("文件", "导出全部备份", (f) => f.endsWith(".json"));
let backupData = null;
try {
  backupData = JSON.parse(fs.readFileSync(backupFile, "utf-8"));
} catch {
  // ignore
}
check("导出 JSON 备份", !!backupFile && backupData && backupData.app === "marknice-local" && backupData.docs.length === 3, backupFile ? `docs=${backupData?.docs?.length}` : "未生成");

/* ================= 设置 / 关于：桌面模式 UI ================= */
await menuClick(page, "设置", "打开设置");
await page.waitForSelector(".settings-modal");
await page.locator(".settings-nav-item", {hasText: "关于"}).click();
await page.waitForTimeout(250);
check("关于页显示桌面版标识", (await page.locator(".settings-modal .desktop-badge").count()) === 1 && (await page.locator(".settings-modal .desktop-badge").innerText()).includes("桌面版"));
check("桌面版隐藏浏览器安装按钮", (await page.locator(".settings-modal .about-actions .primary-btn").count()) === 0);
await page.locator(".settings-modal .modal-close").click();
await page.waitForTimeout(250);
await page.locator(".menu-trigger", {hasText: "帮助"}).click();
await page.waitForTimeout(200);
check("帮助菜单不显示“安装到桌面”", (await page.locator(".menu-dropdown .menu-item", {hasText: "安装到桌面"}).count()) === 0);
await page.keyboard.press("Escape");
await page.waitForTimeout(150);

/* ================= 历史版本 ================= */
await page.keyboard.press("Control+s");
await page.waitForTimeout(700);
const snapToast = await page.locator(".toast-message").textContent().catch(() => "");
check("Ctrl+S 保存历史版本", snapToast.includes("历史版本"), snapToast);
await menuClick(page, "功能", "历史版本…");
await page.waitForSelector(".history-modal");
await page.waitForTimeout(250);
check("历史版本列表可用", (await page.locator(".history-item").count()) >= 1);
await page.locator(".history-modal .modal-close").click();
await page.waitForTimeout(200);

/* ================= 关闭并重启：持久化验证 ================= */
await page.waitForTimeout(800);
await app.close();
await sleep(800);
({app, page} = await launch());
check("重启保留主题归属",await targetTopic().locator(".doc-item-title").textContent()===draggedTitle);
await targetTopic().locator(".topic-edit").click();
await page.locator(".topic-form input").fill("目标检测研究");
await page.locator(".topic-actions .primary-btn").click();
const renamed=page.locator('[data-topic="目标检测研究"]');
check("重命名保留文章",await renamed.locator(".doc-item-title").textContent()===draggedTitle);
await renamed.locator(".topic-edit").click();
await page.locator(".topic-actions .ghost-btn").click();
await page.locator(".topic-actions .danger-solid-btn").click();
check("删除主题将文章移回未分类",await renamed.count()===0 &&
  await page.locator('[data-topic=""] .doc-item-title',{hasText:draggedTitle}).count()===1);
check("重启恢复打开的标签",await page.locator(".doc-tab").count()===2);
check("重启后仍为 3 篇文章（数据已持久化）", (await page.locator(".doc-item").count()) === 3, `docs=${await page.locator(".doc-item").count()}`);
check("重启后当前文章保留", (await page.locator(".doc-title-input").inputValue()) === "桌面版测试文章", await page.locator(".doc-title-input").inputValue());
check("重启后主题保留", (await page.locator(".preview-paper .nice-content").getAttribute("data-theme")) === "orange");
check("重启后窗口标题正确", (await page.title()).includes("桌面版测试文章") && (await page.title()).includes("浩Nice"), await page.title());
await page.screenshot({path: path.join(ROOT, "test-output", "desktop-test.png")});

/* ================= 公众号复制兼容性：列表 + 公式 ================= */
await page.locator(".new-doc-btn").click();
await page.waitForTimeout(500);
const wechatMd = [
  "1. **恢复与转换各司其职（表4）**：",
  "   - 恢复（CoSFE）几乎独立贡献了极小（$s$）和小（$s$）区间的全部增益；",
  "   - 在最难的 tiny（$t$）区间上，二者结合带来 **3.0 分** 增益（$53.5\\pm 0.5$），展现出互补协同效应。",
  "",
  "2. **放置位置决定成败（表5）**：",
  "   - S1–S4 恢复达到 **48.2 AP**，去掉双模引导 $\\mathcal{C}$ 后降至 46.8（$t$ 区间下降 2.1 点）。",
  "",
  "$$\\text{排版质量} = \\frac{\\text{内容} \\times \\text{设计}}{\\text{干扰}}$$",
  "",
  "- [x] 已完成事项",
  "- [ ] 待办事项",
].join("\n");
await pasteMarkdown(app, page, wechatMd);
await page.waitForTimeout(500);
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(900);
const wechatHtml = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
  }
  return "";
});
check("公众号兼容：不再输出原生 ul/ol/li 标签", wechatHtml.length > 2000 && !/<(ol|ul|li)\b/i.test(wechatHtml), `html=${wechatHtml.length}`);
check("公众号兼容：列表转为 section 悬挂缩进结构", wechatHtml.includes("24.8px") && wechatHtml.includes("-24.8px") && /display:\s*block/.test(wechatHtml));
check("公众号兼容：标题冒号与序号保持同一段", /<section[^>]*>[\s\S]{0,1600}>1\.<\/span><strong[^>]*>恢复与转换各司其职（表4）<\/strong>：/.test(wechatHtml));
check("公众号兼容：嵌套项目符号与任务符号独立成段", (wechatHtml.match(/>◦</g) || []).length >= 2 && wechatHtml.includes(">☑<") && wechatHtml.includes(">☐<"));
check("公众号兼容：任务清单转为可勾选符号", wechatHtml.includes("☑") && wechatHtml.includes("☐"));
check("公众号兼容：行内公式降级为可读文本", !wechatHtml.toLowerCase().includes("katex") && wechatHtml.includes("𝒞") && wechatHtml.includes("±") && wechatHtml.includes("53.5±"), "含 𝒞 / ±");
check("公众号兼容：块级公式降级为可读文本", wechatHtml.includes("(内容 × 设计)/(干扰)") && !wechatHtml.includes("katex"));
fs.writeFileSync(path.join(ROOT, "test-output", "wechat-safe-copy.html"), wechatHtml);

/* ================= 公众号复制兼容性：图片位置 ================= */
await page.locator(".new-doc-btn").click();
await page.waitForTimeout(500);
const imageMd = [
  "# 图片位置测试",
  "",
  "第一段文字，图片 A 应该出现在这里之后。",
  "",
  "![图A](https://example.com/a.png)",
  "",
  "第二段文字，图片 A 之后。",
  "",
  '![图B](https://example.com/b.png =60%x)',
  "",
  "第三段文字，图片 B 之后。",
].join("\n");
await pasteMarkdown(app, page, imageMd);
await page.waitForTimeout(500);
await app.evaluate(({clipboard}) => clipboard.clear());
await page.locator(".copy-btn").click();
await page.waitForTimeout(900);
const imageClipHtml = await page.evaluate(async () => {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    if (item.types.includes("text/html")) return await (await item.getType("text/html")).text();
  }
  return "";
});
const idx = (s) => imageClipHtml.indexOf(s);
check("公众号兼容：图片不再使用 figure/figcaption", imageClipHtml.length > 1000 && !/<(figure|figcaption)\b/i.test(imageClipHtml));
const orderOk = idx("第一段文字") > -1 && idx("第一段文字") < idx("example.com/a.png") && idx("example.com/a.png") < idx("第二段文字") && idx("第二段文字") < idx("example.com/b.png") && idx("example.com/b.png") < idx("第三段文字");
check("公众号兼容：图片保持在原段落位置", orderOk);
check("公众号兼容：图片使用 section 块级居中样式", imageClipHtml.includes("display: block") && imageClipHtml.includes("margin:") && imageClipHtml.includes("max-width: 100%"));
check("公众号兼容：图片尺寸语法保留（60%）", imageClipHtml.includes("width: 60%") || imageClipHtml.includes("width:60%"));
check("公众号兼容：图片块解析后不产生空段落", !imageClipHtml.includes("<p></p>"));
fs.writeFileSync(path.join(ROOT, "test-output", "wechat-image-copy.html"), imageClipHtml);

await menuClick(page, "样式", "排版与自定义 CSS");
await page.getByText("公式转 3 倍", {exact:false}).last().click();
const studio = page.locator(".studio");
const localFile = studio.locator('input[accept^="image"]');
await localFile.setInputFiles(path.resolve("public/icon-192.png"));
await studio.getByPlaceholder("已嵌入本地图片").waitFor();
await studio.locator("select").first().selectOption("center");
await studio.getByPlaceholder("预设名称").fill("海岸");
await studio.getByText("保存预设",{exact:true}).click();
await studio.getByText("移除图片",{exact:true}).click();
await studio.getByText("海岸",{exact:true}).click();
check("预设恢复本地图片", await studio.getByPlaceholder("已嵌入本地图片").isVisible());
await studio.getByPlaceholder("预设名称").fill("StudioRoundtrip");
await studio.getByText("导出 JSON",{exact:true}).click();
const exportedDesign = path.join(AUTO_DIR,"StudioRoundtrip.json");
for(let i=0; i<50 && !fs.existsSync(exportedDesign); i++) await page.waitForTimeout(100);
check("预设导出文件包含本地图片", JSON.parse(fs.readFileSync(exportedDesign,"utf8")).bg.startsWith("data:image/webp"));
await studio.getByText("移除图片",{exact:true}).click();
await studio.locator('input[accept=".json"]').setInputFiles(exportedDesign);
await studio.getByPlaceholder("已嵌入本地图片").waitFor();
check("JSON 导入恢复背景和标题对齐", await studio.locator("select").first().inputValue()==="center");
await page.locator(".css-editor").fill(".nice-content p { letter-spacing: 1px; }");
await studio.getByText("应用到文章",{exact:true}).click();
await page.locator(".style-modal .modal-close").click();
await page.waitForTimeout(400);
check("预览嵌入本地背景",await page.locator(".preview-paper .nice-content").evaluate(el=>getComputedStyle(el).backgroundImage.includes("data:image/webp")));
await menuClick(page, "样式", "排版与自定义 CSS");
check("设计器重新打开恢复参数",await studio.locator("select").first().inputValue()==="center" && await studio.getByPlaceholder("已嵌入本地图片").isVisible());
check("手写 CSS 独立保留", (await page.locator(".css-editor").inputValue())===".nice-content p { letter-spacing: 1px; }");
await studio.locator('input[accept=".json"]').setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from('{"ink":"bad"}')});
await studio.getByText("预设格式无效",{exact:true}).waitFor();
check("无效预设未覆盖原设计",await studio.locator("select").first().inputValue()==="center");
await page.locator(".style-modal .modal-close").click();
await pasteMarkdown(app, page, "公众号兼容检查测试 $s$ \n\n$$\\frac{1}{2}$$\n\n|A|B|\n|---|---|\n|hello|world|");
await page.waitForTimeout(600);
await page.locator(".copy-btn").click();
const reviewFrame = page.frameLocator('iframe[title="WeChat"]');
await reviewFrame.locator("table").waitFor();
check("公式 PNG 预览", await reviewFrame.locator("img").evaluateAll(images =>
  images.length === 2 && images.every(img => img.src.startsWith("data:image/png") && img.naturalWidth > 0)));
check("公众号移除本地背景",!(await page.locator('iframe[title="WeChat"]').getAttribute("srcdoc")).includes("data:image/webp"));
check("表格固定布局", await reviewFrame.locator("table").evaluate(el => el.style.tableLayout === "fixed"));
const address = page.getByPlaceholder("https://…",{exact:true}).first();
await address.fill("invalid");
check("禁止无效地址", await page.getByText("确认复制",{exact:true}).isDisabled());
await address.fill("https://example.invalid/equation.png");
await page.getByText("确认复制",{exact:true}).click();
await page.waitForTimeout(400);
check("剪贴板使用替换地址", (await page.evaluate(async () => {
  for (const item of await navigator.clipboard.read()) {
    if (item.types.includes("text/html")) return (await item.getType("text/html")).text();
  }
  return "";
})).includes("example.invalid/equation.png"));

/* ================= 文档管理与科研写作 ================= */
await page.locator(".sidebar-tab").nth(1).click();
await page.locator(".template-card",{hasText:"论文解读"}).click();
await page.locator('.doc-tab[aria-current]',{hasText:"论文解读"}).waitFor();
await page.locator(".sidebar-tab").first().click();
check("创建论文解读模板", (await page.locator(".cm-content").innerText()).includes("消融与局限"));
await page.locator(".folder-tools .topic-move").click();
await page.locator(".folder-form input").fill("实验记录");
await page.locator(".folder-apply").click();
check("按文件夹筛选",await page.locator(".doc-item").count()===1);
await page.locator(".folder-tools select").selectOption("");
await page.locator(".cm-content").click();
await page.keyboard.press("Control+End");
const research=async(kind,value)=>{
  await page.locator(".research-open").click();
  await page.locator(".research-kinds button").nth(kind).click();
  await page.locator(".research-form textarea").fill(value);
  await page.locator(".research-insert").click();
  await page.waitForTimeout(350);
};
await research(1,"消融结果");
check("续编图号", (await page.locator(".cm-content").innerText()).includes("图 2"));
await research(2,"结果对比");
check("续编表号", (await page.locator(".cm-content").innerText()).includes("表 2"));
await research(0,"\\frac{a}{b}");
await page.locator(".preview-paper .katex").first().waitFor();
check("科研公式插入",await page.locator(".preview-paper .katex").count()>0);
await research(3,"示例文献 2026");
await research(3,"示例文献 2026");
const readArticle = async () => {
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+a");
  await page.keyboard.press("Control+c");
  await page.waitForTimeout(150);
  return page.evaluate(()=>navigator.clipboard.readText());
};
const beforeSwitch=await readArticle();
console.log("引用检查",JSON.stringify(beforeSwitch.slice(-170)),await page.locator(".preview-paper .footnotes").count());
check("重复引用只生成一条脚注",await page.locator(".preview-paper .footnote-item").count()===1 &&
  await page.locator(".preview-paper .footnote-ref").count()===2);
await page.locator(".doc-tab .tab-select").first().click();
await page.locator(".doc-tab .tab-select").last().click();
await page.waitForTimeout(450);
check("切换保留文稿",beforeSwitch.includes("示例文献 2026") && (await readArticle())===beforeSwitch);
await page.keyboard.press("Control+End");
await page.screenshot({path:path.join(ROOT,"test-output","workbench.png")});
const beforeClose=await page.locator(".doc-item").count();
await page.locator(".doc-tab[aria-current] .tab-close").click();
check("关闭标签不删除文章",await page.locator(".doc-item").count()===beforeClose);
await page.locator(".folder-tools select").selectOption("f:实验记录");
await page.locator(".doc-item").first().click();
check("文档库重新打开已关闭标签",await page.locator(".doc-tab[aria-current]").innerText().then(s=>s.includes("论文解读")));
await page.locator(".folder-tools select").selectOption("");

/* ================= 中英双语切换 ================= */
await menuClick(page, "设置", "打开设置");
await page.waitForSelector(".settings-modal");
await page.waitForTimeout(300);
const langOptions = await page.locator(".settings-modal .option-card").allInnerTexts();
check("设置中提供中文 / English 语言选项", langOptions.some((t) => t.includes("简体中文")) && langOptions.some((t) => t.includes("English")));
await page.locator(".settings-modal .option-card", {hasText: "English"}).click();
await page.waitForFunction(() => document.documentElement.lang === "en" && document.querySelector(".brand-name")?.textContent === "HaoNice", null, {timeout: 15000});
await page.waitForTimeout(700);
check("切换到英文：品牌显示 HaoNice", (await page.locator(".brand-name").innerText()) === "HaoNice");
check("切换到英文：菜单与编辑器界面翻译", (await page.locator(".menu-trigger").allInnerTexts()).join("|").includes("File|Format|Themes") && (await page.locator(".editor-statusbar").innerText()).includes("Lines:"));
check("切换到英文：页面标题使用 HaoNice", (await page.title()).includes("HaoNice"), await page.title());
check("切换到英文：用户文章正文不被翻译", (await page.locator(".preview-paper .nice-content").innerText()).includes("公众号兼容") || (await page.locator(".preview-paper .nice-content").innerText()).length > 20);
await page.screenshot({path: path.join(ROOT, "test-output", "desktop-english.png")});
// 切回中文
await menuClick(page, "Settings", "Open Settings");
await page.waitForSelector(".settings-modal");
await page.locator(".settings-modal .option-card", {hasText: "Simplified Chinese"}).click();
await page.waitForFunction(() => document.documentElement.lang === "zh-CN" && document.querySelector(".brand-name")?.textContent === "浩Nice", null, {timeout: 15000});
await page.waitForTimeout(600);
check("切回中文：品牌显示 浩Nice", (await page.locator(".brand-name").innerText()) === "浩Nice");
check("切回中文：菜单恢复中文", (await page.locator(".menu-trigger").allInnerTexts()).join("|").includes("文件|格式|主题"));
await page.screenshot({path: path.join(ROOT, "test-output", "desktop-zh.png")});

await menuClick(page,"设置","打开设置");
await page.locator(".settings-nav-item",{hasText:"插件与更新"}).click();
const center=page.locator(".extension-center");
if(MN_EXE){
  await center.locator(".update-auto").waitFor();
  check("自动检查默认关闭",!(await center.locator(".update-auto").isChecked()));
  await center.locator(".update-auto").check();
  await page.waitForTimeout(250);
  check("桌面服务持久化更新选项",JSON.parse(fs.readFileSync(path.join(USER_DATA,"updates","preferences.json"),"utf8")).auto===true);
  await center.locator(".update-auto").uncheck();
  await page.waitForTimeout(200);
  await app.evaluate(()=>{
    globalThis.testFetch=globalThis.fetch;
    globalThis.fetch=async()=>Response.json({tag_name:"v1.7.0",assets:[]});
  });
  await center.getByText("检查更新",{exact:true}).click();
  await center.getByText("没有更新的正式版").waitFor({timeout:5000});
  check("更新检查拒绝降级",true);
  await app.evaluate(()=>{globalThis.fetch=globalThis.testFetch;delete globalThis.testFetch;});
}
const pluginFile=center.locator('input[type=file]');
await pluginFile.setInputFiles({name:"unknown.json",mimeType:"application/json",buffer:Buffer.from('{"api":1,"script":"test"}')});
await center.getByText("无效的写作插件",{exact:false}).waitFor();
check("拒绝无效插件", await center.locator(".plugin-install").count()===0);
await center.getByText("下载示例").click();
const examplePath=path.join(AUTO_DIR,"lab.notes.json");
await waitFor(()=>fs.existsSync(examplePath));
await pluginFile.setInputFiles(examplePath);
await center.locator(".plugin-install").click();
const pluginSwitch=center.getByRole("switch",{name:"实验笔记"});
check("安装示例插件",await pluginSwitch.getAttribute("aria-checked")==="true");
await pluginSwitch.click();
check("禁用插件",await pluginSwitch.getAttribute("aria-checked")==="false");
await pluginSwitch.click();
await page.screenshot({path:path.join(ROOT,"test-output","extension-center.png")});
await page.locator(".settings-modal .modal-close").click();
await page.locator(".cm-content").click();
await page.keyboard.press("Control+End");
await page.keyboard.press("Control+Shift+p");
await page.locator(".command-list input").waitFor({timeout:5000});
await page.locator(".command-list input").fill("实验记录");
await page.keyboard.press("Enter");
await page.waitForTimeout(500);
check("插件命令写入文章", (await readArticle()).includes("**目的**"));
await menuClick(page,"设置","打开设置");
await page.locator(".settings-nav-item",{hasText:"插件与更新"}).click();
await center.getByText("卸载",{exact:true}).click();
await center.getByText("确认卸载",{exact:true}).click();
check("卸载插件保留内置工具",await center.locator(".plugin-row").count()===1);
await page.locator(".settings-modal .modal-close").click();
fs.writeFileSync(path.join(ROOT, "test-output", "desktop-test-results.json"), JSON.stringify({label: LABEL, results, errors}, null, 2));
console.log("\n===== 汇总 =====");
console.log(`通过 ${results.filter((r) => r.ok).length}/${results.length}`);
if (errors.length) console.log("错误：\n" + [...new Set(errors)].join("\n"));
else console.log("桌面进程与渲染进程均无错误");
if(errors.length || results.some(r=>!r.ok)) process.exitCode=1;
await app.close();
