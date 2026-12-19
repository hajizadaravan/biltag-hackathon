const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("learning", {
  feedback: (model, data) => ipcRenderer.invoke("feedback", model, data),
  readiness: () => ipcRenderer.invoke("readiness"),
  setKey: (model, value) => ipcRenderer.invoke("key", model, value),
  load: () => ipcRenderer.invoke("load"),
  draft: (draft) => ipcRenderer.send("draft", draft),
  save: (s) => ipcRenderer.invoke("save", s),
  generate: (...args) => ipcRenderer.invoke("generate", ...args),
  similarity: (items) => ipcRenderer.invoke("similarity", items),
});
