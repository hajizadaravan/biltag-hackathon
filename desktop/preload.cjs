const { contextBridge, ipcRenderer } = require("electron");
let generationId = 0, documentId=0;
contextBridge.exposeInMainWorld("learning", {
  languages:()=>ipcRenderer.invoke("languages"),
  saveLanguages:value=>ipcRenderer.invoke("save-languages",value),
  onSettings:callback=>{
    const listener=()=>callback();
    ipcRenderer.on("open-settings",listener);
    return ()=>ipcRenderer.removeListener("open-settings",listener);
  },
  pickPDF:()=>ipcRenderer.invoke("pick-pdf"),
  translateDocument:language=>ipcRenderer.invoke("translate-document",language),
  translateLesson:language=>ipcRenderer.invoke("translate-lesson",language),
  evaluateAnswer:answer=>ipcRenderer.invoke("evaluate-answer",answer),
  analyzeDocument:(goal,text,model,language)=>ipcRenderer.invoke("analyze-document",goal,text,model,++documentId,language),
  onDocumentProgress:callback=>{
    const listener=(_,{requestId,message})=>{if(requestId===documentId) callback(message);};
    ipcRenderer.on("document-progress",listener);
    return ()=>ipcRenderer.removeListener("document-progress",listener);
  },
  suggest: (model, id) => ipcRenderer.invoke("suggest", model, id),
  feedback: (model, data) => ipcRenderer.invoke("feedback", model, data),
  ask: (model, data) => ipcRenderer.invoke("ask", model, data),
  readiness: () => ipcRenderer.invoke("readiness"),
  setKey: (model, value) => ipcRenderer.invoke("key", model, value),
  load: () => ipcRenderer.invoke("load"),
  draft: (draft) => ipcRenderer.send("draft", draft),
  save: (s) => ipcRenderer.invoke("save", s),
  generate: (model, goal, source, language) =>
    ipcRenderer.invoke("generate", model, goal, source, ++generationId, language),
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
