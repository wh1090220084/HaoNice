const {contextBridge, ipcRenderer} = require("electron");

contextBridge.exposeInMainWorld("markniceDesktop", {
  isDesktop: true,
  platform: process.platform,
  service: action => ipcRenderer.invoke("haonice:service",action),
  subscribeUpdates: callback => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on("haonice:updates", listener);
    return () => ipcRenderer.removeListener("haonice:updates", listener);
  },
  exportPdf: (payload) => ipcRenderer.invoke("marknice:export-pdf", payload),
  openExternal: (url) => ipcRenderer.invoke("marknice:open-external", url),
});
