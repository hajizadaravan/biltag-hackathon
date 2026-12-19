const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("learning", {
  readiness: () => ipcRenderer.invoke("readiness"),
  load: () => ipcRenderer.invoke("load"),
  draft: (draft) => ipcRenderer.send("draft", draft),
  save: (s) => ipcRenderer.invoke("save", s),
  generate: (...args) => ipcRenderer.invoke("generate", ...args),
});
