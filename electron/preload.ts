import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('ipcRenderer', {
    on: (...args: any[]) => ipcRenderer.on(args[0], args[1]),
    send: (...args: any[]) => ipcRenderer.send(args[0], args[1]),
    invoke: (...args: any[]) => ipcRenderer.invoke(args[0], args[1]),
});