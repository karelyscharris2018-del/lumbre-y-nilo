// La pagina del juego habla con la app igual que en Mac: window.webkit.messageHandlers
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const saved = ipcRenderer.sendSync('load');
if (saved) contextBridge.exposeInMainWorld('__SAVE', saved);
contextBridge.exposeInMainWorld('webkit', {
  messageHandlers: {
    save: { postMessage: s => ipcRenderer.send('save', String(s)) },
    pads: { postMessage: s => ipcRenderer.send('pads', String(s)) },
  },
});
