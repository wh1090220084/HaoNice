const {contextBridge, ipcRenderer} = require("electron");

contextBridge.exposeInMainWorld("markniceDesktop", {
  isDesktop: true,
  platform: process.platform,
  exportPdf: (payload) => ipcRenderer.invoke("marknice:export-pdf", payload),
  openExternal: (url) => ipcRenderer.invoke("marknice:open-external", url),
});
