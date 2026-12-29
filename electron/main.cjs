/**
 * HaoNice 浩Nice · Electron 桌面主进程
 * - 使用自定义 app:// 协议加载内置前端，不启动任何 HTTP 服务、不打开浏览器
 * - 导出文件使用系统原生“另存为”对话框
 * - PDF 由 Chromium 直接生成，无需打印对话框
 */
const {app, BrowserWindow, protocol, shell, Menu, dialog, session} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const fsp = require("node:fs/promises");

const APP_NAME = "HaoNice";
app.setName(APP_NAME);
app.setAppUserModelId("com.haonice.desktop");

/**
 * 数据目录策略：
 * - 从旧品牌 MarkNice 升级的用户：继续沿用 %APPDATA%/MarkNice，保证已有文章与历史版本不丢失，
 *   也不会因为旧版本仍在运行而产生数据副本不一致；
 * - 全新安装的用户：使用默认的 %APPDATA%/HaoNice；
 * - 测试/开发：通过 MN_USER_DATA_DIR 指定独立目录。
 */
function resolveUserDataDir() {
  if (process.env.MN_USER_DATA_DIR) return path.resolve(process.env.MN_USER_DATA_DIR);
  try {
    const legacyDir = path.join(app.getPath("appData"), "MarkNice");
    if (fs.existsSync(path.join(legacyDir, "IndexedDB"))) return legacyDir;
  } catch {
    // ignore
  }
  return null;
}

const userDataDir = resolveUserDataDir();
if (userDataDir) {
  app.setPath("userData", userDataDir);
}

const DIST = path.join(__dirname, "..", "dist");
const ICON = path.join(__dirname, "..", "build", "icon.ico");
const DEV_URL = process.env.MN_DEV_URL || "";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json; charset=utf-8",
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: "app",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

/** @type {BrowserWindow | null} */
let mainWindow = null;
const services = require("./desktop-services.cjs").createDesktopServices(() => mainWindow);
/** 临时用于 PDF 导出的 HTML 内容（通过 app://local/__print.html 访问，保证相对图片路径可用） */
let printHtmlBuffer = null;

/* ---------------- 窗口状态 ---------------- */
const stateFile = () => path.join(app.getPath("userData"), "window-state.json");

function loadWindowState() {
  try {
    const raw = JSON.parse(fs.readFileSync(stateFile(), "utf-8"));
    const width = Number.isFinite(raw.width) ? Math.max(1000, Math.min(3840, raw.width)) : 1440;
    const height = Number.isFinite(raw.height) ? Math.max(660, Math.min(2400, raw.height)) : 920;
    return {width, height, maximized: !!raw.maximized};
  } catch {
    return {width: 1440, height: 920, maximized: false};
  }
}

function saveWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    const isMax = mainWindow.isMaximized();
    const bounds = isMax ? mainWindow.getNormalBounds() : mainWindow.getBounds();
    fs.mkdirSync(path.dirname(stateFile()), {recursive: true});
    fs.writeFileSync(
      stateFile(),
      JSON.stringify({width: bounds.width, height: bounds.height, maximized: isMax}),
      "utf-8"
    );
  } catch {
    // ignore state persistence errors
  }
}

/* ---------------- app:// 协议 ---------------- */
function registerAppProtocol() {
  protocol.handle("app", async (request) => {
    try {
      const url = new URL(request.url);
      if (url.hostname !== "local") {
        return new Response("Not Found", {status: 404});
      }
      let rel = decodeURIComponent(url.pathname);
      if (!rel || rel === "/") rel = "/index.html";

      if (rel === "/__print.html") {
        if (!printHtmlBuffer) return new Response("Not Found", {status: 404});
        return new Response(new Uint8Array(printHtmlBuffer), {
          status: 200,
          headers: {"content-type": "text/html; charset=utf-8", "cache-control": "no-store"},
        });
      }

      const cleanRel = rel.replace(/^\/+/, "");
      const filePath = path.normalize(path.join(DIST, cleanRel));
      if (filePath !== DIST && !filePath.startsWith(DIST + path.sep)) {
        return new Response("Forbidden", {status: 403});
      }

      let data;
      try {
        data = await fsp.readFile(filePath);
      } catch {
        // 无扩展名路径回退到 index.html；带扩展名的缺失资源返回 404
        if (!path.extname(cleanRel)) {
          data = await fsp.readFile(path.join(DIST, "index.html"));
          return new Response(new Uint8Array(data), {
            status: 200,
            headers: {"content-type": MIME[".html"], "cache-control": "no-cache"},
          });
        }
        return new Response("Not Found", {status: 404});
      }

      const ext = path.extname(filePath).toLowerCase();
      return new Response(new Uint8Array(data), {
        status: 200,
        headers: {
          "content-type": MIME[ext] || "application/octet-stream",
          "cache-control": "no-cache",
        },
      });
    } catch (err) {
      console.error("[HaoNice] app:// 资源读取失败", err);
      return new Response("Internal Error", {status: 500});
    }
  });
}

