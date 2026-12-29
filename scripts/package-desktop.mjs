/**
 * 打包 HaoNice 浩Nice 桌面版（Windows x64，免安装绿色版）
 * 产物：release/HaoNice-<version>-win32-x64/HaoNice.exe
 */
import {packager} from "@electron/packager";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8"));
const OUT = path.join(ROOT, "release");

if (!fs.existsSync(path.join(ROOT, "dist", "index.html"))) {
  console.error("未找到 dist/index.html，请先执行 npm run build");
  process.exit(1);
}
if (!fs.existsSync(path.join(ROOT, "build", "icon.ico"))) {
  console.error("未找到 build/icon.ico");
  process.exit(1);
}

// 仅打包运行所需文件：dist、electron、build/icon.ico、package.json
const ignore = new RegExp(
  "^\\/(src|public|docs|scripts|node_modules|release|screenshots|test-output|\\.workbuddy-ai|\\.playwright-cli)(\\/|$)" +
    "|^\\/(README\\.md|tsconfig\\.json|vite\\.config\\.ts|package-lock\\.json|start\\.sh|\\.gitignore|server\\.mjs|index\\.html|desktop-.*|pikachu-.*|wechat-.*|_.*|.*\\.miora|.*\\.bat)$"
);

fs.mkdirSync(OUT, {recursive: true});

console.log("正在打包 HaoNice 浩Nice 桌面版（Windows x64）…");
const appPaths = await packager({
  dir: ROOT,
  electronZipDir: process.env.MN_ELECTRON_ZIP_DIR || undefined,
  out: OUT,
  name: `HaoNice-${pkg.version}`,
  executableName: "HaoNice",
  platform: "win32",
  arch: "x64",
  icon: path.join(ROOT, "build", "icon.ico"),
  asar: true,
  overwrite: true,
  prune: false,
  appVersion: pkg.version,
  buildVersion: pkg.version,
  appCopyright: "HaoNice",
  win32metadata: {
    CompanyName: "HaoNice",
    FileDescription: "HaoNice 浩Nice - Markdown 公众号排版",
    ProductName: "HaoNice 浩Nice",
    OriginalFilename: "HaoNice.exe",
    InternalName: "HaoNice",
  },
  ignore,
});

for (const p of appPaths) {
  const exe = path.join(p, "HaoNice.exe");
  const size = fs.existsSync(exe) ? (fs.statSync(exe).size / 1024 / 1024).toFixed(1) : "?";
  console.log(`打包完成：${exe}（${size} MB）`);
}
