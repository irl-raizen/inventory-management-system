"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("ipcRenderer", {
  on: (...args) => electron.ipcRenderer.on(args[0], args[1]),
  send: (...args) => electron.ipcRenderer.send(args[0], args[1]),
  invoke: (...args) => electron.ipcRenderer.invoke(args[0], args[1])
});
