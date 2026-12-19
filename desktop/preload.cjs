const { contextBridge, ipcRenderer } = require("electron");
let generationId = 0;
contextBridge.exposeInMainWorld("learning", {
  suggest: (model, id) => ipcRenderer.invoke("suggest", model, id),
  feedback: (model, data) => ipcRenderer.invoke("feedback", model, data),
  ask: (model, data) => ipcRenderer.invoke("ask", model, data),
  readiness: () => ipcRenderer.invoke("readiness"),
  setKey: (model, value) => ipcRenderer.invoke("key", model, value),
  load: () => ipcRenderer.invoke("load"),
  draft: (draft) => ipcRenderer.send("draft", draft),
  save: (s) => ipcRenderer.invoke("save", s),
  generate: (model, goal, source) =>
    ipcRenderer.invoke("generate", model, goal, source, ++generationId),
  onLessonProgress: (callback) => {
    const listener = (_, progress) => {
      if (
        progress.provisional === true &&
        progress.generationId === generationId
      )
        callback(progress.titles);
    };
    ipcRenderer.on("lesson-progress", listener);
    return () => ipcRenderer.removeListener("lesson-progress", listener);
  },
  similarity: (items) => ipcRenderer.invoke("similarity", items),
});
