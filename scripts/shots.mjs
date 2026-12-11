#!/usr/bin/env node
// drupal-tech-doc — capturas desde un manifiesto: una entrada por captura, repetible y con la limpieza ya hecha.
// Uso: node shots.mjs <shots.json> [--only 01-modulo.png,05-informe.png]
// Formato del manifiesto y reglas de encuadre: references/capturas.md
// Las imágenes se guardan junto al manifiesto. Inicia sesión con `drush uli` y bloquea todo envío de datos posterior (solo lectura). Chrome: CHROME_PATH o el de Playwright/Chrome instalado.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { dep, findChrome, NO_CHROME } from './lib/runtime.mjs';
import { figureShrink } from './lib/png.mjs';
const { chromium } = dep('playwright-core');

const args = process.argv.slice(2);
const manifestPath = path.resolve(args.find(a => !a.startsWith('-')) || 'shots.json');
const only = args.includes('--only') ? (args[args.indexOf('--only') + 1] || '').split(',').filter(Boolean) : [];
const M = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const outDir = path.dirname(manifestPath);
const vp = M.viewport || { width: 960, height: 1400 };
// Estándar: ventana estrecha (el texto sale más grande al encajar en la página), x2 de densidad, sin barra de administración ni avisos
const HIDE = M.hide ?? ['.messages-list', '.messages', '[data-drupal-messages]', '#toolbar-administration', '.toolbar-bar', '.toolbar-tray', '.gin-secondary-toolbar', '#sliding-popup', '.eu-cookie-compliance-banner'];

const chrome = findChrome();
if (!chrome) { console.error(NO_CHROME); process.exit(2); }

const loginUrl = () => {
  const parts = M.login.drush.split(/\s+/).filter(Boolean);
  const o = execFileSync(parts[0], [...parts.slice(1), 'uli', '--no-browser', ...(M.login.uri ? [`--uri=${M.login.uri}`] : [])], { encoding: 'utf8' }).trim();
  return o.split('\n').pop();
};

const browser = await chromium.launch({ executablePath: chrome, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: vp, deviceScaleFactor: M.scale || 2 });
if (M.login) { await page.goto(loginUrl(), { waitUntil: 'networkidle' }); await page.click('input[type=submit]').catch(() => {}); await page.waitForLoadState('networkidle'); }

// Solo lectura: tras el login no sale ninguna petición que escriba. Un GET con efectos no se detecta.
let blocked = 0;
await page.context().route('**/*', route => ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : (blocked++, route.abort()));
const readOnly = () => { if (blocked) throw new Error('petición bloqueada (solo lectura): la acción intentaba enviar datos'); };

