const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("learning", {
  readiness: () => ipcRenderer.invoke("readiness"),
  load: () => ipcRenderer.invoke("load"),
  save: (s) => ipcRenderer.invoke("save", s),
  generate: (...args) => ipcRenderer.invoke("generate", ...args),
});
