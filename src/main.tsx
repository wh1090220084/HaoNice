import React from "react";
import {createRoot} from "react-dom/client";
import "katex/dist/katex.min.css";
import "./styles/themes.css";
import "./styles/app.css";
import App from "./App";

createRoot(document.getElementById("root") as HTMLElement).render(<App />);

// 生产环境下注册 Service Worker，实现离线可用与“安装到桌面”
if (import.meta.env.PROD && "serviceWorker" in navigator && !window.markniceDesktop?.isDesktop) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("[浩Nice] Service Worker 注册失败", err);
    });
  });
}
