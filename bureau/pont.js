const { contextBridge, ipcRenderer } = require('electron');
const brut = m => ipcRenderer.send('noter', String(m).slice(0, 1200)); window.addEventListener('error', e => e.message && brut(`${e.message} ${e.filename}:${e.lineno}:${e.colno}`)); window.addEventListener('unhandledrejection', e => brut(e.reason?.stack || e.reason));
contextBridge.exposeInMainWorld('Bureau', { version: () => ipcRenderer.invoke('version'), menu: f => ipcRenderer.on('menu', (e, m) => f(m)) });
