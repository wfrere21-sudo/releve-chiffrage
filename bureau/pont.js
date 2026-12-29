const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('Bureau', { version: () => ipcRenderer.invoke('version'), menu: f => ipcRenderer.on('menu', (e, m) => f(m)) });