const clean = async () => {
  if (M.dismissText) { const o = await page.$(`text=${M.dismissText}`); if (o) await o.click().catch(() => {}); }
  if (M.dismissText) await page.evaluate(t => { for (const e of document.querySelectorAll('body *')) { if (e.children.length === 0 && e.textContent.includes(t)) { let n = e; while (n && n !== document.body) { if (getComputedStyle(n).position === 'fixed') { n.style.display = 'none'; break; } n = n.parentElement; } } } }, M.dismissText).catch(() => {});
  await page.addStyleTag({ content: `${HIDE.join(',')}{display:none!important} body{padding-top:0!important}` });
};
// Área de seguridad alrededor de lo capturado y separación del marco respecto al elemento (px CSS)
const PAD = 20, GAP = 5;
// Caja del elemento visible, en coordenadas de la página
const boxOf = async sel => {
  const el = page.locator(`${sel} >> visible=true`).first();
  await el.scrollIntoViewIfNeeded({ timeout: 8000 });
  // Incluye lo que sobresale del elemento (los dropbutton de Drupal), salvo lo que un contenedor recorta
  return el.evaluate(root => {
    const r = root.getBoundingClientRect(); let { left, top, right, bottom } = r;
    const walk = n => {
      if (getComputedStyle(n).overflow !== 'visible') return;
      for (const c of n.children) {
        const b = c.getBoundingClientRect(); const st = getComputedStyle(c);
        if (b.width > 1 && b.height > 1 && st.visibility !== 'hidden' && st.position !== 'fixed' && b.right + scrollX > 0 && b.bottom + scrollY > 0) {
          left = Math.min(left, b.left); top = Math.min(top, b.top); right = Math.max(right, b.right); bottom = Math.max(bottom, b.bottom);
        }
        walk(c);
      }
    };
    walk(root);
    return { x: left + scrollX, y: top + scrollY, width: right - left, height: bottom - top };
  });
};
const grow = (r, n) => ({ x: r.x - n, y: r.y - n, width: r.width + 2 * n, height: r.height + 2 * n });
// El marco se dibuja encima de la página, no en el elemento: así ningún contenedor lo recorta
const drawMark = r => page.evaluate(b => {
  const d = document.createElement('div');
  d.style.cssText = `position:absolute;left:${b.x}px;top:${b.y}px;width:${b.width}px;height:${b.height}px;box-sizing:border-box;border:3px solid #E60F4B;border-radius:5px;z-index:2147483647;pointer-events:none`;
  document.documentElement.appendChild(d);
}, r);
// Rectángulo final: lo pedido más los marcos, rodeado de un margen en blanco para que no asomen trozos de lo vecino
const frame = async (rects, pad) => {
  const left = Math.min(...rects.map(r => r.x)), top = Math.min(...rects.map(r => r.y));
  const right = Math.max(...rects.map(r => r.x + r.width)), bottom = Math.max(...rects.map(r => r.y + r.height));
  const x = Math.max(0, left - pad), y = Math.max(0, top - pad), width = right + pad - x, height = bottom + pad - y;
  // Cada banda sobra 2px hacia fuera: con medidas decimales el recorte se redondea y asomaría una línea
  await page.evaluate(bands => bands.forEach(([l, t, w, h]) => {
    const d = document.createElement('div');
    d.style.cssText = `position:absolute;left:${l}px;top:${t}px;width:${w}px;height:${h}px;background:#fff;z-index:2147483647;pointer-events:none`;
    document.documentElement.appendChild(d);
  }), [[x - 2, y - 2, width + 4, top - y + 2], [x - 2, bottom, width + 4, pad + 2], [x - 2, top, left - x + 2, bottom - top], [right, top, pad + 2, bottom - top]]);
  return { x, y, width, height };
};
let ok = 0, fail = 0;
for (const s of M.shots) {
  if (only.length && !only.includes(s.name)) continue;
  try {
    await page.goto((M.baseUrl || '') + s.url, { waitUntil: 'networkidle', timeout: 90000 });
    await clean();
    blocked = 0;   // lo que la página envíe sola al cargar se bloquea sin contar como fallo
    for (const a of s.actions || []) {
      if (a.openDetails) await page.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
      if (a.click) { await page.locator(a.click).first().click(); }
      if (a.select) await page.selectOption(a.select.selector, a.select.value);
      if (a.fill) await page.fill(a.fill.selector, a.fill.value);
      if (a.eval) await page.evaluate(a.eval);
      if (a.wait) await page.waitForTimeout(a.wait);
      if (a.waitFor) await page.waitForSelector(a.waitFor, { timeout: 30000 });
    }
    // visibility y no display: el resto de la pantalla no se mueve
    if (s.hide) await page.addStyleTag({ content: `${s.hide.join(',')}{visibility:hidden!important}` });
    await page.waitForTimeout(s.settle ?? 600);
    readOnly();
    const marks = [];
    for (const sel of s.mark || []) {
      if (!await page.locator(`${sel} >> visible=true`).count()) { console.log('aviso', s.name, '— no se encontró lo que se debía resaltar:', sel); continue; }
      const r = grow(await boxOf(sel), GAP); await drawMark(r); marks.push(r);
    }
    const file = path.join(outDir, s.name);
    let region = null;
    if (s.selector) region = await boxOf(s.selector);          // elemento completo
    else if (s.clip) {                                           // región relativa al elemento `of` (o a la página)
      let c = s.clip; let o = { x: 0, y: 0 };
      if (c.of) {
        o = await boxOf(c.of);
        if (c.until) { const u = await boxOf(c.until); c = { ...c, height: u.y + u.height - o.y - (c.y || 0) }; }
        if (c.height === 'fit') c = { ...c, height: o.height - (c.y || 0) };
      }
      region = { x: o.x + (c.x || 0), y: o.y + (c.y || 0), width: c.width, height: c.height };
    }
    if (region) await page.screenshot({ path: file, fullPage: true, clip: await frame([region, ...marks], s.pad ?? PAD) });
    else await page.screenshot({ path: file });
    ok++; console.log('ok  ', s.name);
    const shrink = figureShrink(file);
    if (shrink !== null && shrink < 0.75) console.log(`aviso ${s.name} — muy grande para la página: la letra quedará al ${Math.round(shrink * 75)} % del tamaño en pantalla. Recortar en partes o usar tabla.`);
  } catch (e) { fail++; console.log('FALLÓ', s.name, '—', String(e.message).split('\n')[0].slice(0, 120)); }
}
await browser.close();
console.log(`${ok} capturas, ${fail} fallos → ${outDir}`);
process.exit(fail ? 1 : 0);
