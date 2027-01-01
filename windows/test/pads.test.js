'use strict';
const test = require('node:test');
const assert = require('node:assert');
const WebSocket = require('ws');
const { Pads, address } = require('../app/pads');

const wait = ms => new Promise(r => setTimeout(r, ms));

test('elige la red de la casa y no los adaptadores virtuales', () => {
  const v4 = ip => [{ family: 'IPv4', internal: false, address: ip }];
  assert.strictEqual(address({ 'vEthernet (WSL)': v4('172.20.0.1'), 'Wi-Fi': v4('192.168.1.7') }), '192.168.1.7');
  assert.strictEqual(address({ 'VirtualBox Host-Only Network': v4('192.168.56.1'), Ethernet: v4('10.0.0.4') }), '10.0.0.4');
  assert.strictEqual(address({}), null);
});

test('botones, menus, pin y desconexion', async () => {
  const log = [];
  const pads = new Pads({ page: 'hola', httpPort: 18734, wsPort: 18735,
    onPad: (p, m) => log.push(['pad', p, m]), onCmd: (p, n) => log.push(['cmd', p, n]) });
  assert.ok(await pads.start());
  try {
    assert.strictEqual(await (await fetch('http://127.0.0.1:18734/?c=1')).text(), 'hola');
    const open = async () => { const c = new WebSocket('ws://127.0.0.1:18735'); await new Promise(r => c.once('open', r)); return c; };
    pads.send('{"m":"menu"}');
    const a = await open(), got = [];
    a.on('message', d => got.push(String(d)));
    a.send(`${pads.pin} 1 4`); a.send(`${pads.pin} 1 C 2`); await wait(100);
    assert.deepStrictEqual(log.splice(0), [['pad', 1, 4], ['cmd', 1, 2]]);
    assert.deepStrictEqual(got, ['{"m":"menu"}']);
    assert.deepStrictEqual(pads.players, [1]);
    const bad = await open();
    const closed = new Promise(r => bad.once('close', r));
    bad.send('0000 2 1'); await closed;
    assert.deepStrictEqual(log, []);
    await wait(2700); // sin noticias del celular: se sueltan sus botones
    assert.deepStrictEqual(log.splice(0), [['pad', 1, 0]]);
    assert.deepStrictEqual(pads.players, []);
  } finally { pads.stop(); }
});

test('puerto ocupado: avisa en vez de caerse', async () => {
  const o = { page: '', httpPort: 18744, wsPort: 18745, onPad() {}, onCmd() {} };
  const a = new Pads(o), b = new Pads(o);
  assert.ok(await a.start());
  assert.strictEqual(await b.start(), false);
  a.stop();
});
