// Servidor para usar celulares como control: pagina en 8734, botones por WebSocket en 8735.
// Mismo protocolo que pads.swift de la app de Mac.
'use strict';
const http = require('http');
const os = require('os');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const VIRTUAL = /(vethernet|virtualbox|vmware|hyper-v|wsl|docker|vpn|tailscale|zerotier|hamachi|loopback|bluetooth|^tun|^tap)/i;

// direccion de este computador en la red de la casa
function address(nets = os.networkInterfaces()) {
  const found = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const a of list || []) {
      if (a.internal || (a.family !== 'IPv4' && a.family !== 4) || a.address.startsWith('169.254.')) continue;
      let score = 0;
      if (VIRTUAL.test(name) || a.address.startsWith('192.168.56.')) score -= 10;
      if (/wi-?fi|wlan|inal[aá]mbric|wireless/i.test(name)) score += 3;
      else if (/ethernet|^en|^eth/i.test(name)) score += 2;
      if (/^192\.168\./.test(a.address)) score += 2;
      else if (/^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) score += 1;
      found.push({ ip: a.address, score });
    }
  }
  found.sort((x, y) => y.score - x.score);
  return found.length ? found[0].ip : null;
}

class Pads {
  constructor({ page, onPad, onCmd, httpPort = 8734, wsPort = 8735 }) {
    Object.assign(this, { page, onPad, onCmd, httpPort, wsPort });
    this.pin = String(crypto.randomInt(1000, 10000));
    this.clients = new Map();
    this.last = ''; // la situacion del juego, para mostrar los botones que tocan
    this.starting = null;
  }

  // devuelve true si ambos puertos quedaron abiertos
  start() {
    if (!this.starting) {
      this.starting = this.open().then(() => true, () => { this.stop(); return false; });
    }
    return this.starting;
  }

  async open() {
    const listen = (server, port) => new Promise((ok, fail) => {
      server.once('error', fail);
      server.listen(port, '0.0.0.0', () => { server.off('error', fail); ok(); });
    });
    this.http = http.createServer((req, res) => {
      if (req.method !== 'GET') { req.socket.destroy(); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'close' });
      res.end(this.page);
    });
    this.sock = http.createServer((req, res) => { res.writeHead(426); res.end(); });
    await listen(this.http, this.httpPort);
    await listen(this.sock, this.wsPort);
    this.ws = new WebSocketServer({ server: this.sock, maxPayload: 64 });
    this.ws.on('connection', c => this.accept(c));
    // si un celular se apaga o se va, suelta sus botones
    this.timer = setInterval(() => {
      for (const [c, cl] of this.clients) if (Date.now() - cl.seen > 2000) this.drop(c);
    }, 500);
  }

  stop() {
    clearInterval(this.timer);
    for (const c of [...this.clients.keys()]) this.drop(c);
    if (this.ws) this.ws.close();
    for (const s of [this.http, this.sock]) if (s && s.listening) s.close();
    this.ws = this.http = this.sock = this.starting = null;
  }

  accept(c) {
    if (this.clients.size >= 12) { c.terminate(); return; }
    this.clients.set(c, { player: 0, mask: 0, seen: Date.now() });
    c.on('message', data => this.message(c, String(data)));
    c.on('close', () => this.drop(c));
    c.on('error', () => this.drop(c));
  }

  message(c, text) {
    const old = this.clients.get(c);
    if (!old) return;
    const p = text.split(' ');
    const num = s => (/^\d{1,3}$/.test(s) ? Number(s) : -1);
    const player = num(p[1] || '');
    const ok = p[0] === this.pin && player >= 1 && player <= 3;
    // un boton de menu: "pin jugador C numero"
    if (ok && p.length === 4 && p[2] === 'C') {
      const n = num(p[3]);
      if (n >= 0 && n <= 99) { old.seen = Date.now(); this.onCmd(player, n); return; }
    }
    const mask = num(p[2] || '');
    if (!ok || p.length !== 3 || mask < 0 || mask > 127) { this.drop(c); return; }
    this.clients.set(c, { player, mask, seen: Date.now() });
    if (old.player && old.player !== player) this.onPad(old.player, 0);
    if (old.mask !== mask || old.player !== player) this.onPad(player, mask);
    if (old.player !== player && this.last) c.send(this.last);
  }

  send(text) {
    this.last = text;
    for (const [c, cl] of this.clients) if (cl.player && c.readyState === 1) c.send(text);
  }

  drop(c) {
    const cl = this.clients.get(c);
    if (!cl) return;
    this.clients.delete(c);
    c.terminate();
    if (cl.player) this.onPad(cl.player, 0);
  }

  get players() {
    return [...new Set([...this.clients.values()].map(c => c.player).filter(Boolean))].sort();
  }
}

module.exports = { Pads, address };
