#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "[MarkNice] 未检测到 Node.js，请先安装 Node.js 18 或更高版本：https://nodejs.org"
  exit 1
fi
if [ ! -f "dist/index.html" ]; then
  echo "[MarkNice] 首次运行，正在构建本地版..."
  npm install --no-audit --no-fund
  npm run build
fi
node server.mjs
