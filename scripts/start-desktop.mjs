/**
 * 开发环境下启动 Electron 桌面版：自动清理 ELECTRON_RUN_AS_NODE，避免被某些 IDE 环境干扰
 */
import {spawn} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const candidates =
  process.platform === "win32"
    ? [path.join(ROOT, "node_modules", "electron", "dist", "electron.exe")]
    : process.platform === "darwin"
      ? [path.join(ROOT, "node_modules", "electron", "dist", "Electron.app", "Contents", "MacOS", "Electron")]
      : [path.join(ROOT, "node_modules", "electron", "dist", "electron")];

const electronPath = candidates.find((p) => fs.existsSync(p));
if (!electronPath) {
  console.error("未找到 Electron，可先执行：npm install");
  process.exit(1);
}

const env = {...process.env};
delete env.ELECTRON_RUN_AS_NODE;

const child = spawn(electronPath, ["."], {cwd: ROOT, env, stdio: "ignore"});
child.on("exit", (code) => process.exit(code ?? 0));
child.on("error", (err) => {
  console.error("启动 Electron 失败：", err.message);
  process.exit(1);
});
