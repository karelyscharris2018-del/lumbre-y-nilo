// Copia el juego a game/.  Uso: node scripts/preparar.js <index.html> <control.html> <icono.png>
'use strict';
const fs = require('fs');
const path = require('path');
const [index, control, icon] = process.argv.slice(2);
if (!icon) { console.error('Uso: node scripts/preparar.js <index.html> <control.html> <icono.png>'); process.exit(1); }
const root = path.join(__dirname, '..');
fs.mkdirSync(path.join(root, 'game'), { recursive: true });
let html = fs.readFileSync(index, 'utf8');
if (!/window\.__SIMPLE=[01]/.test(html) || !html.includes('function remoteCmd')) {
  console.error('Ese index.html no trae el control completo para celular.'); process.exit(1);
}
// __SIMPLE=0: el juego le manda al celular los botones de cada momento (menus, mapa, juego)
fs.writeFileSync(path.join(root, 'game', 'index.html'), html.replace(/window\.__SIMPLE=1/, 'window.__SIMPLE=0'));
fs.copyFileSync(control, path.join(root, 'game', 'control.html'));
fs.copyFileSync(icon, path.join(root, 'build', 'icon.png'));
console.log('Listo: game/ preparado');
