const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("learning", {
  load: () => ipcRenderer.invoke("load"),
  save: (s) => ipcRenderer.invoke("save", s),
  generate: (...args) => ipcRenderer.invoke("generate", ...args),
});
