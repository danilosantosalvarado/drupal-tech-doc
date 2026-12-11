import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dep, findChrome } from '../lib/runtime.mjs';
import { figureWidth } from '../lib/png.mjs';

const SHOTS = fileURLToPath(new URL('../shots.mjs', import.meta.url));
// Botón dentro de un contenedor que recorta lo que sobresale, como los dropbutton de Drupal
const HTML = '<body style="margin:0;background:#fff"><div style="position:absolute;left:0;top:450px;width:600px;height:200px;background:#000"></div><div id="frac" style="position:absolute;left:100.3px;top:500.3px;width:200.4px;height:40.4px;background:#fff;z-index:1"></div><div id="vecino" style="position:absolute;left:100px;top:80px;width:200px;height:14px;background:#000"></div><div id="zona" style="position:absolute;left:100px;top:100px;width:200px;height:40px;overflow:hidden"><button id="b" style="width:200px;height:40px;border:0;background:#ddd"></button></div><div id="ancho" style="position:absolute;left:100px;top:300px;width:200px"><div style="width:260px;height:30px"></div></div>';

async function shoot(shot) {
  const server = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(HTML); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'frame-'));
  fs.writeFileSync(path.join(dir, 'shots.json'), JSON.stringify({ baseUrl: `http://127.0.0.1:${server.address().port}`, shots: [{ name: 'a.png', url: '/', ...shot }] }));
  const log = await new Promise((ok, ko) => execFile(process.execPath, [SHOTS, path.join(dir, 'shots.json')], (e, out) => e ? ko(e) : ok(out)));
  server.close();
  return Object.assign(fs.readFileSync(path.join(dir, 'a.png')), { log });
}

// Color [r,g,b] de varios puntos de un PNG
async function pixels(png, points) {
  const browser = await dep('playwright-core').chromium.launch({ executablePath: findChrome() });
  const page = await browser.newPage();
  const out = await page.evaluate(async ([src, pts]) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    return pts.map(([x, y]) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3));
  }, [`data:image/png;base64,${png.toString('base64')}`, points]);
  await browser.close();
  return out;
}
const isMark = ([r, g, b]) => r > 200 && g < 80 && b > 40 && b < 130;

test('an element shot keeps a safety margin', async () => {
  const png = await shoot({ selector: '#zona' });
  assert.equal(png.readUInt32BE(16), (200 + 2 * 20) * 2);
  assert.equal(png.readUInt32BE(20), (40 + 2 * 20) * 2);
});

test('the highlight box is complete even inside a clipping container', async () => {
  const png = await shoot({ selector: '#zona', mark: ['#b'] });
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  // El marco va 5px fuera del botón: la imagen empieza 20px antes del marco
  assert.equal(w, (200 + 2 * 5 + 2 * 20) * 2);
  const sides = await pixels(png, [[43, h / 2], [w - 43, h / 2], [w / 2, 43], [w / 2, h - 43]]);
  assert.deepEqual(sides.map(isMark), [true, true, true, true], JSON.stringify(sides));
  assert.deepEqual((await pixels(png, [[4, 4]]))[0], [255, 255, 255]);
});

test('screenshots are shown in the PDF smaller than their pixels', async () => {
  const png = await shoot({ selector: '#zona' });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'png-'));
  fs.writeFileSync(path.join(dir, 'a.png'), png);
  assert.equal(figureWidth(path.join(dir, 'a.png')), 180);
  assert.equal(figureWidth(path.join(dir, 'no.png')), null);
});

test('the frame covers content that overflows its container', async () => {
  const png = await shoot({ selector: '#ancho' });
  assert.equal(png.readUInt32BE(16), (260 + 2 * 20) * 2);
});

test('the safety margin is blank even with content right next to the element', async () => {
  const png = await shoot({ selector: '#zona' });   // #vecino está 6px encima
  assert.deepEqual((await pixels(png, [[png.readUInt32BE(16) / 2, 40 - 16]]))[0], [255, 255, 255]);
});

test('no sliver of the page survives at the edge with fractional sizes', async () => {
  const png = await shoot({ selector: '#frac' });   // medidas decimales y fondo negro alrededor
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  const edges = await pixels(png, [[w / 2, 0], [w / 2, h - 1], [0, h / 2], [w - 1, h / 2]]);
  assert.deepEqual(edges, Array(4).fill([255, 255, 255]), JSON.stringify(edges));
});

test('hide removes a distraction from one shot', async () => {
  const png = await shoot({ selector: '#zona', hide: ['#b'] });
  assert.deepEqual((await pixels(png, [[png.readUInt32BE(16) / 2, png.readUInt32BE(20) / 2]]))[0], [255, 255, 255]);
});

test('warns when a shot is so big that its text will be unreadable', async () => {
  assert.match((await shoot({ clip: { width: 300, height: 1200 } })).log, /aviso a\.png .*letra/);
  assert.doesNotMatch((await shoot({ selector: '#zona' })).log, /letra/);
});