/* ---------------- 下载（原生另存为） ---------------- */
function filtersForFilename(filename) {
  const ext = path.extname(filename || "").toLowerCase();
  if (ext === ".md") return [{name: "Markdown 文档", extensions: ["md"]}];
  if (ext === ".html" || ext === ".htm") return [{name: "HTML 网页文档", extensions: ["html", "htm"]}];
  if (ext === ".png") return [{name: "PNG 图片", extensions: ["png"]}];
  if (ext === ".json") return [{name: "JSON 备份文件", extensions: ["json"]}];
  if (ext === ".pdf") return [{name: "PDF 文档", extensions: ["pdf"]}];
  return [{name: "所有文件", extensions: ["*"]}];
}

function setupDownloads() {
  session.defaultSession.on("will-download", (event, item) => {
    const filename = item.getFilename() || "HaoNice-export";
    const autoDir = process.env.MN_AUTO_SAVE_DIR;
    if (autoDir) {
      try {
        fs.mkdirSync(autoDir, {recursive: true});
        item.setSavePath(path.join(autoDir, filename));
        return;
      } catch {
        // fall through to dialog
      }
    }
    const defaultPath = path.join(app.getPath("downloads"), filename);
    const target = dialog.showSaveDialogSync(mainWindow, {
      title: "保存导出文件",
      defaultPath,
      filters: filtersForFilename(filename),
      properties: ["createDirectory", "showOverwriteConfirmation"],
    });
    if (!target) {
      event.preventDefault();
      return;
    }
    item.setSavePath(target);
  });
}

/* ---------------- PDF 导出 ---------------- */
async function waitForImages(webContents) {
  try {
    await webContents.executeJavaScript(
      `(async () => {
        const imgs = Array.from(document.images || []);
        await Promise.all(imgs.map((img) => img.complete ? Promise.resolve() : new Promise((resolve) => {
          img.addEventListener('load', resolve, {once: true});
          img.addEventListener('error', resolve, {once: true});
          setTimeout(resolve, 2500);
        })));
        if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
      })()`,
      true
    );
  } catch {
    // ignore waiting errors
  }
}

services.handle("marknice:export-pdf", async (_event, payload) => {
  const html = payload && typeof payload.html === "string" ? payload.html : "";
  const suggestedName = (payload && typeof payload.suggestedName === "string" && payload.suggestedName) || "HaoNice文章";
  if (!html.trim()) return {ok: false, error: "没有可导出的内容"};

  let target;
  const autoDir = process.env.MN_AUTO_SAVE_DIR;
  if (autoDir) {
    fs.mkdirSync(autoDir, {recursive: true});
    target = path.join(autoDir, `${suggestedName}.pdf`);
  } else {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: "导出 PDF",
      defaultPath: path.join(app.getPath("documents"), `${suggestedName}.pdf`),
      filters: [{name: "PDF 文档", extensions: ["pdf"]}],
      properties: ["createDirectory", "showOverwriteConfirmation"],
    });
    if (result.canceled || !result.filePath) return {ok: false, canceled: true};
    target = result.filePath;
  }

  const printWin = new BrowserWindow({
    show: false,
    width: 820,
    height: 1120,
    webPreferences: {sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false},
  });
  try {
    printHtmlBuffer = Buffer.from(html, "utf-8");
    await printWin.loadURL("app://local/__print.html");
    printHtmlBuffer = null;
    await waitForImages(printWin.webContents);
    await new Promise((resolve) => setTimeout(resolve, 250));
    const pdf = await printWin.webContents.printToPDF({
      printBackground: true,
      pageSize: "A4",
      preferCSSPageSize: false,
      margins: {top: 0.45, bottom: 0.45, left: 0.35, right: 0.35},
    });
    await fsp.writeFile(target, pdf);
    return {ok: true, filePath: target};
  } catch (err) {
    printHtmlBuffer = null;
    return {ok: false, error: err && err.message ? err.message : String(err)};
  } finally {
    if (!printWin.isDestroyed()) printWin.destroy();
  }
});

services.handle("marknice:open-external", async (_event, url) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});

/* ---------------- 创建主窗口 ---------------- */
function createWindow() {
  const state = loadWindowState();
  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    minWidth: 1000,
    minHeight: 660,
    show: false,
    backgroundColor: "#eef0f3",
    title: "HaoNice 浩Nice",
    icon: fs.existsSync(ICON) ? ICON : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      devTools: !app.isPackaged || process.env.MN_DEBUG === "1",
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once("ready-to-show", () => {
    if (state.maximized) mainWindow.maximize();
    mainWindow.show();
    mainWindow.focus();
  });

  if (DEV_URL) {
    mainWindow.loadURL(DEV_URL);
  } else {
    mainWindow.loadURL("app://local/index.html");
  }

  // 外部链接交给系统浏览器，应用内不打开新窗口
  mainWindow.webContents.setWindowOpenHandler(({url}) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return {action: "deny"};
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    const isInternal = url.startsWith("app://local/") || (DEV_URL && url.startsWith(DEV_URL));
    if (!isInternal) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    }
  });

  // 禁止 webview 附加
  mainWindow.webContents.on("will-attach-webview", (event) => event.preventDefault());

  let saveTimer = null;
  const scheduleSaveState = () => {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveWindowState, 300);
  };
  mainWindow.on("resize", scheduleSaveState);
  mainWindow.on("maximize", scheduleSaveState);
  mainWindow.on("unmaximize", scheduleSaveState);
  mainWindow.on("close", saveWindowState);
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

/* ---------------- 应用生命周期 ---------------- */
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    if (await services.boot()) return;
    registerAppProtocol();
    setupDownloads();
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
