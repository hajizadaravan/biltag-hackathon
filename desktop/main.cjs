const { app, BrowserWindow, ipcMain, nativeTheme } = require("electron");
const path = require("node:path");
// Tests and the demo pass their own data folder; keep window settings there too.
if (process.env.LEARNING_ROOT)
  app.setPath("userData", path.join(process.env.LEARNING_ROOT, "app-data"));
process.env.PATH +=
  ":/opt/homebrew/bin:/usr/local/bin:" + app.getPath("home") + "/.local/bin";
const root=process.env.LEARNING_ROOT || path.join(app.getPath("documents"), "Learning", "Mac");
const store=require("./store.cjs").createStore(root);
const ui=require("./desktop-i18n.cjs");
const languages=require("./language.cjs");
let preferences;
function prefs(){
  return preferences??=store.languageSettings(app.getPreferredSystemLanguages()[0]||app.getLocale());
}
const label=key=>ui.message(prefs().interfaceLanguage,key);
function menu(){
  ui.installMenu(require("electron").Menu,prefs().interfaceLanguage,()=>{
    BrowserWindow.getAllWindows()[0]?.webContents.send("open-settings");
  });
}
function handle(channel,fn){
  ipcMain.handle(channel,async (event,...args)=>{
    try {return await fn(event,...args);}
    catch(error){throw Error(ui.desktopError(prefs().interfaceLanguage,error,channel));}
  });
}
handle("languages",()=>prefs());
handle("save-languages",(_,value)=>{
  store.saveLanguages(value);
  preferences=store.languageSettings(app.getLocale());
  menu();
  return preferences;
});
handle("pick-pdf", async ({sender})=>{
  const selection=await require("electron").dialog.showOpenDialog(BrowserWindow.fromWebContents(sender),{
    title:label("select"),properties:["openFile"],filters:[{name:"PDF",extensions:["pdf"]}]
  });
  if(selection.canceled || !selection.filePaths.length)return null;
  const file=selection.filePaths[0];
  const raw=await require("./document.cjs").readPDF(file);
  if(!raw.trim())throw Error("OCR");
  return {raw,name:path.basename(file),detection:languages.detectLanguage(raw)};
});
handle("analyze-document", async ({senderFrame},goal,text,model,requestId,language)=>{
  const progress=message=>{
    if(senderFrame && !senderFrame.isDestroyed())senderFrame.send("document-progress",{
      message:ui.progress(prefs().interfaceLanguage,message),requestId});
  };
  if(!languages.valid(language))throw Error("Unsupported learning language");
  const graph=await require("./document.cjs").analyzeText(text,goal,root,progress,model,undefined,language);
  if(!model)return graph;
  return require("./document-ai.cjs").prepareDocumentLanguage(graph,model,language,languages.detectLanguage(text).language);
});
handle("translate-document",(_,language)=>require("./document-ai.cjs").translateDocument(store.load(),language));
handle("translate-lesson",(_,language)=>require("./answer-language.cjs").translateLesson(store.load(),language));
handle("evaluate-answer",(_,answer)=>require("./answer-language.cjs").evaluateAnswer(store.load(),answer));
handle("readiness", async () => {
  const [providers, appleLocales, Codex, OpenAI, OpenRouter] = await Promise.all([
    require("./readiness.cjs").readiness(),
    Promise.all(languages.languages.map(code=>require("./apple.cjs").available(code))),
    require("./codex.cjs").available(),
    ...["OpenAI", "OpenRouter"].map((m) =>
      require("./cloud.cjs")
        .hasKey(m)
        .catch(() => false),
    ),
  ]);
  const support=Object.fromEntries(languages.languages.map((code,i)=>["Apple:"+code,appleLocales[i]]));
  return { ...providers, ...support, Apple:appleLocales.some(Boolean), Codex, OpenAI, OpenRouter };
});
handle("key", async (_, model, value) => {
  if (
    !["OpenAI", "OpenRouter"].includes(model) ||
    typeof value !== "string" ||
    value.length > 4096
  )
    throw Error("Geçersiz anahtar.");
  await require("./cloud.cjs").setKey(model, value);
  return true;
});
handle("load", () => store.load());
let pendingDraft;
ipcMain.on("draft", (_, draft) => {
  pendingDraft = draft;
});
handle("save", (_, s) => {
  store.save(s);
  pendingDraft = undefined;
});
handle(
  "generate",
  ({ senderFrame }, model, goal, source, generationId, language) => {
    const onProgress = Number.isSafeInteger(generationId)
      ? (titles) => {
          if (senderFrame && !senderFrame.isDestroyed())
            senderFrame.send("lesson-progress", {
              generationId,
              provisional: true,
              titles,
            });
        }
      : undefined;
    return require("./generate.cjs").generate(model, goal, source, onProgress, language);
  },
);
handle("similarity", (_, items) =>
  require("./similarity.cjs").similar(items, 0),
);
app.whenReady().then(() => {
  app.setName("Zehin");
  menu();
  const w = new BrowserWindow({
    width: 1210,
    height: 830,
    minWidth: 760,
    minHeight: 600,
    title: "Zehin",
    titleBarStyle: "hiddenInset",
    // Centered in the 44px top bar.
    trafficLightPosition: { x: 18, y: 15 },
    // Match the page so the first frame does not flash.
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#191919" : "#FFFFFF",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  nativeTheme.on("updated", () => {
    if (!w.isDestroyed())
      w.setBackgroundColor(nativeTheme.shouldUseDarkColors ? "#191919" : "#FFFFFF");
  });
  // Traffic lights hide in full screen, so the toolbar can use that space.
  const fullScreen = (on) =>
    w.webContents
      .executeJavaScript(
        on
          ? "document.documentElement.dataset.fullscreen = ''"
          : "delete document.documentElement.dataset.fullscreen",
      )
      .catch(() => {});
  w.on("enter-full-screen", () => fullScreen(true));
  w.on("leave-full-screen", () => fullScreen(false));
  w.webContents.on("will-navigate", (e) => e.preventDefault());
  w.on("close", (event) => {
    if (!pendingDraft) return;
    try {
      const state = store.load();
      if (state) store.save({ ...state, draft: pendingDraft });
      pendingDraft = undefined;
    } catch {
      const choice = require("electron").dialog.showMessageBoxSync(w, {
        type: "warning",
        message: label("unsaved"),
        buttons: [label("back"),label("close")],
        cancelId: 0,
      });
      if (choice !== 1) event.preventDefault();
    }
  });
  w.loadFile(path.join(__dirname, "../out/index.html"));
});
app.on("window-all-closed", () => app.quit());
handle("suggest", (_, model, id) =>
  require("./adaptive.cjs").suggest(model, store.load(), id),
);
handle("feedback", (_, model, data) =>
  require("./feedback.cjs").feedback(model, data),
);
handle("ask", (_, model, data) =>
  require("./ask.cjs").ask(model, data),
);
