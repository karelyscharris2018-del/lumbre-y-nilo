// Lumbre y Nilo para Windows (equivale a main.swift de la app de Mac)
'use strict';
const { app, BrowserWindow, ipcMain, Menu, powerSaveBlocker } = require('electron');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const { Pads, address } = require('./pads');

if (process.env.LYN_DIR) app.setPath('userData', process.env.LYN_DIR);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const game = path.join(__dirname, '..', 'game');
let win = null, pads = null, awake = null;

const file = () => path.join(app.getPath('userData'), 'partidas.json');
const run = js => { if (win) win.webContents.executeJavaScript(js, true).catch(() => {}); };

function load() {
  for (const f of [file(), file() + '.bak']) {
    try { const s = fs.readFileSync(f, 'utf8'); JSON.parse(s); return s; } catch { /* sigue con el respaldo */ }
  }
  return '';
}

// se escribe aparte y se renombra, para no dejar la partida a medias si se apaga el PC
function save(text) {
  try {
    JSON.parse(text);
    fs.mkdirSync(path.dirname(file()), { recursive: true });
    fs.writeFileSync(file() + '.tmp', text);
    if (fs.existsSync(file())) fs.copyFileSync(file(), file() + '.bak');
    fs.renameSync(file() + '.tmp', file());
  } catch (e) { console.error('no se pudo guardar:', e.message); }
}

async function showPads() {
  const ok = await pads.start();
  const ip = ok && address();
  if (!ip) return run("padsInfo('','','')");
  // con celulares conectados la pantalla no debe apagarse
  if (awake === null) awake = powerSaveBlocker.start('prevent-display-sleep');
  const url = `http://${ip}:${pads.httpPort}/?c=${pads.pin}`;
  const qr = await QRCode.toDataURL(url, { scale: 8, margin: 2 });
  if (process.env.LYN_TEST) console.log('pads:', url);
  run(`padsInfo(${JSON.stringify(url)},${JSON.stringify(qr)})`);
}

// solo acepta mensajes de la pagina del juego
const own = e => win && e.sender === win.webContents && e.senderFrame.url.startsWith('file:');

ipcMain.on('load', e => { e.returnValue = own(e) ? load() : ''; });
ipcMain.on('save', (e, s) => { if (own(e)) save(s); });
ipcMain.on('pads', (e, s) => {
  if (!own(e)) return;
  if (s.startsWith('ctx:')) pads.send(s.slice(4));
  else if (s === 'status') run(`padsWho(${JSON.stringify(pads.players)})`);
  else showPads();
});

function create() {
  win = new BrowserWindow({
    width: 1200, height: 760, title: 'Lumbre y Nilo', backgroundColor: '#140f1c',
    fullscreen: !process.env.LYN_TEST, autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => { if (e.url !== win.webContents.getURL()) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  // los textos del juego hablan de la Mac (tambien despues de una actualizacion)
  win.webContents.on('did-finish-load', () => run(
    "(function f(){const p=document.querySelector('#pads .help');if(p)p.innerHTML=p.innerHTML.replace(/\\bMac\\b/g,'PC');else setTimeout(f,300)})()"));
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(game, 'index.html'));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    pads = new Pads({
      page: fs.readFileSync(path.join(game, 'control.html')),
      onPad: (p, m) => run(`remotePad(${p},${m})`),
      onCmd: (p, n) => run(`remoteCmd(${p},${n})`),
    });
    create();
  });
  app.on('window-all-closed', () => { if (pads) pads.stop(); app.quit(); });
}
