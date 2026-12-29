#!/usr/bin/env node
/**
 * MarkNice 本地版静态服务器
 * - 仅监听 127.0.0.1，不向局域网或公网暴露
 * - 自动寻找可用端口并打开默认浏览器
 * - 零第三方依赖，构建完成后仅需 Node.js
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {exec} from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, "dist");
const HOST = "127.0.0.1";
const BASE_PORT = Number(process.env.PORT) || 8787;
const NO_OPEN = process.argv.includes("--no-open") || process.env.NO_OPEN === "1";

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

if (!fs.existsSync(path.join(DIST, "index.html"))) {
  console.error("\n[MarkNice] 尚未找到构建产物 dist/index.html。\n请先执行：npm install && npm run build\n");
  process.exit(1);
}

function safePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  const rel = decoded.replace(/^\/+/, "");
  const target = path.resolve(DIST, rel);
  if (target !== DIST && !target.startsWith(DIST + path.sep)) return null;
  return target;
}

const server = http.createServer((req, res) => {
  if (!req.url) {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }
  let filePath = safePath(req.url);
  if (!filePath) {
    res.writeHead(403, {"Content-Type": "text/plain; charset=utf-8"});
    res.end("Forbidden");
    return;
  }

  let stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
  if (stat && stat.isDirectory()) {
    filePath = path.join(filePath, "index.html");
    stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
  }
  if (!stat) {
    // SPA 回退；带扩展名的资源缺失时返回 404
    if (path.extname(filePath)) {
      res.writeHead(404, {"Content-Type": "text/plain; charset=utf-8"});
      res.end("Not Found");
      return;
    }
    filePath = path.join(DIST, "index.html");
    stat = fs.statSync(filePath);
  }

  const ext = path.extname(filePath).toLowerCase();
  const isHashedAsset = filePath.includes(`${path.sep}assets${path.sep}`);
  const isServiceWorker = path.basename(filePath) === "sw.js";
  const headers = {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Content-Length": stat.size,
    "Cache-Control": isServiceWorker
      ? "no-cache"
      : isHashedAsset
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    "X-Content-Type-Options": "nosniff",
  };
  res.writeHead(200, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

function openBrowser(url) {
  const platform = process.platform;
  let cmd;
  if (platform === "win32") cmd = `cmd /c start "" "${url}"`;
  else if (platform === "darwin") cmd = `open "${url}"`;
  else cmd = `xdg-open "${url}"`;
  exec(cmd, () => {});
}

function listen(port, attemptsLeft = 20) {
  server.once("error", (err) => {
    if (err.code === "EADDRINUSE" && attemptsLeft > 0) {
      listen(port + 1, attemptsLeft - 1);
    } else {
      console.error("[MarkNice] 启动失败：", err.message);
      process.exit(1);
    }
  });
  server.listen(port, HOST, () => {
    const url = `http://${HOST}:${port}/`;
    console.log("\n  ✦ MarkNice 本地版已启动");
    console.log(`  ➜ 打开地址：${url}`);
    console.log("  ➜ 所有文章仅保存在本机浏览器中，不会上传到任何服务器");
    console.log("  ➜ 按 Ctrl + C 可停止服务\n");
    if (!NO_OPEN) openBrowser(url);
  });
}

listen(BASE_PORT);
