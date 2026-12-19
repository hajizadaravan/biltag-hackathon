const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("node:path");
process.env.PATH +=
  ":/opt/homebrew/bin:/usr/local/bin:" + app.getPath("home") + "/.local/bin";
const store = require("./store.cjs").createStore(
  process.env.LEARNING_ROOT ||
    path.join(app.getPath("documents"), "Learning", "Mac"),
);
ipcMain.handle("readiness", async () => {
  const [providers, Apple] = await Promise.all([
    require("./readiness.cjs").readiness(),
    require("./apple.cjs").available(),
  ]);
  return { ...providers, Apple };
});
ipcMain.handle("load", () => store.load());
let pendingDraft;
ipcMain.on("draft", (_, draft) => {
  pendingDraft = draft;
});
ipcMain.handle("save", (_, s) => {
  store.save(s);
  pendingDraft = undefined;
});
ipcMain.handle("generate", (_, model, goal, source) =>
  require("./generate.cjs").generate(model, goal, source),
);
app.whenReady().then(() => {
  const w = new BrowserWindow({
    width: 1210,
    height: 830,
    minWidth: 760,
    minHeight: 600,
    backgroundColor: "#f6f5ef",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  w.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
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
        message: "Taslak kaydedilemedi.",
        buttons: ["Derse dön", "Kaydetmeden kapat"],
        cancelId: 0,
      });
      if (choice !== 1) event.preventDefault();
    }
  });
  w.loadFile(path.join(__dirname, "../out/index.html"));
});
app.on("window-all-closed", () => app.quit());
