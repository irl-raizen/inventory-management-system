"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const electron = require("electron");
const node_url = require("node:url");
const path = require("node:path");
const fs = require("node:fs");
var _documentCurrentScript = typeof document !== "undefined" ? document.currentScript : null;
const __dirname$1 = path.dirname(node_url.fileURLToPath(typeof document === "undefined" ? require("url").pathToFileURL(__filename).href : _documentCurrentScript && _documentCurrentScript.tagName.toUpperCase() === "SCRIPT" && _documentCurrentScript.src || new URL("main.js", document.baseURI).href));
process.env.APP_ROOT = path.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
function createWindow() {
  win = new electron.BrowserWindow({
    width: 1200,
    height: 800,
    frame: false,
    // Desktop-native frameless window
    webPreferences: {
      preload: path.join(__dirname$1, "preload.mjs")
      // contextIsolation: true,
      // nodeIntegration: false,
    }
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
  electron.ipcMain.on("window-minimize", () => {
    win == null ? void 0 : win.minimize();
  });
  electron.ipcMain.on("window-close", () => {
    win == null ? void 0 : win.close();
  });
  electron.ipcMain.on("window-export-pdf", async (event, pdfBytes) => {
    try {
      const result = await electron.dialog.showSaveDialog(win, {
        title: "Save PDF Report",
        defaultPath: "Report.pdf",
        filters: [{ name: "PDF", extensions: ["pdf"] }]
      });
      if (!result.canceled && result.filePath) {
        fs.writeFileSync(result.filePath, Buffer.from(pdfBytes));
        event.sender.send("export-pdf-success", result.filePath);
      }
    } catch (err) {
      console.error(err);
    }
  });
}
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
    win = null;
  }
});
electron.app.on("activate", () => {
  if (electron.BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
electron.app.whenReady().then(createWindow);
exports.MAIN_DIST = MAIN_DIST;
exports.RENDERER_DIST = RENDERER_DIST;
exports.VITE_DEV_SERVER_URL = VITE_DEV_SERVER_URL;
